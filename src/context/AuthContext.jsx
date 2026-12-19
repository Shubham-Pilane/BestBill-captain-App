import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import axios from 'axios';
import api, { setServerOrigin, normalizeServerUrl, getServerOrigin } from '../services/api';
import { getStoredItem, setStoredItem, removeStoredItem } from '../utils/storage';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [serverOrigin, setServerOriginState] = useState(() => getServerOrigin());
  const [loading, setLoading] = useState(true);

  const syncProfile = useCallback(async (baseUser) => {
    const origin = getServerOrigin();
    if (!origin || !getStoredItem('token')) return;
    try {
      const res = await api.get('/profile', { skipRetry: true, timeout: 6000 });
      if (res.data?.user) {
        const prof = res.data.user;
        const syncedAppLang = prof.app_language === 'mr' ? 'mr' : 'en';
        const syncedMenuLang = prof.menu_language || syncedAppLang;
        setStoredItem('app_language', syncedAppLang);
        setStoredItem('menu_language', syncedMenuLang);
        const freshUser = {
          ...baseUser,
          name: prof.name || baseUser.name,
          email: prof.email || baseUser.email,
          can_settle_bill: prof.role === 'owner' ? true : Boolean(prof.can_settle_bill),
          cancelOrdersEnabled: prof.cancelOrdersEnabled ?? baseUser.cancelOrdersEnabled,
          whatsAppBillingEnabled: prof.whatsAppBillingEnabled ?? baseUser.whatsAppBillingEnabled,
          app_language: prof.app_language || baseUser.app_language || 'en',
          menu_language: prof.menu_language || syncedMenuLang,
          has_custom_menu_language: prof.has_custom_menu_language ?? baseUser.has_custom_menu_language ?? false,
          print_lang_kot: prof.print_lang_kot || baseUser.print_lang_kot || 'en',
          print_lang_bill: prof.print_lang_bill || baseUser.print_lang_bill || 'en',
          hotel_name: prof.hotel_name || baseUser.hotel_name,
          hotel_location: prof.hotel_location || baseUser.hotel_location,
          hotel_phone: prof.hotel_phone || baseUser.hotel_phone,
          upi_id: prof.upi_id || baseUser.upi_id,
          gst_percentage: prof.gst_percentage ?? baseUser.gst_percentage,
          cgst_percentage: prof.cgst_percentage ?? baseUser.cgst_percentage ?? 0,
          sgst_percentage: prof.sgst_percentage ?? baseUser.sgst_percentage ?? 0,
          fssai_number: prof.fssai_number || baseUser.fssai_number,
          tableCardSize: prof.tableCardSize || prof.table_card_size || baseUser.tableCardSize || baseUser.table_card_size || getStoredItem('cfg_table_card_size') || 'big'
        };
        setStoredItem('user', JSON.stringify(freshUser));
        setUser(freshUser);
      }
    } catch {
      // Keep cached session active if PC server is temporarily unreachable
    }
  }, []);

  useEffect(() => {
    const savedUser = getStoredItem('user');
    const savedToken = getStoredItem('token');
    const savedOrigin = getServerOrigin();
    setServerOriginState(savedOrigin);

    if (savedUser && savedToken && savedOrigin) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        syncProfile(parsed);
      } catch {
        removeStoredItem('user');
        removeStoredItem('token');
      }
    }
    setLoading(false);

    const handleForcedLogout = () => {
      setUser(null);
    };
    const handleServerChange = (e) => {
      if (e?.detail?.origin) {
        setServerOriginState(e.detail.origin);
      }
    };

    window.addEventListener('bestbill-auth-logout', handleForcedLogout);
    window.addEventListener('bestbill-server-changed', handleServerChange);
    return () => {
      window.removeEventListener('bestbill-auth-logout', handleForcedLogout);
      window.removeEventListener('bestbill-server-changed', handleServerChange);
    };
  }, [syncProfile]);

  const login = async (username, password, ipAddress) => {
    const origin = normalizeServerUrl(ipAddress);
    if (!origin) {
      throw new Error('Please enter a valid server IP address (e.g. 192.168.1.200).');
    }

    const res = await axios.post(
      `${origin}/api/auth/login`,
      {
        username: username.trim(),
        email: username.trim(),
        password
      },
      { timeout: 12000 }
    );

    const savedOrigin = setServerOrigin(origin);
    setServerOriginState(savedOrigin);
    setStoredItem('bestbill_last_username', username.trim());
    setStoredItem('token', res.data.token);
    setStoredItem('user', JSON.stringify(res.data.user));
    const appLang = res.data.user?.app_language === 'mr' ? 'mr' : 'en';
    const menuLang = res.data.user?.menu_language || appLang;
    setStoredItem('app_language', appLang);
    setStoredItem('menu_language', menuLang);
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    removeStoredItem('token');
    removeStoredItem('user');
    setUser(null);
  };

  const updateUser = (newData) => {
    const updated = { ...user, ...newData };
    setStoredItem('user', JSON.stringify(updated));
    setUser(updated);
  };

  const updateServerIp = (ipAddress) => {
    const origin = setServerOrigin(ipAddress);
    if (origin) {
      setServerOriginState(origin);
    }
    return origin;
  };

  return (
    <AuthContext.Provider value={{ user, serverOrigin, login, logout, updateUser, updateServerIp, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
