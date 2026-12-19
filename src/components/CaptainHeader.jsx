import { useState } from 'react';
import { RefreshCw, Settings, LogOut, Sun, Moon } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ServerConnectionStatus from './ServerConnectionStatus';

const CaptainHeader = ({ onOpenServerSettings }) => {
  const { user, logout } = useAuth();
  const { isLight, setTheme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    window.dispatchEvent(new Event('bestbill-manual-refresh'));
    toast.success('Refreshing tables & connection...', { id: 'captain-refresh', duration: 1500 });
    setTimeout(() => setRefreshing(false), 800);
  };

  return (
    <header
      className="captain-header"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--bg-card)',
        borderBottom: '1px solid var(--bg-border)',
        padding: 'calc(var(--sat) + 10px) 16px 10px',
        flexShrink: 0
      }}
    >
      <div className="captain-header-brand">
        <img src="./logo.png" alt="BestBill" style={{ width: '34px', height: '34px', borderRadius: '8px', flexShrink: 0 }} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.hotel_name || 'BestBill Captain'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.name || 'Captain'}
          </div>
        </div>
      </div>

      <div className="captain-header-controls">
        <ServerConnectionStatus compact={true} />
        <div className="captain-header-actions">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh Tables & Connection"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--bg-border)',
              backgroundColor: 'var(--bg-base)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: refreshing ? 'wait' : 'pointer',
              flexShrink: 0
            }}
          >
            <RefreshCw size={16} style={{ animation: refreshing ? 'spin 0.8s linear infinite' : 'none' }} />
          </button>
          <button
            type="button"
            onClick={onOpenServerSettings}
            title="Server IP Settings"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--bg-border)',
              backgroundColor: 'var(--bg-base)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <Settings size={16} />
          </button>
          <button
            type="button"
            onClick={() => setTheme(isLight ? 'dark' : 'light')}
            title="Toggle Theme"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--bg-border)',
              backgroundColor: 'var(--bg-base)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            {isLight ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--bg-border)',
              backgroundColor: 'var(--bg-base)',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default CaptainHeader;
