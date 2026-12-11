import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type ActivityInput = {
  action: string;
  actorId: string;
  projectId?: string;
  boardId?: string;
  cardId?: string;
  metadata?: Record<string, unknown>;
};

export async function logActivity(input: ActivityInput) {
  return prisma.activityLog.create({
    data: {
      action: input.action,
      actorId: input.actorId,
      projectId: input.projectId,
      boardId: input.boardId,
      cardId: input.cardId,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });
}
