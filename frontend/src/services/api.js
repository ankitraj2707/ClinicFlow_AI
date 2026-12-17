import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://clinicflow-ai-ryqq.onrender.com/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token from localStorage to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("clinicflow_token") ||
      localStorage.getItem("accessToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Return errors cleanly without triggering instant logout/redirect loops
api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error),
);

export default api;
