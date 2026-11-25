import axios from "axios";
import { isPublicPath } from "@/lib/publicPaths";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api/v1",
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const orgId = localStorage.getItem("currentOrganizationId");
    if (orgId) {
      config.headers["X-Organization-Id"] = orgId;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Een 401 op een publieke pagina (bijv. /reset-password) is normaal: je bent daar niet ingelogd.
    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      !isPublicPath(window.location.pathname)
    ) {
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default api;
