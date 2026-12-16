import { useState, useEffect } from 'react';
import { payrollService } from '../../api/payrollService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatPeso, ROLES } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { LoadingState, StatusTag } from '../../components/common/UI';
import { exportFormalPdf, formatPdfDateTime } from '../../utils/pdfExport';

export function PayrollPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [period, setPeriod] = useState('weekly');
  const [payrollData, setPayrollData] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [startingMoney, setStartingMoney] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');
  const [savingShift, setSavingShift] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isOwner = user?.role === ROLES.OWNER;
  const canAudit = isOwner || user?.staff_role === 'auditor';

  const loadAll = (selPeriod = period) => {
    setLoading(true);
    setError('');
    Promise.all([
      payrollService.listAllPayroll(selPeriod),
      payrollService.listShifts().catch(() => []),
      canAudit ? payrollService.listAuditLogs(40).catch(() => []) : Promise.resolve([]),
    ])
      .then(([payRes, shiftRes, auditRes]) => {
        setPayrollData(payRes);
        setShifts(Array.isArray(shiftRes) ? shiftRes : []);
        setAuditLogs(Array.isArray(auditRes) ? auditRes : []);
        if (!selectedRiderId && payRes?.riders?.length) {
          setSelectedRiderId(payRes.riders[0].rider_id);
        }
      })
      .catch((err) => {
        setError(err?.message || 'Unable to load payroll data.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll(period);
  }, [period]);

  const handleSetStartingMoney = async (e) => {
    e.preventDefault();
    if (!selectedRiderId) return;
    setSavingShift(true);
    try {
      await payrollService.setStartingMoney({
        rider_id: selectedRiderId,
        starting_money: Number(startingMoney || 0),
        notes: shiftNotes,
      });
      show('Rider starting money updated.', 'success');
      setStartingMoney('');
      setShiftNotes('');
      loadAll(period);
    } catch (err) {
      show(err?.message || 'Unable to set starting money.', 'error');
    } finally {
      setSavingShift(false);
    }
  };

  const handleVerifyPayroll = async (r) => {
    try {
      await payrollService.verifyPayroll({
        rider_id: r.rider_id,
        period_type: period,
        period_start: payrollData.period_start,
        period_end: payrollData.period_end,
        gallons_delivered: r.total_gallons,
        rate_per_gallon: payrollData.rate_per_gallon,
        total_earnings: r.total_earnings,
      });
      show(`Payroll verified for ${r.name}.`, 'success');
      loadAll(period);
    } catch (err) {
      show(err?.message || 'Unable to verify payroll.', 'error');
    }
  };

  if (loading) return <LoadingState label="Loading payroll and shifts..." />;

  const riders = payrollData?.riders || [];

  return (
    <div className="payroll-page">
      <div className="page-head">
        <div>
          <h1>Rider Payroll &amp; Shifts</h1>
          <p className="sub">
            Per-gallon rider earnings ({formatPeso(payrollData?.rate_per_gallon ?? 5)}/gal), shift starting money, and audit trail.
          </p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div className="chips">
            <button type="button" className={`chip ${period === 'weekly' ? 'on' : ''}`} onClick={() => setPeriod('weekly')}>
              Weekly
            </button>
            <button type="button" className={`chip ${period === 'monthly' ? 'on' : ''}`} onClick={() => setPeriod('monthly')}>
              Monthly
            </button>
          </div>
          <button
            type="button"
            className="btn-outline"
            disabled={!riders.length}
            onClick={() =>
              exportFormalPdf({
                filename: `rider-payroll-${period}.pdf`,
                title: `Rider Payroll Report (${period.toUpperCase()})`,
                period: `${payrollData?.period_start || ''} to ${payrollData?.period_end || ''} · ${formatPdfDateTime()}`,
                preparedBy: user?.full_name || user?.email || 'Owner / Auditor',
                columns: ['Rider', 'Status', 'Deliveries', 'Gallons', 'Rate/Gal', 'Total Earnings'],
                rows: riders.map((r) => [
                  r.name,
                  r.is_active === false ? 'Inactive' : 'Active',
                  String(r.total_deliveries || 0),
                  String(r.total_gallons || 0),
                  formatPeso(payrollData?.rate_per_gallon ?? 5),
                  formatPeso(r.total_earnings || 0),
                ]),
                totals: [
                  { label: 'Total Gallons', value: String(riders.reduce((s, r) => s + (r.total_gallons || 0), 0)) },
                  { label: 'Total Payroll', value: formatPeso(riders.reduce((s, r) => s + (r.total_earnings || 0), 0)) },
                ],
              })
            }
          >
            Export Payroll PDF
          </button>
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {isOwner && (
        <section className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>Set Rider Starting Money (Cash Float)</h3>
          <form onSubmit={handleSetStartingMoney} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
            <label>
              Rider
              <select value={selectedRiderId} onChange={(e) => setSelectedRiderId(e.target.value)} required>
                {riders.map((r) => (
                  <option key={r.rider_id} value={r.rider_id}>{r.name}</option>
                ))}
              </select>
            </label>
            <label>
              Starting Money (₱)
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 500"
                value={startingMoney}
                onChange={(e) => setStartingMoney(e.target.value)}
                required
              />
            </label>
            <label>
              Notes (optional)
              <input type="text" placeholder="Morning shift float" value={shiftNotes} onChange={(e) => setShiftNotes(e.target.value)} />
            </label>
            <button type="submit" className="btn" disabled={savingShift}>
              {savingShift ? 'Saving...' : 'Save Starting Money'}
            </button>
          </form>
        </section>
      )}

      <section className="card flush" style={{ marginBottom: '1rem' }}>
        <div className="card-head">
          <div>
            <h3>Payroll Summary ({payrollData?.period_start} to {payrollData?.period_end})</h3>
            <small>Calculated automatically from Delivered orders</small>
          </div>
        </div>
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr>
                <th>Rider</th>
                <th>Status</th>
                <th>Deliveries</th>
                <th>Gallons Delivered</th>
                <th>Rate / Gallon</th>
                <th>Total Earnings</th>
                {canAudit && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {riders.map((r) => (
                <tr key={r.rider_id}>
                  <td><strong>{r.name}</strong></td>
                  <td>
                    <StatusTag status={r.is_active === false ? 'Inactive' : 'Active'} />
                  </td>
                  <td>{r.total_deliveries}</td>
                  <td>{r.total_gallons}</td>
                  <td>{formatPeso(payrollData?.rate_per_gallon ?? 5)}</td>
                  <td><strong>{formatPeso(r.total_earnings)}</strong></td>
                  {canAudit && (
                    <td>
                      <button type="button" className="action-link" onClick={() => handleVerifyPayroll(r)}>
                        Verify Payroll
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card flush" style={{ marginBottom: '1rem' }}>
        <div className="card-head">
          <div>
            <h3>Recent Rider Shifts &amp; Starting Money</h3>
            <small>Shift cash float records</small>
          </div>
        </div>
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr>
                <th>Date</th>
                <th>Rider</th>
                <th>Starting Money</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {shifts.length === 0 ? (
                <tr><td colSpan="5">No shift starting money records yet.</td></tr>
              ) : shifts.map((s) => (
                <tr key={s.shift_id}>
                  <td>{s.shift_date}</td>
                  <td><strong>{s.riders?.name || s.rider_id}</strong></td>
                  <td>{formatPeso(s.starting_money)}</td>
                  <td>{s.status}</td>
                  <td>{s.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canAudit && (
        <section className="card flush">
          <div className="card-head">
            <div>
              <h3>Audit Trail (Payments, Payroll &amp; Customer Deletions)</h3>
              <small>Recent system audit events</small>
            </div>
          </div>
          <div className="table-wrap">
            <table className="roomy">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr><td colSpan="4">No audit entries recorded yet.</td></tr>
                ) : auditLogs.map((a) => (
                  <tr key={a.audit_id}>
                    <td>{formatFullDateTime(a.created_at)}</td>
                    <td><strong>{a.action}</strong></td>
                    <td>{a.target_id || '—'}</td>
                    <td><small>{JSON.stringify(a.details || {})}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
