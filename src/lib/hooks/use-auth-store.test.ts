import { describe, expect, it } from 'vitest';
import {
  buildClearTokenCookie,
  buildTokenCookie,
  secureCookieFlag,
} from './use-auth-store';

describe('session cookie Secure flag', () => {
  it('adds Secure on https', () => {
    expect(secureCookieFlag('https:')).toBe('; Secure');
    expect(buildTokenCookie('tok', 60, 'https:')).toContain('; Secure');
    expect(buildClearTokenCookie('https:')).toContain('; Secure');
  });

  it('omits Secure on http so localhost dev still works', () => {
    expect(secureCookieFlag('http:')).toBe('');
    expect(buildTokenCookie('tok', 60, 'http:')).not.toContain('Secure');
    expect(buildClearTokenCookie('http:')).not.toContain('Secure');
  });

  it('keeps path, max-age and SameSite unchanged', () => {
    expect(buildTokenCookie('tok', 60, 'https:')).toBe(
      'hiresettle_token=tok; path=/; max-age=60; SameSite=Lax; Secure',
    );
    expect(buildClearTokenCookie('https:')).toBe(
      'hiresettle_token=; path=/; max-age=0; SameSite=Lax; Secure',
    );
  });
});
