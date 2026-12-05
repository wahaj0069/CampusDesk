const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

export const TOKEN_KEY = "campusdesk_token";

export async function apiRequest(path, options = {}) {
    const token = sessionStorage.getItem(TOKEN_KEY);

    const headers = {
        Accept: "application/json",
        ...options.headers
    };

    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
        response = await fetch(`${API_URL}${path}`, {
            method: options.method || "GET",
            headers,
            body: options.body === undefined
                ? undefined
                : JSON.stringify(options.body),
            signal: options.signal
        });
    } catch (error) {
        if (error.name === "AbortError") {
            throw error;
        }

        throw new Error(
            "Unable to connect to CampusDesk. Please check the server connection."
        );
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const error = new Error(
            data?.message || "Something went wrong"
        );

        error.status = response.status;
        error.details = data?.errors || [];

        throw error;
    }

    return data;
}

export function buildQuery(params = {}) {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            value !== ""
        ) {
            query.set(key, String(value));
        }
    });

    const result = query.toString();

    return result ? `?${result}` : "";
}