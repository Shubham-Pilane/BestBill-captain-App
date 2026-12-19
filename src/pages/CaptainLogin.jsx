import { useState, useEffect } from 'react';
import { Eye, EyeOff, Wifi, CheckCircle2, AlertCircle, RefreshCw, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { testServerConnection, extractDisplayIp, normalizeServerUrl } from '../services/api';
import { getStoredItem } from '../utils/storage';

const CaptainLogin = () => {
  const { login } = useAuth();
  const { isLight, setTheme } = useTheme();

  const [username, setUsername] = useState(() => getStoredItem('bestbill_last_username') || '');
  const [password, setPassword] = useState('');
  const [serverIp, setServerIp] = useState(() => extractDisplayIp(getStoredItem('bestbill_server_url') || ''));
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [testingIp, setTestingIp] = useState(false);
  const [ipCheckState, setIpCheckState] = useState(null); // { ok: boolean, message: string }
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const revokedReason = getStoredItem('revoked_reason');
    if (revokedReason) {
      setErrorMsg(revokedReason);
      localStorage.removeItem('revoked_reason');
      localStorage.removeItem('revoked_type');
    }
  }, []);

  const handleTestConnection = async () => {
    setErrorMsg('');
    setIpCheckState(null);
    if (!serverIp.trim()) {
      setIpCheckState({ ok: false, message: 'Enter the host PC IP address first (e.g. 192.168.1.200).' });
      return;
    }
    setTestingIp(true);
    const result = await testServerConnection(serverIp);
    setTestingIp(false);
    if (result.ok) {
      setIpCheckState({ ok: true, message: `Server online at ${result.origin}` });
    } else {
      setIpCheckState({ ok: false, message: result.error });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim()) return setErrorMsg('Please enter your username.');
    if (!password) return setErrorMsg('Please enter your password.');
    if (!normalizeServerUrl(serverIp)) {
      return setErrorMsg('Please enter a valid host PC IP address (e.g. 192.168.1.200).');
    }

    setSubmitting(true);
    try {
      await login(username, password, serverIp);
    } catch (err) {
      if (!err.response) {
        const normalized = normalizeServerUrl(serverIp);
        setErrorMsg(
          `Cannot reach BestBill Desktop server at ${normalized}. Check that the PC app is running, both devices share the same Wi-Fi, and Windows Firewall allows Port 5000.`
        );
      } else {
        setErrorMsg(err.response?.data?.reason || err.response?.data?.message || err.message || 'Login failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const previewOrigin = normalizeServerUrl(serverIp);

  return (
    <div style={{
      minHeight: '100dvh',
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 'max(env(safe-area-inset-top), 24px) 20px max(env(safe-area-inset-bottom), 24px)',
      backgroundColor: 'var(--bg-base)',
      boxSizing: 'border-box',
      position: 'relative'
    }}>
      <button
        type="button"
        onClick={() => setTheme(isLight ? 'dark' : 'light')}
        title="Toggle Theme"
        style={{
          position: 'absolute',
          top: 'max(env(safe-area-inset-top), 18px)',
          right: '18px',
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          border: '1px solid var(--bg-border)',
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer'
        }}
      >
        {isLight ? <Moon size={16} /> : <Sun size={16} />}
      </button>

      <div style={{
        width: '100%',
        maxWidth: '400px',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--bg-border)',
        borderRadius: '16px',
        padding: '28px 24px',
        boxShadow: '0 14px 32px rgba(0, 0, 0, 0.14)',
        boxSizing: 'border-box'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <img
            src="./logo.png"
            alt="BestBill Captain"
            style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover' }}
          />
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              BestBill Captain
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
              Connect to BestBill Desktop on local Wi-Fi
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Field 1: Username */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Username
            </label>
            <input
              type="text"
              autoComplete="username"
              placeholder="Enter username or email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: '8px',
                border: '1px solid var(--bg-border)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
                fontSize: '14px',
                fontWeight: 500,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Field 2: Password */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 42px 11px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--bg-border)',
                  backgroundColor: 'var(--bg-base)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  fontWeight: 500,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Field 3: IP Address */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Server IP Address
              </label>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingIp}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#2563eb',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: testingIp ? 'wait' : 'pointer',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                {testingIp ? <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> : <Wifi size={12} />}
                {testingIp ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
            <input
              type="text"
              inputMode="url"
              placeholder="e.g. 192.168.1.200"
              value={serverIp}
              onChange={(e) => {
                setServerIp(e.target.value);
                setIpCheckState(null);
              }}
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: '8px',
                border: '1px solid var(--bg-border)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
                fontSize: '14px',
                fontWeight: 500,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            {previewOrigin && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Connects to {previewOrigin} (port 5000 by default)
              </span>
            )}
            {ipCheckState && (
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                fontSize: '12px',
                color: ipCheckState.ok ? '#15803d' : '#dc2626',
                backgroundColor: ipCheckState.ok ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                border: `1px solid ${ipCheckState.ok ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
                padding: '8px 10px',
                borderRadius: '8px',
                lineHeight: 1.4
              }}>
                {ipCheckState.ok ? <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: '2px' }} /> : <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />}
                <span>{ipCheckState.message}</span>
              </div>
            )}
          </div>

          {errorMsg && (
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '8px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#dc2626',
              fontSize: '12px',
              fontWeight: 500,
              lineHeight: 1.45
            }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#1d4ed8',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 700,
              cursor: submitting ? 'wait' : 'pointer',
              opacity: submitting ? 0.75 : 1,
              marginTop: '4px'
            }}
          >
            {submitting ? 'Connecting...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CaptainLogin;
