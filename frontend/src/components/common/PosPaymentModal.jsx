import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { paymentService } from '../../api/paymentService';
import { deliveryService } from '../../api/deliveryService';
import { formatPeso } from '../../config/constants';
import { exportTransactionReceiptPdf } from '../../utils/pdfExport';
import { useToast } from '../../hooks/useToast';
import { Modal } from './UI';

const METHODS = ['Cash', 'GCash', 'Bank transfer', 'QR Code'];

export function PosPaymentModal({
  open,
  onClose,
  order,
  delivery = null,
  isRider = false,
  preparedBy = 'AguaVita Staff',
  onCompleted,
}) {
  const { show } = useToast();
  const [method, setMethod] = useState('Cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [allowCredit, setAllowCredit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [completedPayment, setCompletedPayment] = useState(null);
  const [qrImgFailed, setQrImgFailed] = useState(false);
  const [fallbackQrUrl, setFallbackQrUrl] = useState('');

  const dueAmount = Math.max(0, Number(order?.balance ?? order?.total ?? order?.total_amount ?? 0));
  const numericPaid = Number(amountPaid || 0);
  const changeAmount = method === 'Cash' ? Math.max(0, numericPaid - dueAmount) : 0;
  const remainingAfter = Math.max(0, dueAmount - numericPaid);

  useEffect(() => {
    if (open && order) {
      setMethod('Cash');
      setAmountPaid(dueAmount > 0 ? String(dueAmount) : '');
      setAllowCredit(false);
      setCompletedPayment(null);
      setQrImgFailed(false);
    }
  }, [open, order, dueAmount]);

  useEffect(() => {
    if (!open) return;
    const qrPayload = `INSTAPAY|AGUAVITA|ORDER:${order?.orderNumber || order?.order_number || ''}|AMT:${dueAmount.toFixed(2)}`;
    QRCode.toDataURL(qrPayload, { width: 220, margin: 2 }).then(setFallbackQrUrl).catch(() => {});
  }, [open, order, dueAmount]);

  if (!open || !order) return null;

  const isDigitalQr = method === 'GCash' || method === 'Bank transfer' || method === 'QR Code';

  const handleConfirmPayment = async () => {
    const tendered = isDigitalQr ? dueAmount : numericPaid;
    if (!Number.isFinite(tendered) || tendered <= 0) {
      show('Enter an amount paid greater than zero.', 'error');
      return;
    }
    if (!isDigitalQr && tendered < dueAmount && !allowCredit) {
      show('Amount paid is less than due amount. Check "Allow Partial / Credit" or enter full amount.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payment = await paymentService.createPayment({
        order_id: order.id || order.order_id,
        tendered_amount: tendered,
        payment_method: method,
        allow_credit: allowCredit,
        payment_date: new Date().toISOString(),
      });

      // If rider is completing this delivery from POS, mark delivery Delivered as well
      if (isRider && delivery && !['Delivered', 'Cancelled'].includes(delivery.status || delivery.delivery_status)) {
        try {
          await deliveryService.updateStatus(delivery.id || delivery.delivery_id, 'Delivered');
        } catch {
          // Non-fatal if already delivered
        }
      }

      setCompletedPayment(payment);
      show(
        changeAmount > 0
          ? `Order finished! Change: ${formatPeso(changeAmount)}`
          : `Payment via ${method} completed!`,
        'success'
      );
      if (onCompleted) onCompleted(payment);
    } catch (err) {
      show(err?.message || 'Unable to process payment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintReceipt = async () => {
    const itemDesc = order.items?.map((i) => i.gallon_type).join(', ') || 'Purified Water (5-Gallon)';
    await exportTransactionReceiptPdf({
      receiptNumber: completedPayment?.receipt_number || `RCP-${order.orderNumber || order.order_number || ''}`,
      orderNumber: order.orderNumber || order.order_number || '',
      date: completedPayment?.payment_date || new Date(),
      customerName: order.customerName || 'Customer',
      customerAddress: order.customerAddress || '',
      gallonType: itemDesc,
      quantity: order.totalGallons || order.quantity || 1,
      totalAmount: order.total ?? order.total_amount ?? dueAmount,
      amountPaid: completedPayment?.amount_paid ?? Math.min(dueAmount, isDigitalQr ? dueAmount : numericPaid),
      tenderedAmount: completedPayment?.tendered_amount ?? (isDigitalQr ? dueAmount : numericPaid),
      changeAmount: completedPayment?.change_amount ?? changeAmount,
      paymentMethod: completedPayment?.payment_method || method,
      paymentStatus: remainingAfter > 0 && !isDigitalQr ? 'Partial' : 'Paid',
      preparedBy,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`POS Checkout — #${order.orderNumber || order.order_number || ''}`}
      subtitle={`${order.customerName || 'Customer'} · ${order.totalGallons || order.quantity || 1} gallon(s)`}
      maxWidth={500}
    >
      <div style={{ display: 'grid', gap: '1rem' }}>
        {/* POS Due Summary Card */}
        <div
          className="card"
          style={{
            padding: '0.9rem 1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-subtle, rgba(2,132,199,0.08))',
            border: '1px solid var(--border-color)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Amount Due
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 700 }}>{formatPeso(dueAmount)}</div>
          </div>
          {method === 'Cash' && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {numericPaid >= dueAmount ? 'Change (Sukli)' : 'Remaining Balance'}
              </div>
              <div
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 700,
                  color: numericPaid >= dueAmount ? 'var(--success, #16a34a)' : 'var(--danger, #dc2626)',
                }}
              >
                {formatPeso(numericPaid >= dueAmount ? changeAmount : remainingAfter)}
              </div>
            </div>
          )}
        </div>

        {/* Method Selector Pills */}
        <div>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.45rem' }}>
            Payment Method
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.45rem' }}>
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                className={method === m ? 'btn' : 'btn-outline'}
                style={{ padding: '0.55rem 0.4rem', fontSize: '0.84rem', justifyContent: 'center' }}
                onClick={() => setMethod(m)}
                disabled={Boolean(completedPayment)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Cash POS Input + Quick Cash */}
        {method === 'Cash' && !completedPayment && (
          <>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="pos-amount-paid">Amount Paid by Customer (₱)</label>
              <input
                id="pos-amount-paid"
                type="number"
                min="0.01"
                step="0.01"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                style={{ fontSize: '1.15rem', fontWeight: 600 }}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {[
                { label: 'Exact', val: dueAmount },
                { label: '₱50', val: 50 },
                { label: '₱100', val: 100 },
                { label: '₱200', val: 200 },
                { label: '₱500', val: 500 },
                { label: '₱1,000', val: 1000 },
              ].map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className="btn-outline"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                  onClick={() => setAmountPaid(String(q.val))}
                >
                  {q.label}
                </button>
              ))}
            </div>
            {numericPaid > 0 && numericPaid < dueAmount && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={allowCredit}
                  onChange={(e) => setAllowCredit(e.target.checked)}
                />
                <span>Allow Partial / Credit Balance ({formatPeso(remainingAfter)} remaining)</span>
              </label>
            )}
          </>
        )}

        {/* GCash / Bank Transfer / QR Code Display */}
        {isDigitalQr && !completedPayment && (
          <div
            style={{
              textAlign: 'center',
              padding: '1rem',
              borderRadius: '12px',
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
              Scan to Pay via {method} (InstaPay)
            </div>
            <div style={{ fontSize: '0.84rem', color: '#475569', marginBottom: '0.6rem' }}>
              Amount to send: <strong>{formatPeso(dueAmount)}</strong>
            </div>
            {!qrImgFailed ? (
              <img
                src={(() => {
                  const sid = order?.store_id || order?.storeId;
                  if (order?.storeQrUrl) return order.storeQrUrl;
                  if (sid) return localStorage.getItem(`aguavita_store_qr_${sid}`) || '/assets/instapay-qr.png';
                  try {
                    const activeStore = JSON.parse(localStorage.getItem('aguavita_active_store') || 'null');
                    if (activeStore?.ewallet_qr_url) return activeStore.ewallet_qr_url;
                    if (activeStore?.store_id) {
                      return localStorage.getItem(`aguavita_store_qr_${activeStore.store_id}`) || '/assets/instapay-qr.png';
                    }
                  } catch {
                    // Ignore
                  }
                  return '/assets/instapay-qr.png';
                })()}
                alt="InstaPay GCash / Bank Transfer QR Code"
                onError={() => setQrImgFailed(true)}
                style={{ width: 210, height: 210, objectFit: 'contain', margin: '0 auto', display: 'block' }}
              />
            ) : fallbackQrUrl ? (
              <img
                src={fallbackQrUrl}
                alt="Payment QR Code"
                style={{ width: 210, height: 210, objectFit: 'contain', margin: '0 auto', display: 'block' }}
              />
            ) : null}
          </div>
        )}

        {/* Completed Banner */}
        {completedPayment && (
          <div
            className="card"
            style={{
              padding: '0.9rem',
              border: '1px solid var(--success, #16a34a)',
              textAlign: 'center',
            }}
          >
            <strong>Payment Recorded ({completedPayment.receipt_number || 'Paid'})</strong>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Method: {completedPayment.payment_method || method} · Paid: {formatPeso(completedPayment.amount_paid ?? dueAmount)}
              {Number(completedPayment.change_amount || changeAmount) > 0
                ? ` · Change: ${formatPeso(completedPayment.change_amount ?? changeAmount)}`
                : ''}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-outline"
            onClick={handlePrintReceipt}
          >
            Print Receipt (PDF)
          </button>

          {!completedPayment ? (
            <button
              type="button"
              className="btn"
              disabled={saving}
              onClick={handleConfirmPayment}
            >
              {saving
                ? 'Processing...'
                : isDigitalQr
                ? 'Done Paying — Finish Order'
                : 'Complete Payment'}
            </button>
          ) : (
            <button type="button" className="btn" onClick={onClose}>
              Done
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
