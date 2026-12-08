import { useAuth } from '../../hooks/useAuth';

export function CitizenProfilePage() {
  const { user } = useAuth();

  return (
    <div className="citizen-profile-page">
      <div className="page-head">
        <div>
          <h1>My profile</h1>
          <p className="sub">Your AguaVita account details.</p>
        </div>
      </div>
      <section className="card">
        <div className="profile-details">
          <p><strong>Name</strong><br />{user?.name || user?.full_name || user?.username || 'Not provided'}</p>
          <p><strong>Email</strong><br />{user?.email || 'Not provided'}</p>
          <p><strong>Account type</strong><br />{user?.role || 'Customer'}</p>
        </div>
        <p className="sub">To update account details, please contact station staff.</p>
      </section>
    </div>
  );
}
