import axios from "axios";

// Leave baseURL empty so Create React App "proxy" in package.json forwards
// requests automatically. If REACT_APP_API_URL is set in .env it is used instead.
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "",
});

// Attach JWT token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sms_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Log errors in browser console to help debug
api.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error(
      "[API Error]",
      err.config?.method?.toUpperCase(),
      err.config?.url,
      "->",
      err.response?.status,
      err.response?.data
    );
    return Promise.reject(err);
  }
);

export default api;
