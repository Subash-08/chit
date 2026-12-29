/**
 * Edge-runtime compatible JWT helper using Web Crypto API (matching cracker shop's session-token pattern).
 * Zero external dependencies and runs seamlessly inside src/middleware.ts AND API routes.
 */
export const SESSION_COOKIE_NAME = 'chit_erp_token';
export type UserRole = 'admin' | 'in_charge';

export interface SessionPayload {
  sub: string;
  mobile: string;
  role: UserRole;
  exp?: number;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function getSecretString(): string {
  return process.env.JWT_SECRET || 'cf-erp-nextjs-secret-change-in-production-9f8e7d6c5b4a3f2e1d';
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const bin = atob(input.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const buffer = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    enc.encode(getSecretString()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signSessionToken(
  payload: { sub: string; mobile: string; role: UserRole },
  expiresInSec = 60 * 60 * 12,
): Promise<string> {
  const header = bytesToBase64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const now = Math.floor(Date.now() / 1000);
  const body = bytesToBase64Url(enc.encode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSec })));
  const key = await hmacKey();
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`));
  return `${header}.${body}.${bytesToBase64Url(new Uint8Array(sigBuf))}`;
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const key = await hmacKey();
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      base64UrlToBytes(sig),
      enc.encode(`${header}.${body}`),
    );
    if (!ok) return null;
    const payload = JSON.parse(dec.decode(base64UrlToBytes(body))) as SessionPayload;
    if (!payload.sub || !payload.mobile || (payload.role !== 'admin' && payload.role !== 'in_charge')) {
      return null;
    }
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
