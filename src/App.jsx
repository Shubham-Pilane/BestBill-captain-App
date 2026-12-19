import { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { App as CapacitorApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import CaptainLogin from './pages/CaptainLogin';
import CaptainDashboard from './captain/CaptainDashboard';
import CaptainHeader from './components/CaptainHeader';
import ServerSettingsModal from './components/ServerSettingsModal';
import DeletePasswordModal from './components/DeletePasswordModal';
import './index.css';

const CaptainShell = () => {
  const { user, loading } = useAuth();
  const [serverModalOpen, setServerModalOpen] = useState(false);

  useEffect(() => {
    let appListener = null;
    let netListener = null;

    const registerNativeListeners = async () => {
      try {
        netListener = await Network.addListener('networkStatusChange', (status) => {
          if (status.connected) {
            window.dispatchEvent(new Event('online'));
          } else {
            window.dispatchEvent(new Event('offline'));
          }
        });
      } catch {}

      try {
        appListener = await CapacitorApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            window.dispatchEvent(new Event('online'));
          }
        });
      } catch {}
    };

    registerNativeListeners();

    return () => {
      try { appListener?.remove(); } catch {}
      try { netListener?.remove(); } catch {}
    };
  }, []);

  if (loading) {
    return (
      <div style={{ height: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-base)' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', border: '3px solid var(--bg-border)', borderTopColor: '#1d4ed8', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!user) {
    return <CaptainLogin />;
  }

  return (
    <div style={{
      height: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      backgroundColor: 'var(--bg-base)',
      paddingBottom: 'var(--sab)'
    }}>
      <CaptainHeader onOpenServerSettings={() => setServerModalOpen(true)} />
      <main style={{ flex: 1, padding: '16px 16px 24px', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <CaptainDashboard />
      </main>
      <ServerSettingsModal isOpen={serverModalOpen} onClose={() => setServerModalOpen(false)} />
      <DeletePasswordModal />
    </div>
  );
};

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <CaptainShell />
          <Toaster
            position="top-right"
            containerStyle={{
              top: 'calc(var(--sat) + 12px)'
            }}
            toastOptions={{
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--bg-border)',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.16)',
                fontWeight: 600,
                fontSize: '13px'
              }
            }}
          />
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
