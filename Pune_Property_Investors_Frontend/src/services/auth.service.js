import {
    apiRequest,
    setAuthSession,
    clearAuthSession,
    getAuthToken,
    ApiError,
} from "./api";

export const authService = {
    async login({ email, password, remember = true }) {
        if (!email || !password) {
            throw new ApiError("Email and password are required.", 400);
        }

        const result = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
        });

        setAuthSession(result.token, result.user, remember);
        return result;
    },

    async logout() {
        try {
            await apiRequest("/auth/logout", { method: "POST" });
        } finally {
            clearAuthSession();
        }
    },

    async getProfile() {
        if (!getAuthToken()) return null;
        return apiRequest("/auth/me");
    },

    async changePassword({ currentPassword, newPassword }) {
        if (!currentPassword || !newPassword || newPassword.length < 8) {
            throw new ApiError("New password must be at least 8 characters.", 400);
        }

        return apiRequest("/auth/change-password", {
            method: "POST",
            body: JSON.stringify({ currentPassword, newPassword }),
        });
    },
};
