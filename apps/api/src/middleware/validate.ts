import type { Request } from 'express';
import type { ZodType, ZodTypeDef } from 'zod';
import { badRequest } from '../lib/errors';

export function parse<T>(schema: ZodType<T, ZodTypeDef, unknown>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.flatten().fieldErrors as Record<string, string[]>;
    throw badRequest('Validation failed', details);
  }
  return result.data;
}

export const body = <T>(req: Request, schema: ZodType<T, ZodTypeDef, unknown>) =>
  parse(schema, req.body);
export const query = <T>(req: Request, schema: ZodType<T, ZodTypeDef, unknown>) =>
  parse(schema, req.query);
