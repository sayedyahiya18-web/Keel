import { Icons } from './Icons';

const NAV_ITEMS = [
  { label: 'Home', icon: Icons.Home },
  { label: 'PM Copilot', icon: Icons.PM },
  { label: 'PRDs & Specs', icon: Icons.Docs },
  { label: 'Prioritization', icon: Icons.Star },
  { label: 'UX Analysis', icon: Icons.Eye },
  { label: 'Behaviour Analysis', icon: Icons.Activity },
  { label: 'Quality Control', icon: Icons.Shield },
  { label: 'Test Generation', icon: Icons.Zap },
  { label: 'Roadmap', icon: Icons.Map },
  { label: 'Deployment & DORA', icon: Icons.Cloud, active: true },
  { label: 'AI Insights', icon: Icons.Brain },
];

const BOTTOM_ITEMS = [
  { label: 'Integrations', icon: Icons.Plug },
  { label: 'Settings', icon: Icons.Settings },
  { label: 'Help & Docs', icon: Icons.HelpCircle },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon">K</div>
          <span className="logo-text">KEEL</span>
        </div>
        <button className="sidebar-collapse-btn">
          <Icons.ChevronLeft />
        </button>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ label, icon: Icon, active }) => (
          <div key={label} className={`nav-item${active ? ' active' : ''}`}>
            <span className="nav-icon"><Icon /></span>
            {label}
          </div>
        ))}
      </nav>

      {/* Workspace */}
      <div className="sidebar-workspace">
        <div className="workspace-avatar">S</div>
        <div className="workspace-info">
          <div className="workspace-name">School Management</div>
          <div className="workspace-sub">Product Workspace</div>
        </div>
        <Icons.ChevronDown />
      </div>

      {/* Bottom items */}
      <div className="sidebar-bottom">
        {BOTTOM_ITEMS.map(({ label, icon: Icon }) => (
          <div key={label} className="nav-item">
            <span className="nav-icon"><Icon /></span>
            {label}
          </div>
        ))}
      </div>
    </aside>
  );
}
