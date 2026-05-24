import type { TokenResponse, TopicDto, TransportEventEnvelope } from "./types";

const STORAGE_KEY = "intercom-web-session";

export type WebSession = {
  apiBase: string;
  teamId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAtUtc: string;
  memberId?: string;
  displayName?: string;
};

export function loadSession(): WebSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WebSession;
  } catch {
    return null;
  }
}

export function saveSession(session: WebSession) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function resolveApiBase(configured?: string): string {
  const fromEnv = import.meta.env.VITE_INTERCOM_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (configured?.trim()) return configured.trim().replace(/\/$/, "");
  return "";
}

function authHeaders(accessToken: string): HeadersInit {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
}

export async function refreshTokens(
  apiBase: string,
  refreshToken: string,
): Promise<TokenResponse | null> {
  const res = await fetch(`${apiBase}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "refresh_token", refresh_token: refreshToken }),
  });
  if (!res.ok) return null;
  return (await res.json()) as TokenResponse;
}

export async function ensureAccessToken(session: WebSession): Promise<WebSession | null> {
  const exp = Date.parse(session.accessExpiresAtUtc);
  if (!Number.isNaN(exp) && exp > Date.now() + 60_000) return session;

  const tokens = await refreshTokens(session.apiBase, session.refreshToken);
  if (!tokens) return null;

  const updated: WebSession = {
    ...session,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    accessExpiresAtUtc: new Date(Date.now() + tokens.expires_in * 1000 - 30_000).toISOString(),
  };
  saveSession(updated);
  return updated;
}

export async function fetchMe(session: WebSession): Promise<WebSession> {
  const active = (await ensureAccessToken(session)) ?? session;
  const res = await fetch(`${active.apiBase}/api/v1/auth/me`, {
    headers: authHeaders(active.accessToken),
  });
  if (!res.ok) return active;
  const me = (await res.json()) as { member_id: string; display_name: string };
  const merged = { ...active, memberId: me.member_id, displayName: me.display_name };
  saveSession(merged);
  return merged;
}

export async function listTeamEvents(
  session: WebSession,
  afterSeq: number,
): Promise<TransportEventEnvelope[]> {
  const active = (await ensureAccessToken(session)) ?? session;
  const url = `${active.apiBase}/api/v1/teams/${encodeURIComponent(active.teamId)}/events?after_seq=${afterSeq}&limit=500`;
  const res = await fetch(url, { headers: authHeaders(active.accessToken) });
  if (!res.ok) throw new Error(`events ${res.status}`);
  return (await res.json()) as TransportEventEnvelope[];
}

export async function ensureTopic(
  session: WebSession,
  spineKey: string,
  title: string,
): Promise<TopicDto> {
  const active = (await ensureAccessToken(session)) ?? session;
  const res = await fetch(
    `${active.apiBase}/api/v1/teams/${encodeURIComponent(active.teamId)}/topics/ensure`,
    {
      method: "POST",
      headers: authHeaders(active.accessToken),
      body: JSON.stringify({ spine_key: spineKey, title }),
    },
  );
  if (!res.ok) throw new Error(`ensure topic ${res.status}`);
  return (await res.json()) as TopicDto;
}

export async function appendEvent(
  session: WebSession,
  topicId: string,
  clientEventId: string,
  eventKind: string,
  payload: Record<string, unknown>,
): Promise<TransportEventEnvelope> {
  const active = (await ensureAccessToken(session)) ?? session;
  const res = await fetch(`${active.apiBase}/api/v1/topics/${encodeURIComponent(topicId)}/events`, {
    method: "POST",
    headers: authHeaders(active.accessToken),
    body: JSON.stringify({
      schema_version: 1,
      client_event_id: clientEventId,
      occurred_at_utc: new Date().toISOString(),
      event_kind: eventKind,
      sender: { sender_role: "human", client_kind: "intercom-web" },
      payload,
    }),
  });
  if (!res.ok) throw new Error(`append ${res.status}`);
  return (await res.json()) as TransportEventEnvelope;
}

export function buildLoginUrl(
  apiBase: string,
  teamId: string,
  provider: string,
  redirectUri: string,
  codeChallenge: string,
): string {
  const q = new URLSearchParams({
    provider,
    team_id: teamId,
    redirect_uri: redirectUri,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });
  return `${apiBase}/api/v1/auth/login?${q}`;
}

export async function createPkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const PKCE_KEY = "intercom-web-pkce-verifier";

export function stashPkceVerifier(verifier: string) {
  sessionStorage.setItem(PKCE_KEY, verifier);
}

export function takePkceVerifier(): string | null {
  const v = sessionStorage.getItem(PKCE_KEY);
  sessionStorage.removeItem(PKCE_KEY);
  return v;
}
