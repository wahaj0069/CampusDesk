import { useState, useEffect } from "react";
import { AuthContext } from "../hooks/useAuth";
import authService from "../services/authService";

function normaliseUser(user) {
    if (!user) {
        return null;
    }

    return {
        ...user,
        id: user.id || user._id
    };
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            if (!authService.getToken()) {
                if (active) {
                    setLoading(false);
                }
                return;
            }

            try {
                const data = await authService.getProfile();

                if (active) {
                    setUser(normaliseUser(data.user));
                }
            } catch (error) {
                if (active) {
                    if (error.status === 401) {
                        authService.logout();
                    }

                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, []);

    async function login(credentials) {
        const data = await authService.login(credentials);
        const account = normaliseUser(data.user);

        setUser(account);

        return account;
    }

    async function register(details) {
        const data = await authService.register(details);
        const account = normaliseUser(data.user);

        setUser(account);

        return account;
    }

    async function updateProfile(details) {
        const data = await authService.updateProfile(details);
        const account = normaliseUser(data.user);

        setUser(account);

        return account;
    }

    function logout() {
        authService.logout();
        setUser(null);
    }

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        updateProfile,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        isTechnician: user?.role === "technician",
        isStaff: ["admin", "technician"].includes(user?.role)
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;