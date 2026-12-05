import { apiRequest } from "./api";

export const dashboardService = {
    getStatistics(signal) {
        return apiRequest("/dashboard", {
            signal
        });
    }
};

export default dashboardService;