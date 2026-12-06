import axios from "axios";

// One configured axios instance for every API call, instead of repeating the
// full URL and options in each component.
//
// baseURL is relative ("/api/v1"), so the browser calls the same site it loaded
// the page from:
//   - in development, Vite forwards /api to the backend (see vite.config.js)
//   - in production, Vercel forwards /api to the backend (see vercel.json)
// Same site means the login cookie is a normal first-party cookie and no CORS
// is needed. Set VITE_API_URL only if you want to call an API on another domain.
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api/v1`,
  withCredentials: true, // send the login cookie with every request
});

export default api;
