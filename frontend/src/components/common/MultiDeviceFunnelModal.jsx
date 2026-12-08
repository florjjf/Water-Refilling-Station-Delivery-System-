import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { authService } from '../../api/authService';
import { useToast } from '../../hooks/useToast';
import { Modal } from './UI';
import { Icon } from './Icon';

const FUNNEL_ROLES = [
  { key: 'owner', label: 'Owner', email: 'owner@aguavita.local', portal: 'Admin & Operations' },
  { key: 'staff', label: 'Staff', email: 'staff@aguavita.local', portal: 'Orders & Dispatch' },
  { key: 'rider', label: 'Rider', email: 'rider@aguavita.local', portal: 'Rider Portal' },
  { key: 'customer', label: 'Customer', email: 'customer@aguavita.local', portal: 'Customer Portal' },
];

export function MultiDeviceFunnelModal({ open, onClose }) {
  const { show } = useToast();
  const [lanIps, setLanIps] = useState([]);
  const [selectedHost, setSelectedHost] = useState(() =>
    typeof window !== 'undefined' ? window.location.hostname : 'localhost'
  );
  const [qrMap, setQrMap] = useState({});
  const [loading, setLoading] = useState(false);

  const port = typeof window !== 'undefined' && window.location.port ? `:${window.location.port}` : '';
  const protocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    authService
      .getNetworkInfo()
      .then((res) => {
        const ips = res?.lanIps || [];
        setLanIps(ips);
        if (
          ips.length > 0 &&
          (selectedHost === 'localhost' || selectedHost === '127.0.0.1')
        ) {
          setSelectedHost(ips[0]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const generate = async () => {
      const entries = await Promise.all(
        FUNNEL_ROLES.map(async (role) => {
          const url = `${protocol}//${selectedHost}${port}/login?role=${role.key}`;
          const dataUrl = await QRCode.toDataURL(url, {
            width: 140,
            margin: 1,
            color: { dark: '#0b1526', light: '#ffffff' },
          });
          return [role.key, { url, dataUrl }];
        })
      );
      if (active) {
        setQrMap(Object.fromEntries(entries));
      }
    };
    generate();
    return () => {
      active = false;
    };
  }, [open, selectedHost, port, protocol]);

  const copyUrl = async (url, label) => {
    try {
      await navigator.clipboard.writeText(url);
      show(`Copied ${label} link.`, 'success');
    } catch {
      show('Copy failed. Select the URL manually.', 'warning');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth={760}
      title="Multi-Device User Funnel"
      subtitle="Scan any QR code from a phone/tablet on the same Wi-Fi, or open separate browser tabs on this PC."
    >
      <div className="funnel-toolbar">
        <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
          <label htmlFor="funnel-host">Network Host / LAN IP</label>
          <select
            id="funnel-host"
            value={selectedHost}
            onChange={(e) => setSelectedHost(e.target.value)}
          >
            {lanIps.map((ip) => (
              <option key={ip} value={ip}>
                {ip} (LAN Wi-Fi — for phones &amp; other devices)
              </option>
            ))}
            <option value="localhost">localhost (this PC only)</option>
          </select>
        </div>
        {loading && <small className="funnel-loading">Detecting LAN IP...</small>}
      </div>

      <div className="funnel-grid">
        {FUNNEL_ROLES.map((role) => {
          const entry = qrMap[role.key];
          const localTabUrl = `/login?role=${role.key}`;
          return (
            <div key={role.key} className="funnel-card">
              <div className="funnel-card-head">
                <strong>{role.label}</strong>
                <span className="role-pill">{role.portal}</span>
              </div>
              {entry?.dataUrl && (
                <img
                  src={entry.dataUrl}
                  alt={`${role.label} login QR`}
                  className="funnel-qr"
                />
              )}
              <small className="funnel-email">{role.email}</small>
              <div className="funnel-actions">
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => window.open(localTabUrl, '_blank', 'noopener,noreferrer')}
                >
                  <Icon name="arrow-right" size={14} />
                  <span>Open Tab</span>
                </button>
                {entry?.url && (
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    onClick={() => copyUrl(entry.url, role.label)}
                  >
                    <Icon name="copy" size={14} />
                    <span>Copy LAN URL</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="funnel-note">
        Demo password for all 4 role accounts: <code>AguaVita123!</code> &bull; Each browser tab
        keeps an independent session so you can test Owner, Staff, Rider, and Customer side by
        side.
      </p>
    </Modal>
  );
}
