import { useState } from 'react';
import { orderService } from '../../api/orderService';
import { useToast } from '../../hooks/useToast';
import { formatPeso } from '../../config/constants';
import { Modal, StatusTag } from './UI';
import { Icon } from './Icon';

export function QrVerifyModal({ open, onClose, onVerified }) {
  const { show } = useToast();
  const [qrInput, setQrInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    setQrInput('');
    setResult(null);
    setError('');
    onClose?.();
  };

  const runVerify = async (confirmDelivery) => {
    if (!qrInput.trim()) {
      setError('Enter or scan an Order QR token.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await orderService.verifyQr(qrInput.trim(), confirmDelivery);
      setResult(res);
      if (res.deliveryConfirmed) {
        show(`Order #${res.order.orderNumber} verified and marked Delivered!`, 'success');
        onVerified?.(res.order);
      } else {
        show(`Order #${res.order.orderNumber} QR verified.`, 'info');
      }
    } catch (err) {
      setResult(null);
      setError(err.message || 'QR verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Verify Order QR Code"
      subtitle="Scan or paste the customer's unique Order QR token to verify and complete delivery."
    >
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-group">
        <label>Order QR token</label>
        <input
          type="text"
          placeholder="e.g. AGV-ORD-1001-A1B2C3D4"
          value={qrInput}
          onChange={(e) => setQrInput(e.target.value)}
        />
      </div>

      {result?.order && (
        <div className="qr-verify-result">
          <div className="qr-verify-row">
            <strong>Order #{result.order.orderNumber}</strong>
            <StatusTag status={result.order.status} />
          </div>
          <p>
            Customer: <strong>{result.order.customerName}</strong>
          </p>
          <p>
            Gallons: <strong>{result.order.totalGallons}</strong> &bull; Total:{' '}
            <strong>{formatPeso(result.order.total)}</strong>
          </p>
          {result.order.qrVerifiedAt && (
            <small>
              Verified at {new Date(result.order.qrVerifiedAt).toLocaleString()}
            </small>
          )}
        </div>
      )}

      <div className="modal-actions">
        <button type="button" className="btn-outline" onClick={handleClose}>
          Close
        </button>
        <button
          type="button"
          className="btn-outline"
          disabled={loading}
          onClick={() => runVerify(false)}
        >
          <Icon name="qr-code" size={16} />
          <span>Check QR</span>
        </button>
        <button
          type="button"
          className="btn"
          disabled={loading}
          onClick={() => runVerify(true)}
        >
          <Icon name="check" size={16} />
          <span>{loading ? 'Verifying...' : 'Verify & Mark Delivered'}</span>
        </button>
      </div>
    </Modal>
  );
}
