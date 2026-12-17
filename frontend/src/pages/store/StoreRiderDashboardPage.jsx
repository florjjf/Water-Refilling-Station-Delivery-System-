import { storeService } from '../../api/storeService';
import { RiderDashboardPage } from '../rider/RiderDashboardPage';

export function StoreRiderDashboardPage() {
  const store = storeService.getActiveStore();
  return (
    <div>
      {store && (
        <div className="card" style={{ padding: '0.75rem 1rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <strong>Signed in to Store:</strong> {store.name} ({store.barangay})
          </div>
          <small style={{ color: 'var(--text-muted)' }}>Store Rider Portal</small>
        </div>
      )}
      <RiderDashboardPage />
    </div>
  );
}
