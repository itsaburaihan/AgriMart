// Session helpers. For this first step the JWT is kept in localStorage.
// Later we can move it to an httpOnly cookie for better security.
export type Role = "admin" | "customer"; // admin = the single seller

export type LoginResponse = {
  access_token: string;
  token_type: string;
  role: Role;
};

const TOKEN_KEY = "agrimart_token";
const ROLE_KEY = "agrimart_role";

export function saveSession(token: string, role: Role) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ROLE_KEY, role);
}

export function getSession(): { token: string; role: Role } | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const role = localStorage.getItem(ROLE_KEY) as Role | null;
  return token && role ? { token, role } : null;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
}

// Where to send a user after login (both roles use the same dashboard route;
// the dashboard shows different content depending on the role).
export function homeFor(role: Role): string {
  return "/dashboard";
}
