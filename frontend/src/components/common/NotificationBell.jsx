import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../api/notificationService';
import { useAuth } from '../../hooks/useAuth';
import { Icon } from './Icon';

const STORAGE_PREFIX = 'aguavita_read_notifications_';

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const storageKey = `${STORAGE_PREFIX}${user?.id || user?._id || 'anon'}`;

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const loadNotifications = useCallback(() => {
    notificationService
      .listNotifications()
      .then(setItems)
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const persistRead = (nextIds) => {
    setReadIds(nextIds);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextIds));
    } catch {}
  };

  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  const markAllRead = () => {
    persistRead(items.map((item) => item.id));
  };

  const handleItemClick = (item) => {
    if (!readIds.includes(item.id)) {
      persistRead([...readIds, item.id]);
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="notif-wrap" ref={wrapperRef}>
      <button
        type="button"
        className="notif-btn"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Icon name="bell" size={18} />
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown" role="menu">
          <div className="notif-head">
            <div>
              <strong>Notifications</strong>
              <small>{unreadCount} unread</small>
            </div>
            {items.length > 0 && unreadCount > 0 && (
              <button type="button" className="action-link" onClick={markAllRead}>
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {!items.length ? (
              <div className="notif-empty">
                <Icon name="bell" size={22} />
                <span>You&apos;re all caught up!</span>
              </div>
            ) : (
              items.map((item) => {
                const isUnread = !readIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`notif-item ${isUnread ? 'unread' : ''}`}
                    onClick={() => handleItemClick(item)}
                  >
                    <span className={`notif-icon notif-icon-${item.type || 'info'}`}>
                      <Icon name={item.icon || 'info'} size={15} />
                    </span>
                    <div className="notif-body">
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      {item.createdAt && (
                        <small>
                          {new Date(item.createdAt).toLocaleString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </small>
                      )}
                    </div>
                    {isUnread && <span className="notif-dot" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
