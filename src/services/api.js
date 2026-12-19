import axios from 'axios';
import { requestDeletePassword } from '../utils/deleteAuth';
import { getStoredItem, setStoredItem, removeStoredItem } from '../utils/storage';

const SERVER_URL_KEY = 'bestbill_server_url';
const DEFAULT_PORT = '5000';

/**
 * Normalize user-entered IP/host into a clean http(s) origin.
 * Examples:
 *  - "192.168.1.200"           -> "http://192.168.1.200:5000"
 *  - "192.168.1.200:5000/#/"   -> "http://192.168.1.200:5000"
 *  - "http://192.168.1.200"    -> "http://192.168.1.200:5000"
 *  - "http://10.0.0.5:8080/api"-> "http://10.0.0.5:8080"
 */
export function normalizeServerUrl(rawInput) {
  let value = String(rawInput || '').trim();
  if (!value) return '';
  value = value.split('#')[0].trim();
  value = value.replace(/\/+$/, '').replace(/\/api$/i, '').replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(value)) {
    value = `http://${value}`;
  }
  try {
    const parsed = new URL(value);
    if (!parsed.hostname) return '';
    if (!parsed.port && parsed.protocol === 'http:') {
      parsed.port = DEFAULT_PORT;
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

export function extractDisplayIp(originOrInput) {
  const origin = normalizeServerUrl(originOrInput);
  if (!origin) return '';
  try {
    const parsed = new URL(origin);
    return parsed.port === DEFAULT_PORT ? parsed.hostname : `${parsed.hostname}:${parsed.port}`;
  } catch {
    return String(originOrInput || '');
  }
}

export function getServerOrigin() {
  const saved = getStoredItem(SERVER_URL_KEY);
  if (saved) {
    const normalized = normalizeServerUrl(saved);
    if (normalized) return normalized;
  }
  return '';
}

export function getApiBaseURL() {
  const origin = getServerOrigin();
  return origin ? `${origin}/api` : '';
}

export function setServerOrigin(rawInput) {
  const origin = normalizeServerUrl(rawInput);
  if (!origin) return '';
  setStoredItem(SERVER_URL_KEY, origin);
  api.defaults.baseURL = `${origin}/api`;
  window.dispatchEvent(new CustomEvent('bestbill-server-changed', { detail: { origin } }));
  return origin;
}

/**
 * Probe a candidate PC IP address directly before logging in or saving settings.
 */
export async function testServerConnection(rawInput, timeoutMs = 4500) {
  const origin = normalizeServerUrl(rawInput);
  if (!origin) {
    return { ok: false, origin: '', error: 'Please enter a valid IP address (e.g. 192.168.1.200).' };
  }
  try {
    const res = await axios.get(`${origin}/api/health`, {
      timeout: timeoutMs,
      params: { _t: Date.now() }
    });
    if (res.status === 200) {
      return { ok: true, origin, data: res.data };
    }
    return { ok: false, origin, error: `Server responded with status ${res.status}.` };
  } catch (err) {
    if (err.code === 'ECONNABORTED') {
      return {
        ok: false,
        origin,
        error: `Connection timed out at ${origin}. Verify PC is running BestBill POS, Firewall allows Port 5000, and both devices are on the same Wi-Fi.`
      };
    }
    return {
      ok: false,
      origin,
      error: `Cannot reach BestBill server at ${origin}. Check IP address, Wi-Fi network, and Windows Firewall (Port 5000).`
    };
  }
}

const api = axios.create({
  baseURL: getApiBaseURL(),
  timeout: 12000
});

api.interceptors.request.use((config) => {
  const currentBase = getApiBaseURL();
  if (currentBase && (!config.baseURL || !/^https?:\/\//i.test(config.baseURL))) {
    config.baseURL = currentBase;
  } else if (!config.baseURL && currentBase) {
    config.baseURL = currentBase;
  }
  const token = getStoredItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Retry idempotent GET requests once on transient LAN drop/timeout
    if (
      originalRequest &&
      String(originalRequest.method || 'get').toLowerCase() === 'get' &&
      !originalRequest._lanRetried &&
      !originalRequest.skipRetry &&
      (!error.response || error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK')
    ) {
      originalRequest._lanRetried = true;
      await new Promise((resolve) => setTimeout(resolve, 600));
      return api.request(originalRequest);
    }

    if (
      error.response?.status === 400 &&
      error.response?.data?.requiresDeletePassword &&
      originalRequest &&
      !originalRequest._deleteRetried
    ) {
      const verifiedPassword = await requestDeletePassword();
      if (!verifiedPassword) {
        const cancelErr = new Error('Delete cancelled');
        cancelErr.isDeleteCancelled = true;
        return Promise.reject(cancelErr);
      }
      originalRequest._deleteRetried = true;
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers['x-delete-password'] = verifiedPassword;
      return api.request(originalRequest);
    }

    const status = error.response?.status;
    const data = error.response?.data;
    const isAuthOrLicenseError =
      status === 401 ||
      (status === 403 &&
        (data?.message === 'SERVICE_BLOCKED' ||
          data?.message === 'PLAN_EXPIRED' ||
          data?.message === 'OFFLINE_SUSPENDED'));

    // Never wipe credentials on network errors or server-unreachable timeouts
    if (isAuthOrLicenseError && !originalRequest?.skipAuthLogout) {
      const type = data?.message || 'SESSION_EXPIRED';
      const reason = data?.reason || 'Session expired or access revoked. Contact Support: 9822401802';
      setStoredItem('revoked_type', type);
      setStoredItem('revoked_reason', reason);
      removeStoredItem('token');
      removeStoredItem('user');
      window.dispatchEvent(new CustomEvent('bestbill-auth-logout', { detail: { type, reason } }));
    }

    return Promise.reject(error);
  }
);

export default api;
