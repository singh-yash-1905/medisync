// The staff dashboard: its own dev server locally, /admin on the deployed site.
export const DASHBOARD_URL = import.meta.env.DEV ? "http://localhost:5174" : "/admin/";
