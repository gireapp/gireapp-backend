import { describe, it, expect } from 'vitest';
import { withNeonConnectionTimeouts } from '../database-url';

const NEON_DIRECT = 'postgresql://u:p@ep-cool-name-123.eu-central-1.aws.neon.tech/gireapp?sslmode=require';
const NEON_POOLER = 'postgresql://u:p@ep-cool-name-123-pooler.eu-central-1.aws.neon.tech/gireapp?sslmode=require';

const params = (url: string) => new URL(url).searchParams;

describe('withNeonConnectionTimeouts', () => {
  it('gives a Neon URL time to wake a suspended compute', () => {
    const tuned = params(withNeonConnectionTimeouts(NEON_DIRECT));

    expect(tuned.get('connect_timeout')).toBe('20');
    expect(tuned.get('pool_timeout')).toBe('20');
    expect(tuned.get('sslmode')).toBe('require');
    expect(tuned.has('pgbouncer')).toBe(false);
  });

  it('marks a Neon pooler URL for PgBouncer', () => {
    expect(params(withNeonConnectionTimeouts(NEON_POOLER)).get('pgbouncer')).toBe('true');
  });

  it('keeps values already set in the URL', () => {
    const tuned = params(withNeonConnectionTimeouts(`${NEON_POOLER}&connect_timeout=5&pgbouncer=false`));

    expect(tuned.get('connect_timeout')).toBe('5');
    expect(tuned.get('pgbouncer')).toBe('false');
  });

  it.each([
    'postgresql://u:p@localhost:5432/gireapp',
    // A lookalike host must not be mistaken for Neon.
    'postgresql://u:p@neon.tech.example.com/gireapp',
  ])('leaves a non-Neon URL untouched: %s', (url) => {
    expect(withNeonConnectionTimeouts(url)).toBe(url);
  });

  it('fails loudly on a URL it cannot parse', () => {
    expect(() => withNeonConnectionTimeouts('not a url')).toThrow(/DATABASE_URL/);
  });
});
