import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useToast } from '../../hooks/useToast';
import { Icon } from './Icon';
import { StatusTag } from './UI';

export function OrderQrCode({ qrToken, orderNumber, qrVerifiedAt, compact = false }) {
  const { show } = useToast();
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!qrToken) {
      setDataUrl('');
      return;
    }
    const scanUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/rider/scan/${encodeURIComponent(qrToken)}`
        : qrToken;
    QRCode.toDataURL(scanUrl, {
      width: compact ? 140 : 210,
      margin: 2,
      color: { dark: '#0b1526', light: '#ffffff' },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [qrToken, compact]);

  if (!qrToken) {
    return (
      <div className="qr-empty">
        <Icon name="qr-code" size={24} />
        <span>QR code will be generated for new orders.</span>
      </div>
    );
  }

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(qrToken);
      show('Order QR code copied.', 'success');
    } catch {
      show('Copy failed. Select the code manually.', 'warning');
    }
  };

  return (
    <div className={`qr-card ${compact ? 'qr-card-compact' : ''}`}>
      {dataUrl && (
        <img
          src={dataUrl}
          alt={`QR verification code for order ${orderNumber || ''}`}
          className="qr-image"
        />
      )}
      <div className="qr-meta">
        <div className="qr-token-row">
          <code className="qr-token">{qrToken}</code>
          <button
            type="button"
            className="action-link"
            onClick={copyToken}
            title="Copy QR token"
          >
            <Icon name="copy" size={14} />
          </button>
        </div>
        {qrVerifiedAt ? (
          <StatusTag
            status="Delivered"
            label={`QR Verified ${new Date(qrVerifiedAt).toLocaleDateString()}`}
          />
        ) : (
          <small>Show this QR code upon delivery for instant verification.</small>
        )}
        {!compact && dataUrl && (
          <a
            href={dataUrl}
            download={`${orderNumber || 'order'}-qr.png`}
            className="btn-outline btn-sm"
          >
            <Icon name="download" size={14} />
            <span>Download QR</span>
          </a>
        )}
      </div>
    </div>
  );
}
