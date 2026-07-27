import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Package, ClipboardList, Tags, LogOut, User, Share2, BarChart2, List, ArrowLeft } from 'lucide-react';
import '../styles/sidebar.css';

const Sidebar = ({ activeTab, setActiveTab, canGoBack, goBack }) => {
  const { user, logout } = useAuth();

  const menuItems = [
    { id: 'dashboard',    name: 'Dashboard / डॅशबोर्ड',                    icon: LayoutDashboard },
    { id: 'stocklist',   name: 'Stock List / साठा यादी',                    icon: List },
    { id: 'inventory',   name: 'Manage Inventory / साठा व्यवस्थापन',        icon: Package },
    { id: 'transactions',name: 'Transactions / व्यवहार नोंदवही',            icon: ClipboardList },
    { id: 'categories',  name: 'Categories / साठा वर्ग',                    icon: Tags },
    { id: 'reports',     name: 'Reports & Export / अहवाल',                  icon: BarChart2 },
    { id: 'share',       name: 'Share & Access / शेअर करा',                 icon: Share2 },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <Package size={28} />
        </div>
        <span className="sidebar-brand">StockManager Pro</span>
      </div>

      {/* Back Button */}
      {canGoBack && (
        <div style={{ padding: '0 0.75rem 0.5rem' }}>
          <button
            onClick={goBack}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              width: '100%', padding: '0.45rem 0.75rem',
              borderRadius: '8px', border: '1px solid var(--border)',
              background: 'var(--bg-secondary)', color: 'var(--text-secondary)',
              cursor: 'pointer', fontSize: '0.8rem', fontWeight: '500',
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-primary)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-secondary)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
          >
            <ArrowLeft size={15} />
            <span>Back / मागे</span>
          </button>
        </div>
      )}

      <nav style={{ flex: 1 }}>
        <ul className="sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={`sidebar-item btn-secondary ${isActive ? 'active' : ''}`}
                  style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left' }}
                >
                  <Icon size={20} />
                  <span>{item.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user">
            <div className="user-avatar">
              <User size={18} />
            </div>
            <div className="user-info">
              <span className="user-name">{user.username}</span>
              <span className="user-role">Business Manager / व्यवस्थापक</span>
            </div>
          </div>
        )}
        <button className="btn-logout" onClick={logout}>
          <LogOut size={16} />
          <span>Sign Out / बाहेर पडा</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
