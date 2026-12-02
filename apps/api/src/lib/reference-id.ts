import { randomInt } from 'node:crypto';

/** Builds a human-friendly patient reference such as "LGH-482913" from the hospital name. */
export function generateReferenceId(hospitalName: string): string {
  const initials =
    hospitalName
      .toUpperCase()
      .replace(/[^A-Z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 4) || 'PT';
  return `${initials}-${randomInt(100000, 1000000)}`;
}
