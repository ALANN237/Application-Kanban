import { Router } from "express";
import { z } from "zod";
import { notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

const listQuerySchema = z.object({
  unread: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

router.get(
  "/notifications",
  asyncHandler(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const notifications = await prisma.notification.findMany({
      where: {
        userId: req.user!.id,
        ...(query.unread ? { read: false } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: query.limit,
    });
    res.json({ data: notifications });
  }),
);

router.get(
  "/notifications/unread-count",
  asyncHandler(async (req, res) => {
    const count = await prisma.notification.count({
      where: { userId: req.user!.id, read: false },
    });
    res.json({ data: { count } });
  }),
);

router.patch(
  "/notifications/:id/read",
  asyncHandler(async (req, res) => {
    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });
    if (!notification || notification.userId !== req.user!.id) {
      throw notFound("Notification introuvable");
    }
    const updated = await prisma.notification.update({
      where: { id: notification.id },
      data: { read: true },
    });
    res.json({ data: updated });
  }),
);

router.post(
  "/notifications/read-all",
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  }),
);

export default router;
