import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import type { AuthContext } from '../../middleware/auth';

export async function findAccessibleConversation(ctx: AuthContext, id: string | undefined) {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;
  return prisma.conversation.findFirst({
    where: {
      id: parsed.data,
      ...(ctx.role === 'PATIENT' ? { patientId: ctx.patientId } : { hospitalId: ctx.hospitalId }),
    },
    select: { id: true },
  });
}
