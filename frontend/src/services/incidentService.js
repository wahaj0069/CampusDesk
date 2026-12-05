import { apiRequest, buildQuery } from "./api";

export const incidentService = {
    getAll(filters = {}, signal) {
        return apiRequest(
            `/incidents${buildQuery(filters)}`,
            { signal }
        );
    },

    getById(id) {
        return apiRequest(`/incidents/${id}`);
    },

    create(details) {
        return apiRequest("/incidents", {
            method: "POST",
            body: details
        });
    },

    update(id, details) {
        return apiRequest(`/incidents/${id}`, {
            method: "PATCH",
            body: details
        });
    },

    getHistory(id) {
        return apiRequest(`/incidents/${id}/history`);
    },

    assignTechnician(id, technicianId) {
        return apiRequest(`/incidents/${id}`, {
            method: "PATCH",
            body: {
                assignedTo: technicianId
            }
        });
    },

    updateStatus(id, status, resolutionNote) {
        const details = { status };

        if (resolutionNote) {
            details.resolutionNote = resolutionNote;
        }

        return apiRequest(`/incidents/${id}`, {
            method: "PATCH",
            body: details
        });
    },

    addNote(id, note) {
        return apiRequest(`/incidents/${id}`, {
            method: "PATCH",
            body: { note }
        });
    },

    getCategories() {
        return apiRequest("/categories");
    }
};

export default incidentService;