import { apiRequest, buildQuery } from "./api";

export const adminService = {
    getUsers(filters = {}, signal) {
        return apiRequest(
            `/users${buildQuery(filters)}`,
            { signal }
        );
    },

    getUserById(id) {
        return apiRequest(`/users/${id}`);
    },

    getTechnicians() {
        return apiRequest("/users/technicians");
    },

    createUser(details) {
        return apiRequest("/users", {
            method: "POST",
            body: details
        });
    },

    updateUser(id, details) {
        return apiRequest(`/users/${id}`, {
            method: "PATCH",
            body: details
        });
    },

    deleteUser(id) {
        return apiRequest(`/users/${id}`, {
            method: "DELETE"
        });
    },

    resetPassword(id, password) {
        return apiRequest(`/users/${id}`, {
            method: "PATCH",
            body: { password }
        });
    },

    getCategories() {
        return apiRequest("/categories");
    },

    createCategory(details) {
        return apiRequest("/categories", {
            method: "POST",
            body: details
        });
    },

    updateCategory(id, details) {
        return apiRequest(`/categories/${id}`, {
            method: "PATCH",
            body: details
        });
    },

    setCategoryStatus(id, isActive) {
        return apiRequest(`/categories/${id}`, {
            method: "PATCH",
            body: { isActive }
        });
    }
};

export default adminService;