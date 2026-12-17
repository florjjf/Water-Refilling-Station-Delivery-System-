import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { payrollService } from '../../api/payrollService';
import { formatPeso } from '../../config/constants';
import { StatusTag } from '../../components/common/UI';

export function RiderProfilePage() {
  const { user } = useAuth();
  const [payroll, setPayroll] = useState(null);

  useEffect(() => {
    payrollService.getMyPayroll('weekly').then(setPayroll).catch(() => null);
  }, []);

  return (
    <div className="rider-profile-page">
      <div className="page-head">
        <div>
          <h1>Rider Profile</h1>
          <p className="sub">Your rider account, shift cash float, and weekly earnings.</p>
        </div>
      </div>

      <section className="card" style={{ padding: '1.25rem', maxWidth: 640 }}>
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          <div><strong>Full Name:</strong> {user?.full_name || 'Delivery Rider'}</div>
          <div><strong>Email:</strong> {user?.email || '—'}</div>
          <div><strong>Role:</strong> <StatusTag status="Assigned" label="Delivery Rider" /></div>
          <div><strong>Starting Money (Today):</strong> {formatPeso(payroll?.shift?.starting_money ?? 0)}</div>
          <div><strong>Weekly Gallons Delivered:</strong> {payroll?.total_gallons ?? 0}</div>
          <div><strong>Weekly Earnings:</strong> {formatPeso(payroll?.total_earnings ?? 0)}</div>
        </div>
      </section>
    </div>
  );
}
