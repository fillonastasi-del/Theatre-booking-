import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// Auto-detect the dev machine's IP from Expo so the app works on a real
// phone (over a dev build) without editing anything. Falls back to a known IP.
function resolveBaseUrl() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    Constants.manifest?.debuggerHost;
  const host = hostUri ? hostUri.split(':')[0] : '192.168.2.18';
  return `http://${host}:3000`;
}

export const BASE_URL = resolveBaseUrl();

const api = axios.create({ baseURL: BASE_URL, timeout: 10000 });

// ── Token storage keys ───────────────────────────────────────
const ACCESS_KEY  = 'token';          // kept as 'token' for backward compatibility
const REFRESH_KEY = 'refreshToken';

export const tokenStore = {
  get:    () => SecureStore.getItemAsync(ACCESS_KEY),
  getRefresh: () => SecureStore.getItemAsync(REFRESH_KEY),
  async set(accessToken, refreshToken) {
    if (accessToken)  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
    if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
  },
  async clear() {
    await SecureStore.deleteItemAsync(ACCESS_KEY);
    await SecureStore.deleteItemAsync(REFRESH_KEY);
  },
};

// Attach the current access token to every request automatically.
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(ACCESS_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Silent refresh on 401 ────────────────────────────────────
//  When a request fails with 401 (expired access token), try once to mint a
//  fresh pair using the stored refresh token, then replay the original request.
//  Concurrent 401s share a single in-flight refresh so we never refresh twice.
let refreshing = null;
let onAuthLost = null;                 // AuthContext registers a "force logout" hook
export const setOnAuthLost = (fn) => { onAuthLost = fn; };

async function doRefresh() {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!refreshToken) throw new Error('No refresh token');
  // Bare axios (not `api`) so we don't loop through this interceptor.
  const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
  await tokenStore.set(data.accessToken || data.token, data.refreshToken);
  return data.accessToken || data.token;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry) {
      original._retry = true;
      try {
        refreshing = refreshing || doRefresh();
        const newToken = await refreshing;
        refreshing = null;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);          // replay the original request
      } catch (e) {
        refreshing = null;
        await tokenStore.clear();
        if (onAuthLost) onAuthLost();  // bounce the user back to Login
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ─────────────────────────────────────────────────────
export const register = (name, email, password) =>
  api.post('/auth/register', { name, email, password });

export const login = (email, password) =>
  api.post('/auth/login', { email, password });

export const logoutApi = (refreshToken) =>
  api.post('/auth/logout', { refreshToken });

// ── Theatres ─────────────────────────────────────────────────
export const getTheatres = (params = {}) =>
  api.get('/theatres', { params });

// ── Shows ────────────────────────────────────────────────────
export const getShows = (params = {}) =>
  api.get('/shows', { params });

export const getShow = (id) =>
  api.get(`/shows/${id}`);

// ── Showtimes ────────────────────────────────────────────────
export const getShowtimes = (showId) =>
  api.get('/showtimes', { params: { showId } });

// ── Seats ────────────────────────────────────────────────────
export const getSeats = (showtimeId) =>
  api.get('/seats', { params: { showtimeId } });

// ── Reservations ─────────────────────────────────────────────
export const createReservation = (showtime_id, seat_ids) =>
  api.post('/reservations', { showtime_id, seat_ids });

export const updateReservation = (id, seat_ids) =>
  api.put(`/reservations/${id}`, { seat_ids });

export const getUserReservations = () =>
  api.get('/reservations/user/reservations');

export const cancelReservation = (id) =>
  api.delete(`/reservations/${id}`);

export default api;
