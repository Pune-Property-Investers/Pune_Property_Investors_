import { apiRequest } from "./api";

export const floorPlanService = {
    async submitEnquiry(payload) {
        return apiRequest("/floor-plans/enquire", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },
};
