import axios from "axios";

const axiosInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    timeout: 60_000, // 60s timeout
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

// Add request interceptor (gắn token)
axiosInstance.interceptors.request.use(
    (config) => {
        const token =
            typeof window !== "undefined"
                ? localStorage.getItem("access_token")
                : null;

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Add response interceptor (xử lý lỗi)
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;

        if (status === 401) {
            console.warn("Unauthorized → redirect to login");
            // Ví dụ: logout, clear token, redirect...
        }

        if (status >= 500) {
            console.error("Server Error:", error);
        }

        console.group("AXIOS ERROR");
        console.error("URL:", error.config?.url);
        console.error("Status:", error.response?.status);
        console.error("Body:", error.response?.data);
        console.groupEnd();

        return Promise.reject(error);
    }
);

export default axiosInstance;