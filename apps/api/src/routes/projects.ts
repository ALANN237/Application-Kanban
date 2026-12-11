import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { conflict, forbidden, notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { getProjectContext, getProjectContextForWrite, projectInclude } from "../services/access";
import { logActivity } from "../services/activity";
import { DEFAULT_COLUMNS } from "../services/defaults";
import { createNotification } from "../services/notifications";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

const createProjectSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(120),
  description: z.string().trim().max(2000).optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).default("PRIVATE"),
});

const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).optional(),
  archived: z.boolean().optional(),
});

const addMemberSchema = z
  .object({
    userId: z.string().cuid().optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    role: z.enum(["ADMIN", "MANAGER", "MEMBER"]).default("MEMBER"),
  })
  .refine((value) => value.userId || value.email, {
    message: "userId ou email est requis",
  });

const listQuerySchema = z.object({
  includeArchived: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

router.get(
  "/projects",
  asyncHandler(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const user = req.user!;

    const where: Prisma.ProjectWhereInput = {
      ...(query.includeArchived ? {} : { archived: false }),
    };

    if (user.role !== "ADMIN") {
      where.OR = [
        { ownerId: user.id },
        { members: { some: { userId: user.id } } },
        { visibility: "PUBLIC" },
      ];
    }

    const projects = await prisma.project.findMany({
      where,
      include: projectInclude,
      orderBy: { updatedAt: "desc" },
    });

    res.json({ data: projects });
  }),
);

router.post(
  "/projects",
  asyncHandler(async (req, res) => {
    const data = createProjectSchema.parse(req.body);
    const user = req.user!;

    const project = await prisma.project.create({
      data: {
        name: data.name,
        description: data.description,
        visibility: data.visibility,
        ownerId: user.id,
        members: {
          create: { userId: user.id, role: "MANAGER" },
        },
        boards: {
          create: {
            name: "Tableau principal",
            columns: { create: DEFAULT_COLUMNS },
          },
        },
      },
      include: projectInclude,
    });

    await logActivity({
      action: "project.created",
      actorId: user.id,
      projectId: project.id,
      metadata: { name: project.name },
    });

    res.status(201).json({ data: project });
  }),
);

router.get(
  "/projects/:id",
  asyncHandler(async (req, res) => {
    const { project } = await getProjectContext(req.params.id, req.user!);
    const full = await prisma.project.findUnique({
      where: { id: project.id },
      include: projectInclude,
    });
    res.json({ data: full });
  }),
);

router.patch(
  "/projects/:id",
  asyncHandler(async (req, res) => {
    const data = updateProjectSchema.parse(req.body);
    const { project } = await getProjectContextForWrite(req.params.id, req.user!);

    const updated = await prisma.project.update({
      where: { id: project.id },
      data,
      include: projectInclude,
    });

    await logActivity({
      action: "project.updated",
      actorId: req.user!.id,
      projectId: project.id,
      metadata: data,
    });

    res.json({ data: updated });
  }),
);

router.delete(
  "/projects/:id",
  asyncHandler(async (req, res) => {
    const { project, isOwner } = await getProjectContext(req.params.id, req.user!);
    if (!isOwner && req.user!.role !== "ADMIN") {
      throw forbidden("Seul le propriétaire peut supprimer ce projet");
    }
    await prisma.project.delete({ where: { id: project.id } });
    res.status(204).send();
  }),
);

router.post(
  "/projects/:id/members",
  asyncHandler(async (req, res) => {
    const data = addMemberSchema.parse(req.body);
    const { project } = await getProjectContextForWrite(req.params.id, req.user!);

    const user = data.userId
      ? await prisma.user.findUnique({ where: { id: data.userId } })
      : await prisma.user.findUnique({ where: { email: data.email! } });

    if (!user) {
      throw notFound("Utilisateur introuvable");
    }

    if (project.ownerId === user.id) {
      throw conflict("Le propriétaire est déjà membre du projet");
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: project.id, userId: user.id } },
    });

    const member = await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId: user.id } },
      create: { projectId: project.id, userId: user.id, role: data.role },
      update: { role: data.role },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });

    await logActivity({
      action: existingMember ? "project.member_updated" : "project.member_added",
      actorId: req.user!.id,
      projectId: project.id,
      metadata: { userId: user.id, role: data.role },
    });

    if (!existingMember) {
      await createNotification({
        userId: user.id,
        type: "project.member_added",
        message: `Vous avez été ajouté au projet « ${project.name} »`,
        link: `/projects/${project.id}`,
      });
    }

    res.status(201).json({ data: member });
  }),
);

router.delete(
  "/projects/:id/members/:userId",
  asyncHandler(async (req, res) => {
    const { project } = await getProjectContextForWrite(req.params.id, req.user!);

    if (project.ownerId === req.params.userId) {
      throw conflict("Impossible de retirer le propriétaire du projet");
    }

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: project.id, userId: req.params.userId } },
    });
    if (!member) {
      throw notFound("Membre introuvable");
    }

    await prisma.projectMember.delete({ where: { id: member.id } });
    await logActivity({
      action: "project.member_removed",
      actorId: req.user!.id,
      projectId: project.id,
      metadata: { userId: req.params.userId },
    });

    res.status(204).send();
  }),
);

router.get(
  "/projects/:id/activity",
  asyncHandler(async (req, res) => {
    const { project } = await getProjectContext(req.params.id, req.user!);
    const logs = await prisma.activityLog.findMany({
      where: { projectId: project.id },
      include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json({ data: logs });
  }),
);

router.get(
  "/projects/:id/report",
  asyncHandler(async (req, res) => {
    const { project } = await getProjectContext(req.params.id, req.user!);

    const boards = await prisma.board.findMany({
      where: { projectId: project.id },
      include: {
        columns: {
          orderBy: { position: "asc" },
          include: {
            cards: {
              include: {
                assignee: { select: { id: true, name: true, email: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const cards = boards.flatMap((board) =>
      board.columns.flatMap((column) =>
        column.cards.map((card) => ({ ...card, columnName: column.name, isDone: column.isDone })),
      ),
    );

    const now = Date.now();
    const doneCards = cards.filter((card) => card.isDone);
    const overdue = cards.filter(
      (card) => !card.isDone && card.dueDate && card.dueDate.getTime() < now,
    );

    const leadTimes = doneCards
      .filter((card) => card.completedAt)
      .map((card) => (card.completedAt!.getTime() - card.createdAt.getTime()) / 3_600_000);

    const byColumn = boards.flatMap((board) =>
      board.columns.map((column) => ({
        id: column.id,
        boardId: board.id,
        name: column.name,
        count: column.cards.length,
        wipLimit: column.wipLimit,
        isDone: column.isDone,
      })),
    );

    const assigneeMap = new Map<
      string,
      { userId: string | null; name: string; total: number; done: number; overdue: number }
    >();
    for (const card of cards) {
      const key = card.assignee?.id ?? "unassigned";
      const entry =
        assigneeMap.get(key) ??
        {
          userId: card.assignee?.id ?? null,
          name: card.assignee?.name ?? "Non assigné",
          total: 0,
          done: 0,
          overdue: 0,
        };
      entry.total += 1;
      if (card.isDone) entry.done += 1;
      if (!card.isDone && card.dueDate && card.dueDate.getTime() < now) entry.overdue += 1;
      assigneeMap.set(key, entry);
    }

    const priorityBreakdown = ["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => ({
      priority,
      count: cards.filter((card) => card.priority === priority).length,
    }));

    res.json({
      data: {
        project: { id: project.id, name: project.name },
        totals: {
          cards: cards.length,
          done: doneCards.length,
          overdue: overdue.length,
          completionRate: cards.length === 0 ? 0 : Math.round((doneCards.length / cards.length) * 100),
          averageLeadTimeHours:
            leadTimes.length === 0
              ? null
              : Math.round((leadTimes.reduce((sum, value) => sum + value, 0) / leadTimes.length) * 10) / 10,
        },
        byColumn,
        byAssignee: [...assigneeMap.values()].sort((a, b) => b.total - a.total),
        byPriority: priorityBreakdown,
        overdueCards: overdue.slice(0, 20).map((card) => ({
          id: card.id,
          title: card.title,
          dueDate: card.dueDate,
          columnName: card.columnName,
          assignee: card.assignee?.name ?? null,
        })),
      },
    });
  }),
);

export default router;
