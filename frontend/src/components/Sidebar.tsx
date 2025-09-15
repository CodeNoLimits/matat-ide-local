import React from 'react';

interface SidebarProps {
  activeView: string;
  onViewChange: (view: 'dashboard' | 'projects' | 'analysis' | 'actions' | 'claude' | 'monitor' | 'settings') => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, onViewChange }) => {
  const menuItems = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'projects', icon: '📁', label: 'Projects' },
    { id: 'analysis', icon: '🔍', label: 'Analysis' },
    { id: 'actions', icon: '✅', label: 'Actions' },
    { id: 'claude', icon: '👤', label: 'Claude' },
    { id: 'monitor', icon: '📊', label: 'Monitor' },
    { id: 'settings', icon: '⚙️', label: 'Settings' }
  ];

  const quickActions = [
    { icon: '▶️', label: 'Build' },
    { icon: '🧪', label: 'Test' },
    { icon: '📥', label: 'Install' }
  ];

  return (
    <div className="matat-sidebar">
      {/* Navigation Menu */}
      <nav className="sidebar-nav">
        {menuItems.map(item => (
          <button
            key={item.id}
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onViewChange(item.id as any)}
            title={item.label}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Quick Actions */}
      <div className="quick-actions">
        <div className="quick-actions-title">QUICK ACTIONS</div>
        {quickActions.map((action, index) => (
          <button key={index} className="quick-action-btn">
            <span className="action-icon">{action.icon}</span>
            <span className="action-label">{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;