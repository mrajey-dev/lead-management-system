// API and Backend configuration
export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || 'https://crm.edmoov.com/backend/public').replace(/\/+$/, '');
export const API_BASE_URL = `${BACKEND_URL}/api`;
export const STORAGE_BASE_URL = `${BACKEND_URL}/storage`;
