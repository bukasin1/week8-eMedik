import { describe, expect, it } from 'vitest';
import { bmi, initials, titleCase } from './utils';

describe('utils', () => {
  it('computes BMI to one decimal place', () => {
    expect(bmi(70, 175)).toBe(22.9);
  });
  it('derives initials from up to two words', () => {
    expect(initials('Lagos General Hospital')).toBe('LG');
    expect(initials('ada')).toBe('A');
  });
  it('title-cases enum values', () => {
    expect(titleCase('PENDING')).toBe('Pending');
  });
});
