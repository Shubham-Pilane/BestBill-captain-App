import { useState, useEffect } from 'react';
import { X, Wifi, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractDisplayIp, normalizeServerUrl, testServerConnection } from '../services/api';
import { toast } from 'react-hot-toast';

const ServerSettingsModal = ({ isOpen, onClose }) => {
  const { serverOrigin, updateServerIp } = useAuth();
  const [ipInput, setIpInput] = useState('');
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setIpInput(extractDisplayIp(serverOrigin));
      setStatusMsg(null);
    }
  }, [isOpen, serverOrigin]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setStatusMsg(null);
    setTesting(true);
    const res = await testServerConnection(ipInput);
    setTesting(false);
    if (res.ok) {
      setStatusMsg({ ok: true, message: `Server online at ${res.origin}` });
    } else {
      setStatusMsg({ ok: false, message: res.error });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const normalized = normalizeServerUrl(ipInput);
    if (!normalized) {
      setStatusMsg({ ok: false, message: 'Please enter a valid IP address (e.g. 192.168.1.200).' });
      return;
    }
    setTesting(true);
    const res = await testServerConnection(normalized);
    setTesting(false);
    if (!res.ok) {
      setStatusMsg({ ok: false, message: res.error });
      return;
    }
    updateServerIp(normalized);
    toast.success(`Connected to ${normalized}`);
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.72)',
      backdropFilter: 'blur(4px)',
      zIndex: 10000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        backgroundColor: 'var(--bg-card)',
        borderRadius: '14px',
        border: '1px solid var(--bg-border)',
        padding: '20px 22px',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: '1px solid var(--bg-border)' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>Server IP Settings</h3>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Current: {serverOrigin || 'Not set'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              BestBill Desktop IP Address
            </label>
            <input
              type="text"
              inputMode="url"
              placeholder="e.g. 192.168.1.200"
              value={ipInput}
              onChange={(e) => { setIpInput(e.target.value); setStatusMsg(null); }}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--bg-border)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
                fontSize: '14px',
                fontWeight: 600,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Port 5000 is added automatically if omitted.
            </span>
          </div>

          {statusMsg && (
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '6px',
              padding: '8px 10px',
              borderRadius: '8px',
              fontSize: '12px',
              color: statusMsg.ok ? '#15803d' : '#dc2626',
              backgroundColor: statusMsg.ok ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)',
              border: `1px solid ${statusMsg.ok ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`
            }}>
              {statusMsg.ok ? <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: '2px' }} /> : <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />}
              <span>{statusMsg.message}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid var(--bg-border)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: testing ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              {testing ? <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Wifi size={13} />}
              Test
            </button>
            <button
              type="submit"
              disabled={testing}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#1d4ed8',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 700,
                cursor: testing ? 'wait' : 'pointer'
              }}
            >
              {testing ? 'Checking...' : 'Save & Connect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServerSettingsModal;
