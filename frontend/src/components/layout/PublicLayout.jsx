import { Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="app public-layout">
      <Outlet />
    </div>
  );
}
