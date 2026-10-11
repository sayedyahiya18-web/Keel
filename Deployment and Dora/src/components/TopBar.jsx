import { useState, useRef, useEffect } from 'react';
import { Icons } from './Icons';
import { useData } from '../DataContext';

export default function TopBar({ onUpload }) {
  const {
    data,
    searchQuery,
    setSearchQuery,
    notifications,
    addNotification,
    dismissNotification,
    markAllNotificationsRead,
    markNotificationRead,
    clearAllNotifications
  } = useData();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Notification panel state
  const [notifFilter, setNotifFilter] = useState('All'); // 'All' | 'Alerts' | 'Unread'
  const [selectedNotif, setSelectedNotif] = useState(null);

  const notifRef = useRef(null);
  const userRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchDropdownRef = useRef(null);

  const unreadCount = notifications.filter(n => n.unread).length;

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifMenu(false);
      if (userRef.current && !userRef.current.contains(e.target)) setShowUserMenu(false);
      if (searchDropdownRef.current && !searchDropdownRef.current.contains(e.target) && searchInputRef.current && !searchInputRef.current.contains(e.target)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setShowSearchResults(true);
      }
      if (e.key === 'Escape') {
        setShowSearchResults(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Calculate live matching entries
  const q = searchQuery.toLowerCase().trim();
  const matchingDeployments = data?.deployments || [];
  const matchingEnvironments = data?.environments || [];
  const matchingServices = data?.services || [];
  const totalMatchesCount = (q ? matchingDeployments.length + matchingEnvironments.length + matchingServices.length : 0);

  // Filtered notifications list
  const filteredNotifications = notifications.filter(n => {
    if (notifFilter === 'Unread') return n.unread;
    if (notifFilter === 'Alerts') return n.type === 'alert' || n.type === 'warning';
    return true;
  });

  const handleDispatchTestNotification = () => {
    const testTypes = [
      { type: 'alert', title: 'Pipeline Execution Failed', desc: 'Build #1250 failed on step Security Scan in Preview environment.' },
      { type: 'warning', title: 'High CPU Usage Alert', desc: 'Staging cluster pod cpu load exceeded 88% threshold.' },
      { type: 'success', title: 'Deployment #1251 Successful', desc: 'Successfully deployed to Production cluster.' },
      { type: 'info', title: 'DORA Benchmark Update', desc: 'Mean Time to Recovery improved by 15% today.' },
    ];
    const item = testTypes[Math.floor(Math.random() * testTypes.length)];
    addNotification(item);
  };

  return (
    <header className="top-bar">
      <div className="topbar-bg" />

      {/* Search */}
      <div className="search-bar" style={{ position: 'relative' }}>
        <Icons.Search />
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search deployments, commits, branches, users..."
          value={searchQuery}
          onChange={e => {
            setSearchQuery(e.target.value);
            setShowSearchResults(true);
          }}
          onFocus={() => setShowSearchResults(true)}
        />
        {searchQuery && (
          <button
            onClick={() => { setSearchQuery(''); setShowSearchResults(false); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 14, padding: '0 4px' }}
          >
            ✕
          </button>
        )}
        {!searchQuery && (
          <div className="search-kbd">
            <span className="kbd-tag">⌘</span>
            <span className="kbd-tag">K</span>
          </div>
        )}

        {/* Instant Search Results Popover */}
        {showSearchResults && searchQuery.trim() && (
          <div
            ref={searchDropdownRef}
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              width: 440,
              background: 'var(--bg-card)',
              border: '1px solid var(--accent-indigo)',
              borderRadius: 10,
              zIndex: 400,
              boxShadow: '0 16px 40px rgba(0,0,0,0.7)',
              overflow: 'hidden',
              padding: '10px 0'
            }}
          >
            <div style={{ padding: '4px 14px 8px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'white' }}>
                🔍 Live Results for "{searchQuery}" <span style={{ color: 'var(--accent-indigo)', marginLeft: 4 }}>({totalMatchesCount} matches)</span>
              </span>
              <button
                onClick={() => { setSearchQuery(''); setShowSearchResults(false); }}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer' }}
              >
                Clear
              </button>
            </div>

            <div style={{ maxHeight: 320, overflowY: 'auto', padding: '6px 0' }}>
              {matchingDeployments.length > 0 && (
                <div style={{ padding: '4px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#818cf8', marginBottom: 4, textTransform: 'uppercase' }}>🚀 Deployments ({matchingDeployments.length})</div>
                  {matchingDeployments.slice(0, 5).map(d => (
                    <div
                      key={d.id}
                      style={{
                        padding: '6px 10px', borderRadius: 6, fontSize: 11, cursor: 'pointer',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        background: 'rgba(15,23,42,0.6)', marginBottom: 4, border: '1px solid var(--border)'
                      }}
                      onClick={() => {
                        alert(`Deployment #${d.id}\nCommit: ${d.commit}\nBranch: ${d.branch}\nEnvironment: ${d.environment}\nTriggered by: @${d.triggeredBy}\nStatus: ${d.status}`);
                        setShowSearchResults(false);
                      }}
                    >
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{ fontFamily: 'monospace', color: '#818cf8', fontWeight: 600 }}>#{d.id} {d.commit}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{d.branch}</span>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>({d.environment})</span>
                      </div>
                      <span style={{
                        fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 4,
                        background: d.status === 'Success' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                        color: d.status === 'Success' ? 'var(--green)' : '#f87171'
                      }}>
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {matchingEnvironments.length > 0 && (
                <div style={{ padding: '4px 12px', marginTop: 6 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#38bdf8', marginBottom: 4, textTransform: 'uppercase' }}>🌐 Environments ({matchingEnvironments.length})</div>
                  {matchingEnvironments.map(e => (
                    <div
                      key={e.name}
                      style={{
                        padding: '6px 10px', borderRadius: 6, fontSize: 11,
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        background: 'rgba(15,23,42,0.6)', marginBottom: 4, border: '1px solid var(--border)'
                      }}
                    >
                      <span style={{ color: 'white', fontWeight: 500 }}>{e.name}</span>
                      <span style={{ fontSize: 10, color: e.status === 'Healthy' ? 'var(--green)' : '#fbbf24', fontWeight: 600 }}>
                        ● {e.status} ({e.uptime})
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {matchingServices.length > 0 && (
                <div style={{ padding: '4px 12px', marginTop: 6 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#a78bfa', marginBottom: 4, textTransform: 'uppercase' }}>⚙️ Services ({matchingServices.length})</div>
                  {matchingServices.map(s => (
                    <div
                      key={s.name}
                      style={{
                        padding: '6px 10px', borderRadius: 6, fontSize: 11,
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        background: 'rgba(15,23,42,0.6)', marginBottom: 4, border: '1px solid var(--border)'
                      }}
                    >
                      <span style={{ color: 'white', fontWeight: 500 }}>{s.name}</span>
                      <span style={{ fontSize: 10, color: 'var(--green)', fontWeight: 600 }}>{s.uptime} uptime</span>
                    </div>
                  ))}
                </div>
              )}

              {totalMatchesCount === 0 && (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                  No exact records matched "{searchQuery}". Try searching by commit, branch, or environment.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right controls */}
      <div className="topbar-right">
        <button className="upload-header-btn" onClick={onUpload}>
          <Icons.Upload />
          Upload Data
        </button>

        {/* Notifications Bell */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="icon-btn"
            onClick={() => setShowNotifMenu(v => !v)}
            style={{ position: 'relative', cursor: 'pointer' }}
            title="Notifications"
          >
            <Icons.Bell />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -3, right: -3, background: '#ef4444',
                color: 'white', fontSize: 9, fontWeight: 700, borderRadius: '50%',
                width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 8px rgba(239,68,68,0.6)'
              }}>
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 8px)', right: 0,
              width: 360, background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 10, zIndex: 300, boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
              overflow: 'hidden'
            }}>
              {/* Header */}
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: 'white' }}>🔔 Notifications</span>
                  {unreadCount > 0 && (
                    <span style={{ fontSize: 10, background: 'rgba(239,68,68,0.2)', color: '#f87171', padding: '1px 6px', borderRadius: 10, fontWeight: 600 }}>
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <span style={{ fontSize: 10, color: 'var(--accent-indigo)', cursor: 'pointer', fontWeight: 600 }} onClick={markAllNotificationsRead}>Mark all read</span>
                  <span style={{ fontSize: 10, color: '#f87171', cursor: 'pointer', fontWeight: 600 }} onClick={clearAllNotifications}>Clear all</span>
                </div>
              </div>

              {/* Filter Tabs */}
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'rgba(15,23,42,0.4)', padding: '4px 8px', gap: 4 }}>
                {['All', 'Alerts', 'Unread'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setNotifFilter(tab)}
                    style={{
                      padding: '4px 10px', borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: 'pointer',
                      background: notifFilter === tab ? 'rgba(99,102,241,0.2)' : 'transparent',
                      color: notifFilter === tab ? 'white' : 'var(--text-muted)',
                      border: notifFilter === tab ? '1px solid var(--accent-indigo)' : '1px solid transparent',
                    }}
                  >
                    {tab} {tab === 'Unread' && unreadCount > 0 ? `(${unreadCount})` : ''}
                  </button>
                ))}
              </div>

              {/* Notifications List */}
              <div style={{ maxHeight: 290, overflowY: 'auto' }}>
                {filteredNotifications.length === 0 ? (
                  <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                    No notifications in this view
                  </div>
                ) : (
                  filteredNotifications.map(n => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setSelectedNotif(n);
                      }}
                      style={{
                        padding: '10px 14px', borderBottom: '1px solid rgba(30,45,69,0.5)',
                        background: n.unread ? 'rgba(99,102,241,0.08)' : 'transparent',
                        display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                      onMouseLeave={e => e.currentTarget.style.background = n.unread ? 'rgba(99,102,241,0.08)' : 'transparent'}
                    >
                      <span style={{ fontSize: 16 }}>
                        {n.type === 'alert' ? '🚨' : n.type === 'warning' ? '⚠️' : n.type === 'success' ? '✅' : 'ℹ️'}
                      </span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: n.unread ? 'white' : 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{n.title}</span>
                          {n.unread && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#818cf8', display: 'inline-block' }} />}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>{n.desc}</div>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 4 }}>{n.time}</div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          dismissNotification(n.id);
                        }}
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12, padding: '0 4px' }}
                        title="Dismiss"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Action Bar */}
              <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border)', background: 'rgba(15,23,42,0.6)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleDispatchTestNotification}
                  style={{
                    background: 'rgba(99,102,241,0.15)', border: '1px solid var(--accent-indigo)',
                    color: '#818cf8', padding: '4px 10px', borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: 'pointer'
                  }}
                >
                  ⚡ + Dispatch Test Alert
                </button>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{notifications.length} total events</span>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div style={{ position: 'relative' }} ref={userRef}>
          <div
            className="user-avatar"
            onClick={() => setShowUserMenu(v => !v)}
            style={{ cursor: 'pointer' }}
          >
            S
          </div>

          {showUserMenu && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 8px)', right: 0,
              width: 200, background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 8, zIndex: 300, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
              overflow: 'hidden', padding: '6px 0'
            }}>
              <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, color: 'white', fontSize: 12 }}>Sharad Tech Lead</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>sharad@devops.co</div>
              </div>
              <div
                style={{ padding: '8px 12px', fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}
                onClick={() => alert('DevOps Workspace Preferences')}
              >
                ⚙️ Workspace Settings
              </div>
              <div
                style={{ padding: '8px 12px', fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}
                onClick={() => alert('Manage Git and CI/CD Integrations from the header banner.')}
              >
                🔗 Manage Integrations
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Notification Detail & Action Modal */}
      {selectedNotif && (
        <div className="upload-modal-overlay" onClick={() => setSelectedNotif(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>
                  {selectedNotif.type === 'alert' ? '🚨' : selectedNotif.type === 'warning' ? '⚠️' : selectedNotif.type === 'success' ? '✅' : 'ℹ️'}
                </span>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>{selectedNotif.title}</h3>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Event Timestamp: {selectedNotif.time}</span>
                </div>
              </div>
              <button onClick={() => setSelectedNotif(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            <div style={{ background: 'rgba(15,23,42,0.6)', padding: 12, borderRadius: 8, border: '1px solid var(--border)', marginBottom: 14 }}>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>EVENT DETAILS</span>
              <p style={{ fontSize: 12, color: 'white', lineHeight: 1.5 }}>{selectedNotif.desc}</p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <button
                className="btn-cancel"
                onClick={() => {
                  dismissNotification(selectedNotif.id);
                  setSelectedNotif(null);
                }}
                style={{ color: '#f87171', border: '1px solid rgba(239,68,68,0.3)' }}
              >
                🗑️ Dismiss Event
              </button>
              <button className="btn-upload" onClick={() => setSelectedNotif(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
