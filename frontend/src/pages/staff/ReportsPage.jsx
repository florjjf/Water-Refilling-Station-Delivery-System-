import { useState, useEffect } from 'react';
import { reportService } from '../../api/reportService';
import { useAuth } from '../../hooks/useAuth';
import { formatPeso } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { exportExecutiveReportPdf, exportFormalPdf, formatPdfDateTime } from '../../utils/pdfExport';
import { LoadingState, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

function getStartDate(endDate, days) {
  const start = new Date(`${endDate}T00:00:00`);
  start.setDate(start.getDate() - (days - 1));
  const month = String(start.getMonth() + 1).padStart(2, '0');
  const day = String(start.getDate()).padStart(2, '0');
  return `${start.getFullYear()}-${month}-${day}`;
}

export function ReportsPage() {
  const { user } = useAuth();
  const [days, setDays] = useState(7);
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [orders, setOrders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    if (!endDate) {
      setError('Select an end date for the report.');
      setLoading(false);
      return () => {
        active = false;
      };
    }
    const start = getStartDate(endDate, days);
    const end = `${endDate}T23:59:59.999`;
    Promise.all([
      reportService.getOrdersByDateRange(`${start}T00:00:00`, end),
      reportService.getDeliveriesByDateRange(`${start}T00:00:00`, end),
      reportService.getPaymentsByDateRange(`${start}T00:00:00`, end),
    ])
      .then(([orderRows, deliveryRows, paymentRows]) => {
        if (!active) return;
        setOrders(orderRows || []);
        setDeliveries(deliveryRows || []);
        setPayments(paymentRows || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load report data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, endDate]);

  const startDate = endDate ? getStartDate(endDate, days) : '';
  const periodLabel = startDate ? `${startDate} to ${endDate} (Last ${days} days)` : `Last ${days} days`;
  const reportId = `RPT-${endDate.replace(/-/g, '')}-${days}D`;
  const preparedBy = user?.full_name || user?.email || 'Station Staff';

  const totalBilled = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const collected = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const outstanding = orders.reduce((sum, o) => sum + Number(o.balance || 0), 0);
  const totalGallons = orders.reduce((sum, o) => sum + Number(o.totalGallons || 0), 0);

  const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;
  const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length;
  const deliveredDeliveries = deliveries.filter((d) => d.status === 'Delivered').length;
  const qrVerifiedCount = orders.filter((o) => Boolean(o.qrVerifiedAt)).length;

  const pct = (num, den) => (den > 0 ? Math.round((num / den) * 100) : 0);
  const fulfillmentPct = pct(deliveredOrders, orders.length);
  const deliveryPct = pct(deliveredDeliveries, deliveries.length);
  const collectionPct = pct(collected, totalBilled);
  const qrPct = pct(qrVerifiedCount, deliveredOrders);

  const metrics = [
    {
      label: 'Order Fulfillment Rate',
      sub: `${deliveredOrders} of ${orders.length} orders delivered`,
      percent: fulfillmentPct,
      displayValue: `${fulfillmentPct}%`,
    },
    {
      label: 'Delivery Completion Rate',
      sub: `${deliveredDeliveries} of ${deliveries.length} dispatches completed`,
      percent: deliveryPct,
      displayValue: `${deliveryPct}%`,
    },
    {
      label: 'Payment Collection Rate',
      sub: `${formatPeso(collected)} collected of ${formatPeso(totalBilled)} billed`,
      percent: collectionPct,
      displayValue: `${collectionPct}%`,
    },
    {
      label: 'QR Verification Rate',
      sub: `${qrVerifiedCount} of ${deliveredOrders} delivered orders QR-verified`,
      percent: qrPct,
      displayValue: `${qrPct}%`,
    },
  ];

  const highlights = [
    `${deliveredOrders} water refill order(s) delivered totaling ${totalGallons} gallon(s).`,
    `${formatPeso(collected)} collected across ${payments.length} payment transaction(s).`,
    `${qrVerifiedCount} delivery completion(s) verified via rider QR scan.`,
  ];

  const followUps = [
    pendingOrders > 0
      ? `${pendingOrders} pending order(s) still awaiting dispatch or rider assignment.`
      : 'All queued orders have been dispatched.',
    outstanding > 0
      ? `${formatPeso(outstanding)} outstanding balance pending collection.`
      : 'No outstanding receivables for this reporting period.',
    cancelledOrders > 0
      ? `${cancelledOrders} order(s) cancelled during this period — review notes.`
      : 'Zero order cancellations recorded in this period.',
  ];

  const summaryComment = `During ${periodLabel}, AguaVita Water Refilling Station processed ${orders.length} order(s) (${totalGallons} gallons) with ${formatPeso(totalBilled)} billed and ${formatPeso(collected)} collected (${collectionPct}% collection rate).`;

  const handleDownloadExecutivePdf = () => {
    exportExecutiveReportPdf({
      filename: `aguavita-report-${endDate}-${days}d.pdf`,
      eyebrow: `STATION OPERATIONS  •  LAST ${days} DAYS`,
      title: 'Station Operations & Delivery Report',
      subtitle: `Prepared by ${preparedBy}  •  ${formatPdfDateTime(new Date())}`,
      reportId,
      period: periodLabel,
      preparedBy,
      bannerTitle: 'OVERALL PERFORMANCE SUMMARY',
      bannerHeadline: `${fulfillmentPct}% FULFILLED  •  ${formatPeso(collected)} COLLECTED`,
      bannerSub: `${orders.length} orders  •  ${deliveries.length} deliveries`,
      metrics,
      highlights,
      followUps,
      summaryComment,
      columns: ['Order #', 'Customer', 'Gallons', 'Total', 'Paid', 'Status', 'Date & Time'],
      rows: orders.map((o) => [
        `#${o.order_number}`,
        o.customerName,
        String(o.totalGallons),
        formatPeso(o.total),
        formatPeso(o.amount_paid),
        o.status,
        formatFullDateTime(o.created_at),
      ]),
    });
  };

  const handleDownloadPaymentsPdf = () => {
    exportFormalPdf({
      filename: `payments-report-${endDate}-${days}d.pdf`,
      title: 'Payments Collection Report',
      period: periodLabel,
      preparedBy,
      columns: ['Payment #', 'Order', 'Amount', 'Method', 'Date & Time'],
      rows: payments.map((p) => [
        String(p.payment_id || p.id),
        `#${p.order_id?.order_number || p.order_id}`,
        formatPeso(p.amount),
        p.payment_method || 'Cash',
        formatFullDateTime(p.payment_date),
      ]),
      totals: [
        { label: 'Payments Recorded', value: String(payments.length) },
        { label: 'Total Collected', value: formatPeso(collected) },
      ],
    });
  };

  return (
    <div className="reports-page">
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="sub">Executive station summary, metrics, and formal PDF exports.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn-outline"
            disabled={!payments.length}
            onClick={handleDownloadPaymentsPdf}
          >
            <Icon name="download" size={16} />
            <span>Payments PDF</span>
          </button>
          <button
            type="button"
            className="btn"
            disabled={loading}
            onClick={handleDownloadExecutivePdf}
          >
            <Icon name="download" size={16} />
            <span>Download Full Report PDF</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="controls">
        <div className="control-group">
          <label htmlFor="report-days">Period</label>
          <select
            id="report-days"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="365">Annual / Yearly (365 days)</option>
          </select>
        </div>
        <div className="control-group">
          <label htmlFor="report-end-date">End date</label>
          <input
            id="report-end-date"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Generating station performance report..." />
      ) : (
        <article className="card exec-report">
          <div className="exec-header">
            <span className="exec-eyebrow">
              STATION OPERATIONS &bull; LAST {days} DAYS
            </span>
            <h2>Station Operations &amp; Delivery Report</h2>
            <p className="exec-sub">
              Prepared by {preparedBy} &bull; {formatPdfDateTime(new Date())}
            </p>
          </div>

          <div className="exec-meta-grid">
            <div>
              <span>STATION</span>
              <strong>AguaVita Water Station</strong>
            </div>
            <div>
              <span>REPORT ID</span>
              <strong>{reportId}</strong>
            </div>
            <div>
              <span>PREPARED BY</span>
              <strong>{preparedBy}</strong>
            </div>
            <div>
              <span>REPORT PERIOD</span>
              <strong>{periodLabel}</strong>
            </div>
            <div>
              <span>TOTAL VOLUME</span>
              <strong>
                {orders.length} orders / {totalGallons} gal
              </strong>
            </div>
            <div>
              <span>OUTSTANDING BALANCE</span>
              <strong>{formatPeso(outstanding)}</strong>
            </div>
          </div>

          <div className="exec-banner">
            <div>
              <span>OVERALL PERFORMANCE SUMMARY</span>
              <strong>
                {fulfillmentPct}% FULFILLED &bull; {formatPeso(collected)} COLLECTED
              </strong>
            </div>
            <small>
              {orders.length} orders &bull; {deliveries.length} deliveries
            </small>
          </div>

          <div className="exec-section">
            <h4>OPERATIONAL METRICS</h4>
            <div className="exec-metrics">
              {metrics.map((m) => (
                <div key={m.label} className="exec-metric-row">
                  <div className="exec-metric-label">
                    <strong>{m.label}</strong>
                    <small>{m.sub}</small>
                  </div>
                  <div className="exec-bar-track" aria-hidden="true">
                    <div
                      className="exec-bar-fill"
                      style={{ width: `${Math.min(100, m.percent)}%` }}
                    />
                  </div>
                  <span className="exec-metric-val">{m.displayValue}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="exec-two-col">
            <div className="exec-section">
              <h4>OPERATIONAL HIGHLIGHTS</h4>
              <ul className="exec-list exec-list-plus">
                {highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="exec-section">
              <h4 className="gold">ATTENTION &amp; FOLLOW-UPS</h4>
              <ul className="exec-list exec-list-arrow">
                {followUps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="exec-section">
            <h4>STATION SUMMARY</h4>
            <p className="exec-comment">{summaryComment}</p>
          </div>

          {orders.length > 0 && (
            <div className="exec-section">
              <h4>ITEMIZED ORDERS BREAKDOWN</h4>
              <div className="table-wrap" style={{ padding: 0 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Gallons</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Date &amp; Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 10).map((o) => (
                      <tr key={o.id}>
                        <td>
                          <strong>#{o.order_number}</strong>
                        </td>
                        <td>{o.customerName}</td>
                        <td>{o.totalGallons}</td>
                        <td>{formatPeso(o.total)}</td>
                        <td>
                          <StatusTag status={o.status} />
                        </td>
                        <td>{formatFullDateTime(o.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="exec-signatures">
            <div>
              <div className="exec-sig-line" />
              <strong>{preparedBy}</strong>
              <small>Prepared &bull; {formatPdfDateTime(new Date())}</small>
            </div>
            <div>
              <div className="exec-sig-line" />
              <strong>Station Owner / Manager</strong>
              <small>Acknowledgement &bull; Date: ___________</small>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
