// Small fetch wrapper: adds the token, turns errors into readable messages.
const KEY = "mydesk_token";

export const getToken = () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY);

export function setToken(token, remember) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(KEY, token);
}

export function clearToken() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function parseError(data) {
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail.map((d) => (d.msg || "").replace(/^Value error, /, "")).join(" ");
  }
  return "Something went wrong. Please try again.";
}

export async function api(path, { method = "GET", body, formData } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(path, { method, headers, body: payload });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }

  if (!res.ok) {
    const message = parseError(data);
    const sessionDead = res.status === 401 || (res.status === 403 && /blocked/i.test(message));
    if (token && sessionDead) {
      clearToken();
      window.dispatchEvent(new Event("mydesk:logout"));
    }
    throw new ApiError(message, res.status);
  }
  return data;
}
