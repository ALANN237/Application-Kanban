import { prisma } from "../lib/prisma";

export type NotificationInput = {
  userId: string;
  type: string;
  message: string;
  link?: string;
};

export async function createNotification(input: NotificationInput) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      message: input.message,
      link: input.link,
    },
  });
}

export async function createNotifications(inputs: NotificationInput[]) {
  const unique = new Map<string, NotificationInput>();
  for (const input of inputs) {
    unique.set(`${input.userId}:${input.type}:${input.message}`, input);
  }
  if (unique.size === 0) {
    return;
  }
  await prisma.notification.createMany({ data: [...unique.values()] });
}
