import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://clinicflow-ai-ryqq.onrender.com/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

export default api;

// Attach JWT token & active clinic ID to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("clinicflow_token");
    const clinicId = localStorage.getItem("clinicflow_clinic_id");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (clinicId) {
      config.headers["X-Clinic-Id"] = clinicId;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Handle 401 token expiry globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !window.location.pathname.includes("/login")
    ) {
      localStorage.removeItem("clinicflow_token");
      localStorage.removeItem("clinicflow_clinic_id");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default api;
