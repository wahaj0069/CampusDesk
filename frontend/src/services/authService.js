import { apiRequest, TOKEN_KEY } from "./api";

export const authService = {
    async login(credentials) {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: credentials
        });

        sessionStorage.setItem(TOKEN_KEY, data.token);

        return data;
    },

    async register(details) {
        const data = await apiRequest("/auth/register", {
            method: "POST",
            body: details
        });

        sessionStorage.setItem(TOKEN_KEY, data.token);

        return data;
    },

    getProfile() {
        return apiRequest("/auth/profile");
    },

    updateProfile(details) {
        return apiRequest("/auth/profile", {
            method: "PATCH",
            body: details
        });
    },

    logout() {
        sessionStorage.removeItem(TOKEN_KEY);
    },

    getToken() {
        return sessionStorage.getItem(TOKEN_KEY);
    },

    isAuthenticated() {
        return Boolean(sessionStorage.getItem(TOKEN_KEY));
    }
};

export default authService;