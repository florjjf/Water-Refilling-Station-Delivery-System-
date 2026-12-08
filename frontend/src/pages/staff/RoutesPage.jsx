import { useState, useEffect, useContext } from 'react';
import { routeService } from '../../api/routeService';
import { riderService } from '../../api/riderService';
import { AuthContext } from '../../contexts/AuthContext';
import { ROLES } from '../../config/constants';
import { exportFormalPdf, formatPdfDateTime } from '../../utils/pdfExport';

export function RoutesPage() {
  const { user } = useContext(AuthContext);
  const canManage = user?.role === ROLES.OWNER;
  const [routes, setRoutes] = useState([]);
  const [riders, setRiders] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', destination: '', riderId: '', isActive: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      routeService.listRoutes({ limit: 50, search: query }),
      riderService.listRiders({ limit: 50 }),
    ])
      .then(([routeResult, riderResult]) => {
        if (!active) return;
        setRoutes(routeResult.routes || []);
        setRiders(riderResult.riders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load routes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [query]);

  const visibleRoutes = routes.filter((route) =>
    !query || `${route.name} ${route.destination} ${route.code}`.toLowerCase().includes(query.toLowerCase())
  );
  const ridersById = new Map(riders.map((rider) => [String(rider.id), rider]));
  const assignedRiderName = (route) => {
    const assigned = route.rider_id && typeof route.rider_id === 'object'
      ? route.rider_id
      : ridersById.get(String(route.rider_id));
    return assigned?.full_name || assigned?.name || 'Not assigned';
  };

  const startCreate = () => {
    setSelectedRoute(null);
    setCreating(true);
    setForm({ name: '', code: '', destination: '', riderId: '', isActive: true });
    setError('');
  };

  const editRoute = (route) => {
    setSelectedRoute(route);
    setCreating(false);
    setForm({
      name: route.name,
      code: route.route_code || route.code,
      destination: route.destination,
      riderId: route.rider_id && typeof route.rider_id === 'object' ? String(route.rider_id.rider_id || route.rider_id.id) : String(route.rider_id || ''),
      isActive: route.is_active,
    });
    setError('');
  };

  const saveRoute = async () => {
    if (!form.name.trim() || !form.code.trim() || !form.destination.trim()) {
      setError('Route name, code, and destination are required.');
      return;
    }
    setSaving(true);
    setError('');
    const routeData = {
      route_name: form.name.trim(),
      route_code: form.code.trim(),
      destination: form.destination.trim(),
      rider_id: form.riderId || null,
      is_active: form.isActive,
    };
    try {
      const savedRoute = creating
        ? await routeService.createRoute(routeData)
        : await routeService.updateRoute(selectedRoute.id, routeData);
      if (creating) {
        setRoutes((current) => [...current, savedRoute]);
      } else {
        setRoutes((current) => current.map((route) => route.id === savedRoute.id ? savedRoute : route));
      }
      setCreating(false);
      setSelectedRoute(null);
      setNotice(creating ? 'Route created.' : 'Route updated.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to save route.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="routes-page">
      <div className="page-head">
        <div>
          <h1>Routes</h1>
          <p className="sub">Manage delivery routes and rider assignments.</p>
        </div>
        <div className="actions">
          <button
            className="btn-outline"
            disabled={!routes.length}
            onClick={() =>
              exportFormalPdf({
                filename: 'routes-report.pdf',
                title: 'Delivery Routes Report',
                period: `As of ${formatPdfDateTime()}`,
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                columns: ['Route', 'Code', 'Destination', 'Assigned Rider', 'Status'],
                rows: routes.map((route) => [
                  route.name,
                  route.code,
                  route.destination,
                  assignedRiderName(route),
                  route.is_active ? 'Active' : 'Inactive',
                ]),
                totals: [{ label: 'Total Routes', value: String(routes.length) }],
              })
            }
          >
            Export PDF
          </button>
          {canManage && <button className="btn" onClick={startCreate}>+ New route</button>}
        </div>
      </div>

      {notice && <p className="form-success" role="status">{notice}</p>}
      {error && !selectedRoute && !creating && <p className="form-error" role="alert">{error}</p>}

      <section className="stats">
        <article className="card stat"><div><span>Active routes</span><b>{routes.filter((route) => route.is_active).length}</b></div></article>
        <article className="card stat"><div><span>Assigned riders</span><b>{routes.filter((route) => route.rider_id).length}</b></div></article>
      </section>

      <div className="toolbar">
        <div className="toolbar-right">
          <input className="plain" type="search" placeholder="Search route" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      </div>

      <section className="card flush">
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr><th>Route</th><th>Destination</th><th>Rider</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {!loading && visibleRoutes.map((route) => (
                <tr key={route._id}>
                  <td><strong>{route.name}</strong><br /><small>{route.route_code}</small></td>
                  <td>{route.destination}</td>
                  <td>{assignedRiderName(route)}</td>
                  <td><span className={`tag ${route.is_active ? 'green' : 'gray'}`}>{route.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td>{canManage ? <button className="action-link" onClick={() => editRoute(route)}>Edit route</button> : '—'}</td>
                </tr>
              ))}
              {loading && <tr><td colSpan="5">Loading routes…</td></tr>}
              {!loading && !error && !visibleRoutes.length && <tr><td colSpan="5">No routes found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {(creating || selectedRoute) && (
        <div className="modal-overlay" onClick={() => { if (!saving) { setCreating(false); setSelectedRoute(null); } }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="route-edit-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="route-edit-title">{creating ? 'Create route' : 'Edit route'}</h3>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-group">
              <label htmlFor="route-name">Route name</label>
              <input id="route-name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </div>
            <div className="form-group">
              <label htmlFor="route-code">Route code</label>
              <input id="route-code" value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} />
            </div>
            <div className="form-group">
              <label htmlFor="route-destination">Destination</label>
              <input id="route-destination" value={form.destination} onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))} />
            </div>
            <div className="form-group">
              <label htmlFor="route-rider">Assigned rider</label>
              <select id="route-rider" value={form.riderId} onChange={(event) => setForm((current) => ({ ...current, riderId: event.target.value }))}>
                <option value="">Not assigned</option>
                {riders.map((rider) => <option key={rider.id} value={rider.id}>{rider.full_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="route-status">Status</label>
              <select id="route-status" value={form.isActive ? 'active' : 'inactive'} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.value === 'active' }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn-outline" disabled={saving} onClick={() => { setCreating(false); setSelectedRoute(null); }}>Cancel</button>
              <button className="btn" disabled={saving} onClick={saveRoute}>{saving ? 'Saving…' : 'Save route'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
