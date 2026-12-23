import axios from "axios";

// One origin in production; the Vite development proxy forwards /api.
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 15000,
  headers: { "Content-Type": "application/json", "X-GymFlow-Request": "1" },
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith("/auth/")) {
      window.dispatchEvent(new Event("gymflow:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export default api;

if (import.meta.env.VITE_PUBLIC_TOUR==="true" || sessionStorage.getItem("gfDemo")==="1") {
  api.defaults.adapter = async config => (await import("./demo")).default(config);
}
