const ACCESS_KEY = "flowsuite.accessToken";
const REFRESH_KEY = "flowsuite.refreshToken";

export function saveTokens({ accessToken, refreshToken }) {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function getTokens() {
    return {
        accessToken: localStorage.getItem(ACCESS_KEY),
        refreshToken: localStorage.getItem(REFRESH_KEY),
    };
}

export function clearTokens() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
}

async function send(path, method, body, accessToken) {
    const headers = { "Content-Type": "application/json" };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });
}

async function refreshTokens() {
    const { refreshToken } = getTokens();
    if (!refreshToken) return false;

    const res = await send("/api/auth/refresh", "POST", { refreshToken });
    if (!res.ok) {
        clearTokens();
        return false;
    }
    saveTokens(await res.json());
    return true;
}

// With auth: true, sends the access token. If it has expired, refreshes it once and retries.
export async function api(path, { method = "GET", body, auth = false } = {}) {
    let res = await send(path, method, body, auth ? getTokens().accessToken : null);

    if (auth && res.status === 401 && (await refreshTokens())) {
        res = await send(path, method, body, getTokens().accessToken);
    }

    if (!res.ok) {
        const error = new Error(`Request failed: ${res.status}`);
        error.status = res.status;
        throw error;
    }

    return res.status === 204 ? null : res.json();
}
// After login or signup, return to a pending invite if there is one, otherwise the dashboard
export function afterAuthPath() {
    const invite = new URLSearchParams(window.location.search).get("invite");
    return invite ? `/invite/${invite}` : "/dashboard";
}