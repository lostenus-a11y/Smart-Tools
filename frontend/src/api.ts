const ENV_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE = ENV_BASE && ENV_BASE.length > 0 ? ENV_BASE.replace(/\/$/, "") : "";

const TOKEN_KEY = "smart-tools.token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (options.auth) {
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const res = await fetch(url, { ...options, headers });
  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const detail =
      (data as { detail?: string } | null)?.detail ??
      (typeof data === "string" ? data : `HTTP ${res.status}`);
    throw new ApiError(res.status, detail);
  }
  return data as T;
}

export interface UserPublic {
  id: number;
  email: string;
  name: string;
  is_verified: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserPublic;
}

export interface CalcResponse {
  expression: string;
  result: string;
  pretty: string | null;
}

export interface TranslateResponse {
  translated: string;
  detected_source: string | null;
}

export interface SolveStep {
  title: string;
  detail: string;
}

export interface SolveResponse {
  kind: string;
  input: string;
  answer: string;
  steps: SolveStep[];
  latex?: string | null;
}

export interface RatesResponse {
  base: string;
  updated_at: string;
  rates: Record<string, number>;
  btc_usd: number | null;
}
