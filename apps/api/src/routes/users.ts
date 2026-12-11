import { Router } from "express";
import { z } from "zod";
import { notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

const listQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const users = await prisma.user.findMany({
      where: query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { email: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : undefined,
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
      orderBy: { name: "asc" },
      take: query.limit,
    });
    res.json({ data: users });
  }),
);

router.get(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw notFound("Utilisateur introuvable");
    }
    res.json({ data: user });
  }),
);

router.patch(
  "/users/me",
  asyncHandler(async (req, res) => {
    const data = updateMeSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
    });
    res.json({ data: user });
  }),
);

export default router;
