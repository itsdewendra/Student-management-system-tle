// Use VITE_SERVER_URL in production deployments; default to local backend in dev
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000';
export const API_URL = import.meta.env.VITE_API_URL || `${SERVER_URL}/api`;