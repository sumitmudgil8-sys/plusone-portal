import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Admin token interceptor
export function setAdminToken(token: string | null) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    if (typeof window !== 'undefined') localStorage.setItem('adminToken', token);
  } else {
    delete api.defaults.headers.common['Authorization'];
    if (typeof window !== 'undefined') localStorage.removeItem('adminToken');
  }
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('adminToken');
}

// Session token interceptor
export function setSessionToken(token: string | null) {
  if (token) {
    api.defaults.headers.common['X-Session-Token'] = token;
    if (typeof window !== 'undefined') sessionStorage.setItem('sessionToken', token);
  } else {
    delete api.defaults.headers.common['X-Session-Token'];
    if (typeof window !== 'undefined') sessionStorage.removeItem('sessionToken');
  }
}

export function getSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('sessionToken');
}

// Browser fingerprint
export function getFingerprint(): string {
  if (typeof window === 'undefined') return '';
  const nav = navigator;
  const raw = [
    nav.userAgent,
    nav.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    nav.hardwareConcurrency,
  ].join('|');
  // Simple hash
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export function getImageUrl(imageId: string): string {
  return `${API_URL}/api/images/${imageId}`;
}

export function getAdminImageUrl(imageId: string): string {
  return `${API_URL}/api/images/admin/${imageId}`;
}
