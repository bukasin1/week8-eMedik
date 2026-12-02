import jwt, { type SignOptions } from 'jsonwebtoken';
import type { CookieOptions } from 'express';
import type { Role } from '@emedik/shared';
import { config, secureCookies } from '../config';

export const SESSION_COOKIE = 'emedik_session';

export interface TokenPayload {
  sub: string;
  role: Role;
  ver: number;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    if (typeof decoded === 'string') return null;
    return { sub: decoded.sub as string, role: decoded.role as Role, ver: decoded.ver as number };
  } catch {
    return null;
  }
}

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: secureCookies,
  sameSite: 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

/** Reads a cookie from a raw Cookie header (used by Socket.IO handshakes). */
export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key !== name) continue;
    try {
      return decodeURIComponent(rest.join('='));
    } catch {
      return undefined;
    }
  }
  return undefined;
}
