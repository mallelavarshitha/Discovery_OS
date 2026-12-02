import Cookies from "js-cookie";

const ACCESS_TOKEN_KEY = "discovery_access_token";
const REFRESH_TOKEN_KEY = "discovery_refresh_token";

// Cookie options: 7 days expiration, SameSite Lax, Secure in production
const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  expires: 7,
  sameSite: "lax",
  path: "/",
  secure: typeof window !== "undefined" && window.location.protocol === "https:",
};

export function getAccessToken(): string | undefined {
  return Cookies.get(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  // Access token cookie expires in 1 day
  Cookies.set(ACCESS_TOKEN_KEY, token, { ...COOKIE_OPTIONS, expires: 1 });
}

export function getRefreshToken(): string | undefined {
  return Cookies.get(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token: string): void {
  // Refresh token cookie expires in 7 days
  Cookies.set(REFRESH_TOKEN_KEY, token, { ...COOKIE_OPTIONS, expires: 7 });
}

export function clearAuthTokens(): void {
  Cookies.remove(ACCESS_TOKEN_KEY, { path: "/" });
  Cookies.remove(REFRESH_TOKEN_KEY, { path: "/" });
}
