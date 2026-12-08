import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { orderService } from '../../api/orderService';
import { useToast } from '../../hooks/useToast';
import { formatPeso } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { LoadingState, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

function extractToken(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';
  if (str.includes('/rider/scan/')) {
    return decodeURIComponent(str.split('/rider/scan/').pop().split(/[?#]/)[0].trim());
  }
  return str;
}

export function RiderScanPage() {
  const { token: paramToken } = useParams();
  const navigate = useNavigate();
  const { show } = useToast();

  const [manualToken, setManualToken] = useState(paramToken || '');
  const [activeToken, setActiveToken] = useState(paramToken || '');
  const [scanData, setScanData] = useState(null);
  const [loading, setLoading] = useState(Boolean(paramToken));
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  const scannerRef = useRef(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {}
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => { stopCamera(); }, []);

  useEffect(() => {
    if (!activeToken) {
      setScanData(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setSuccessMsg('');
    orderService
      .getOrderByQr(activeToken)
      .then((res) => {
        if (active) setScanData(res);
      })
      .catch((err) => {
        if (active) {
          setScanData(null);
          setError(err.message || 'Unable to load order for this QR code.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeToken]);

  const startCamera = async () => {
    setError('');
    setCameraActive(true);
    setTimeout(async () => {
      try {
        const scanner = new Html5Qrcode('rider-qr-reader');
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            const parsed = extractToken(decodedText);
            if (parsed) {
              stopCamera();
              setManualToken(parsed);
              setActiveToken(parsed);
              navigate(`/rider/scan/${encodeURIComponent(parsed)}`, { replace: true });
            }
          },
          () => {}
        );
      } catch (err) {
        setCameraActive(false);
        setError(err?.message || 'Camera access unavailable. Enter the QR code manually below.');
      }
    }, 100);
  };

  const handleManualLookup = (e) => {
    e.preventDefault();
    const parsed = extractToken(manualToken);
    if (!parsed) {
      setError('Enter or scan an Order QR code.');
      return;
    }
    setActiveToken(parsed);
    navigate(`/rider/scan/${encodeURIComponent(parsed)}`, { replace: true });
  };

  const handleAction = async (action) => {
    if (!activeToken) return;
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await orderService.verifyQr(activeToken, { action, notes: notes.trim() });
      setScanData((prev) => ({
        ...prev,
        order: res.order,
        isFinalized: true,
      }));
      const msg = `Order #${res.order.orderNumber} marked as ${res.action} by ${res.verifiedByRiderName} at ${formatFullDateTime(res.verifiedAt)}.`;
      setSuccessMsg(msg);
      show(msg, 'success');
    } catch (err) {
      const msg = err.message || 'Unable to update order.';
      setError(msg);
      show(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const order = scanData?.order;
  const isFinalized =
    scanData?.isFinalized || ['Delivered', 'Cancelled'].includes(order?.status);

  return (
    <div className="rider-scan-page">
      <div className="page-head">
        <div>
          <h1>Scan Order QR</h1>
          <p className="sub">Scan a customer&apos;s order QR code to mark Delivered or Cancelled.</p>
        </div>
        <div className="actions">
          <Link to="/rider/deliveries" className="btn-outline btn-sm">
            My Deliveries
          </Link>
        </div>
      </div>

      <section className="card card-pad">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
          <strong>Camera QR Scanner</strong>
          {!cameraActive ? (
            <button type="button" className="btn btn-sm" onClick={startCamera}>
              <Icon name="camera" size={16} />
              <span>Start Camera</span>
            </button>
          ) : (
            <button type="button" className="btn-outline btn-sm" onClick={stopCamera}>
              Stop Camera
            </button>
          )}
        </div>

        {cameraActive && (
          <div id="rider-qr-reader" className="scanner-box" style={{ marginBottom: 16 }} />
        )}

        <form onSubmit={handleManualLookup} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="plain"
            style={{ flex: 1, minWidth: 200 }}
            placeholder="Paste QR token or scan URL..."
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
          />
          <button type="submit" className="btn-outline">
            <Icon name="search" size={16} />
            <span>Load Order</span>
          </button>
        </form>
      </section>

      {loading && <LoadingState label="Verifying QR and checking assignment..." />}

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="form-success" role="status">
          {successMsg}
        </div>
      )}

      {!loading && order && (
        <section className="card">
          <div className="card-head">
            <div>
              <h3>Order #{order.orderNumber}</h3>
              <small>Created {formatFullDateTime(order.createdAt)}</small>
            </div>
            <StatusTag status={order.status} />
          </div>

          <div className="detail-grid">
            <div>
              <span>Customer</span>
              <strong>{order.customerName}</strong>
            </div>
            <div>
              <span>Address</span>
              <strong>{order.customerAddress || '—'}</strong>
            </div>
            <div>
              <span>Gallons</span>
              <strong>{order.totalGallons}</strong>
            </div>
            <div>
              <span>Total Amount</span>
              <strong>{formatPeso(order.total)}</strong>
            </div>
          </div>

          <div className="card-pad" style={{ borderTop: '1px solid var(--border)' }}>
            {isFinalized ? (
              <div className="form-success" style={{ marginBottom: 0 }}>
                This order is already <strong>{order.status}</strong>
                {order.qrVerifiedAt ? ` (${formatFullDateTime(order.qrVerifiedAt)})` : ''} and
                cannot be changed again.
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="rider-qr-notes">Delivery / cancellation note (optional)</label>
                  <input
                    id="rider-qr-notes"
                    type="text"
                    placeholder="e.g. Received by homeowner, or Customer not home"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <div className="rider-scan-actions">
                  <button
                    type="button"
                    className="btn btn-lg"
                    disabled={submitting}
                    onClick={() => handleAction('Delivered')}
                  >
                    <Icon name="check" size={18} />
                    <span>{submitting ? 'Saving...' : 'Mark as Delivered'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-lg"
                    disabled={submitting}
                    onClick={() => handleAction('Cancelled')}
                  >
                    <Icon name="x" size={18} />
                    <span>{submitting ? 'Saving...' : 'Mark as Cancelled'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
