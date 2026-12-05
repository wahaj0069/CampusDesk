import { apiRequest } from "./api";

export const notificationService = {
    getAll(signal) {
        return apiRequest("/notifications", {
            signal
        });
    },

    markAsRead(id) {
        return apiRequest(`/notifications/${id}/read`, {
            method: "PATCH"
        });
    },

    markAllAsRead() {
        return apiRequest("/notifications/read-all", {
            method: "PATCH"
        });
    }
};

export default notificationService;