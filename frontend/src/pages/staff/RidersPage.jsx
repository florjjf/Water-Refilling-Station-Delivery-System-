import { useState, useEffect, useContext } from 'react';
import { riderService } from '../../api/riderService';
import { AuthContext } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../config/constants';
import { exportFormalPdf, formatPdfDateTime } from '../../utils/pdfExport';
import { formatPhoneInput } from '../../utils/normalizers';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { Icon } from '../../components/common/Icon';

export function RidersPage() {
  const { user } = useContext(AuthContext);
  const { show } = useToast();
  const canManage = [ROLES.OWNER, ROLES.STAFF].includes(user?.role);

  const [riders, setRiders] = useState([]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'delete'
  const [selectedRider, setSelectedRider] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', isActive: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    riderService
      .listRiders({ limit: 50, search: query })
      .then((result) => {
        if (active) setRiders(result.riders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load riders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, refreshKey]);

  const filteredRiders = riders.filter(
    (rider) =>
      !query ||
      `${rider.fullName} ${rider.phone} ${rider.username}`
        .toLowerCase()
        .includes(query.toLowerCase())
  );
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredRiders.length / pageSize));
  const pageRiders = filteredRiders.slice((page - 1) * pageSize, page * pageSize);

  const closeModal = () => {
    setModalMode(null);
    setSelectedRider(null);
    setError('');
  };

  const openCreate = () => {
    setSelectedRider(null);
    setForm({ name: '', phone: '', isActive: true });
    setModalMode('create');
    setError('');
  };

  const openEdit = (rider) => {
    setSelectedRider(rider);
    setForm({
      name: rider.fullName,
      phone: rider.phone === '—' ? '' : rider.phone,
      isActive: rider.isActive,
    });
    setModalMode('edit');
    setError('');
  };

  const openDelete = (rider) => {
    setSelectedRider(rider);
    setModalMode('delete');
    setError('');
  };

  const saveRider = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Rider name is required.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      contact_number: form.phone.trim(),
      is_active: form.isActive,
    };
    try {
      if (modalMode === 'create') {
        await riderService.createRider(payload);
        show('Rider added successfully.', 'success');
      } else if (selectedRider) {
        await riderService.updateRider(selectedRider.id, payload);
        show('Rider profile updated.', 'success');
      }
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save rider.');
    } finally {
      setSaving(false);
    }
  };

  const deleteRider = async () => {
    if (!selectedRider) return;
    setSaving(true);
    setError('');
    try {
      await riderService.deleteRider(selectedRider.id);
      show(`Removed rider ${selectedRider.fullName}.`, 'success');
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete rider.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="riders-page">
      <div className="page-head">
        <div>
          <h1>Riders</h1>
          <p className="sub">Manage delivery riders and duty availability.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn-outline"
            disabled={!riders.length}
            onClick={() =>
              exportFormalPdf({
                filename: 'riders-report.pdf',
                title: 'Delivery Riders Roster',
                period: `As of ${formatPdfDateTime()}`,
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                columns: ['Rider Name', 'Username', 'Contact', 'Status'],
                rows: riders.map((r) => [r.fullName, r.username, r.phone, r.status]),
                totals: [
                  { label: 'Total Riders', value: String(riders.length) },
                  { label: 'Active Riders', value: String(riders.filter((r) => r.isActive).length) },
                ],
              })
            }
          >
            <Icon name="download" size={16} />
            <span>Export PDF</span>
          </button>
          {canManage && (
            <button type="button" className="btn" onClick={openCreate}>
              <Icon name="plus" size={16} />
              <span>Add rider</span>
            </button>
          )}
        </div>
      </div>

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Total riders</span>
            <b>{riders.length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>On duty</span>
            <b>{riders.filter((r) => r.isActive).length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Off duty</span>
            <b>{riders.filter((r) => !r.isActive).length}</b>
          </div>
        </article>
      </section>

      <LiveRouteMap
        riders={riders.map((r) => ({
          rider_id: r.id,
          name: r.fullName,
          is_active: r.isActive,
          current_lat: r.current_lat,
          current_lng: r.current_lng,
          location_updated_at: r.location_updated_at,
        }))}
        title="Staff Fleet Map — Track Riders & Current Status"
      />

      <div className="toolbar">
        <div className="toolbar-right">
          <input
            className="plain"
            type="search"
            placeholder="Search rider..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {error && !modalMode && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <section className="card flush">
        {loading ? (
          <LoadingState label="Loading riders..." />
        ) : !pageRiders.length ? (
          <EmptyState
            icon="bike"
            title="No riders found"
            description="Add delivery riders to assign routes and dispatch orders."
            action={
              canManage && (
                <button type="button" className="btn" onClick={openCreate}>
                  <Icon name="plus" size={16} />
                  <span>Add rider</span>
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="roomy">
                <thead>
                  <tr>
                    <th>Rider</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRiders.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.fullName}</strong>
                        <br />
                        <small>{r.username}</small>
                      </td>
                      <td>{r.phone}</td>
                      <td>
                        <StatusTag status={r.status} />
                      </td>
                      <td>
                        {canManage ? (
                          <div className="row-actions">
                            <button
                              type="button"
                              className="action-link"
                              onClick={() => openEdit(r)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="action-link action-link-danger"
                              onClick={() => openDelete(r)}
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="pager">
                <small>
                  Showing {pageRiders.length} of {filteredRiders.length} riders
                </small>
                <div>
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <span className="pg">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <Modal
        open={modalMode === 'create' || modalMode === 'edit'}
        onClose={closeModal}
        title={modalMode === 'create' ? 'Add delivery rider' : 'Edit rider'}
      >
        <form onSubmit={saveRider}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Full name</label>
            <input
              type="text"
              required
              placeholder="e.g. Juan Dela Cruz"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Contact number</label>
            <input
              type="tel"
              placeholder="e.g. 0917 555 0100"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
            />
          </div>
          <div className="form-group">
            <label>Duty status</label>
            <select
              value={form.isActive ? 'active' : 'inactive'}
              onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : modalMode === 'create' ? 'Create rider' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'delete'}
        onClose={closeModal}
        title="Delete rider"
        subtitle="This action cannot be undone."
      >
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <p>
          Are you sure you want to remove <strong>{selectedRider?.fullName}</strong>?
        </p>
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={closeModal}>
            Cancel
          </button>
          <button type="button" className="btn-danger" disabled={saving} onClick={deleteRider}>
            {saving ? 'Deleting...' : 'Delete rider'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
