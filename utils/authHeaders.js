// Client-side helper: adds the saved login token to request headers.
export function authHeaders(extra = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}
