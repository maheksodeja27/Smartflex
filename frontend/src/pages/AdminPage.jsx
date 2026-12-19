import { useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import AdminDashboard from './AdminDashboard';
import AdminUserManagement from './Adminusermanagement';
import SystemMonitoring from './SystemMonitoring';
import AdminDevice from './admindevice';

function AdminPage() {
  const [activePage, setActivePage] = useState('Dashboard Overview');
  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-800 md:flex">
      <AdminSidebar activePage={activePage} setActivePage={setActivePage} />
      <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">
        <div className="mx-auto max-w-7xl">
          {activePage === 'Dashboard Overview' && <AdminDashboard />}
          {activePage === 'User Management' && <AdminUserManagement />}
          {activePage === 'System Monitoring' && <SystemMonitoring />}
          {activePage === 'Device Management' && <AdminDevice />}
        </div>
      </main>
    </div>
  );
}
export default AdminPage;
