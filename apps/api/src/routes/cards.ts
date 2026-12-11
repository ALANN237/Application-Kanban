import { Router } from "express";
import { z } from "zod";
import { badRequest, forbidden, notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import {
  canManageProject,
  getBoardContext,
  getBoardContextForContribution,
  getCardContext,
  getCardContextForContribution,
} from "../services/access";
import { logActivity } from "../services/activity";
import { createNotifications } from "../services/notifications";
import { asyncHandler } from "../utils/asyncHandler";
import { assertWipAvailable, clampPosition } from "../utils/boardRules";
import { normalizeTags } from "../utils/tags";

const router = Router();

const priorityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

const createCardSchema = z.object({
  columnId: z.string().cuid(),
  title: z.string().trim().min(1, "Le titre est requis").max(200),
  description: z.string().trim().max(10000).nullable().optional(),
  priority: priorityEnum.default("MEDIUM"),
  dueDate: z.coerce.date().nullable().optional(),
  assigneeId: z.string().cuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
});

const updateCardSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(10000).nullable().optional(),
  priority: priorityEnum.optional(),
  dueDate: z.coerce.date().nullable().optional(),
  assigneeId: z.string().cuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
});

const moveCardSchema = z.object({
  columnId: z.string().cuid(),
  position: z.number().int().min(0),
});

const commentSchema = z.object({
  body: z.string().trim().min(1, "Le commentaire est vide").max(5000),
});

const checklistItemSchema = z.object({
  text: z.string().trim().min(1).max(500),
});

const updateChecklistItemSchema = z.object({
  text: z.string().trim().min(1).max(500).optional(),
  done: z.boolean().optional(),
});

const summaryInclude = {
  assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
  createdBy: { select: { id: true, name: true } },
  _count: { select: { comments: true, checklist: true } },
} as const;

const detailInclude = {
  assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
  createdBy: { select: { id: true, name: true } },
  comments: {
    orderBy: { createdAt: "asc" as const },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
  },
  checklist: { orderBy: { position: "asc" as const } },
  column: {
    include: {
      board: {
        include: {
          project: {
            include: {
              members: {
                include: { user: { select: { id: true, name: true, email: true } } },
              },
              owner: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
    },
  },
} as const;

async function assertAssignee(projectId: string, ownerId: string, assigneeId?: string | null) {
  if (!assigneeId) {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: assigneeId },
    select: { id: true, name: true },
  });
  if (!user) {
    throw badRequest("Utilisateur assigné introuvable");
  }
  if (assigneeId !== ownerId) {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: assigneeId } },
    });
    if (!member) {
      throw badRequest("L'utilisateur assigné n'est pas membre du projet");
    }
  }
  return user;
}

router.post(
  "/boards/:boardId/cards",
  asyncHandler(async (req, res) => {
    const data = createCardSchema.parse(req.body);
    const { board } = await getBoardContextForContribution(req.params.boardId, req.user!);

    const column = await prisma.column.findFirst({
      where: { id: data.columnId, boardId: board.id },
    });
    if (!column) {
      throw badRequest("La colonne ne correspond pas à ce tableau");
    }

    if (column.isDone) {
      throw badRequest("Impossible de créer une carte directement dans une colonne terminée");
    }

    if (column.wipLimit !== null) {
      const count = await prisma.card.count({ where: { columnId: column.id } });
      assertWipAvailable(column.wipLimit, count, column.name);
    }

    const assignee = await assertAssignee(board.projectId, board.project.ownerId, data.assigneeId);

    const last = await prisma.card.findFirst({
      where: { columnId: column.id },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const card = await prisma.card.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        priority: data.priority,
        dueDate: data.dueDate ?? null,
        tags: normalizeTags(data.tags) ?? [],
        columnId: column.id,
        assigneeId: assignee?.id ?? null,
        createdById: req.user!.id,
        position: (last?.position ?? -1) + 1,
      },
      include: summaryInclude,
    });

    await logActivity({
      action: "card.created",
      actorId: req.user!.id,
      projectId: board.projectId,
      boardId: board.id,
      cardId: card.id,
      metadata: { title: card.title, column: column.name },
    });

    if (assignee && assignee.id !== req.user!.id) {
      await createNotifications([
        {
          userId: assignee.id,
          type: "card.assigned",
          message: `Une carte vous a été assignée : « ${card.title} »`,
          link: `/boards/${board.id}?card=${card.id}`,
        },
      ]);
    }

    res.status(201).json({ data: card });
  }),
);

router.get(
  "/cards/:id",
  asyncHandler(async (req, res) => {
    const { card } = await getCardContext(req.params.id, req.user!);
    const full = await prisma.card.findUnique({
      where: { id: card.id },
      include: detailInclude,
    });
    res.json({ data: full });
  }),
);

router.patch(
  "/cards/:id",
  asyncHandler(async (req, res) => {
    const data = updateCardSchema.parse(req.body);
    const result = await getCardContextForContribution(req.params.id, req.user!);
    const card = result.card;
    const board = card.column.board;
    const project = board.project;

    let newAssignee: { id: string; name: string } | null = null;
    if (data.assigneeId !== undefined) {
      newAssignee = await assertAssignee(project.id, project.ownerId, data.assigneeId);
    }

    const updated = await prisma.card.update({
      where: { id: card.id },
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: data.dueDate,
        tags: normalizeTags(data.tags),
        assigneeId: data.assigneeId,
      },
      include: summaryInclude,
    });

    await logActivity({
      action: "card.updated",
      actorId: req.user!.id,
      projectId: project.id,
      boardId: board.id,
      cardId: card.id,
      metadata: { fields: Object.keys(data) },
    });

    if (
      newAssignee &&
      newAssignee.id !== req.user!.id &&
      newAssignee.id !== card.assigneeId
    ) {
      await createNotifications([
        {
          userId: newAssignee.id,
          type: "card.assigned",
          message: `Une carte vous a été assignée : « ${updated.title} »`,
          link: `/boards/${board.id}?card=${card.id}`,
        },
      ]);
    }

    res.json({ data: updated });
  }),
);

router.delete(
  "/cards/:id",
  asyncHandler(async (req, res) => {
    const context = await getCardContextForContribution(req.params.id, req.user!);
    const { card } = context;

    if (card.createdById !== req.user!.id && !canManageProject(context, req.user!)) {
      throw forbidden("Seul le créateur ou un responsable peut supprimer cette carte");
    }

    await prisma.card.delete({ where: { id: card.id } });

    await logActivity({
      action: "card.deleted",
      actorId: req.user!.id,
      projectId: card.column.board.projectId,
      boardId: card.column.boardId,
      metadata: { title: card.title },
    });

    res.status(204).send();
  }),
);

router.post(
  "/cards/:id/move",
  asyncHandler(async (req, res) => {
    const data = moveCardSchema.parse(req.body);
    const { card } = await getCardContextForContribution(req.params.id, req.user!);
    const boardId = card.column.boardId;
    const projectId = card.column.board.projectId;

    const targetColumn = await prisma.column.findFirst({
      where: { id: data.columnId, boardId },
    });
    if (!targetColumn) {
      throw badRequest("La colonne cible ne correspond pas à ce tableau");
    }

    const sourceColumnId = card.columnId;

    if (targetColumn.id !== sourceColumnId && targetColumn.wipLimit !== null) {
      const count = await prisma.card.count({ where: { columnId: targetColumn.id } });
      assertWipAvailable(targetColumn.wipLimit, count, targetColumn.name);
    }

    const sourceCards = await prisma.card.findMany({
      where: { columnId: sourceColumnId, id: { not: card.id } },
      orderBy: { position: "asc" },
      select: { id: true },
    });

    const sameColumn = sourceColumnId === targetColumn.id;
    const targetCards = sameColumn
      ? sourceCards
      : await prisma.card.findMany({
          where: { columnId: targetColumn.id, id: { not: card.id } },
          orderBy: { position: "asc" },
          select: { id: true },
        });

    const clamped = clampPosition(data.position, targetCards.length);
    const orderedTarget = [...targetCards];
    orderedTarget.splice(clamped, 0, { id: card.id });

    const operations: ReturnType<typeof prisma.card.update>[] = [];

    if (!sameColumn) {
      sourceCards.forEach((item, index) => {
        operations.push(
          prisma.card.update({ where: { id: item.id }, data: { position: index } }),
        );
      });
    }

    orderedTarget.forEach((item, index) => {
      if (item.id === card.id) {
        operations.push(
          prisma.card.update({
            where: { id: card.id },
            data: {
              position: index,
              ...(sameColumn
                ? {}
                : {
                    columnId: targetColumn.id,
                    completedAt: targetColumn.isDone ? new Date() : null,
                  }),
            },
          }),
        );
      } else {
        operations.push(
          prisma.card.update({ where: { id: item.id }, data: { position: index } }),
        );
      }
    });

    await prisma.$transaction(operations);

    await logActivity({
      action: "card.moved",
      actorId: req.user!.id,
      projectId,
      boardId,
      cardId: card.id,
      metadata: {
        from: card.column.name,
        to: targetColumn.name,
        position: clamped,
      },
    });

    if (!sameColumn && targetColumn.isDone && card.assigneeId && card.assigneeId !== req.user!.id) {
      await createNotifications([
        {
          userId: card.assigneeId,
          type: "card.completed",
          message: `La carte « ${card.title} » a été terminée`,
          link: `/boards/${boardId}?card=${card.id}`,
        },
      ]);
    }

    const updated = await prisma.card.findUnique({
      where: { id: card.id },
      include: summaryInclude,
    });

    res.json({ data: updated });
  }),
);

router.post(
  "/cards/:id/comments",
  asyncHandler(async (req, res) => {
    const data = commentSchema.parse(req.body);
    const { card } = await getCardContextForContribution(req.params.id, req.user!);
    const board = card.column.board;

    const comment = await prisma.comment.create({
      data: { body: data.body, cardId: card.id, authorId: req.user!.id },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });

    await logActivity({
      action: "comment.created",
      actorId: req.user!.id,
      projectId: board.projectId,
      boardId: board.id,
      cardId: card.id,
      metadata: { preview: data.body.slice(0, 80) },
    });

    const recipients = [card.assigneeId, card.createdById]
      .filter((id): id is string => Boolean(id) && id !== req.user!.id)
      .map((userId) => ({
        userId,
        type: "comment.created",
        message: `${req.user!.name} a commenté la carte « ${card.title} »`,
        link: `/boards/${board.id}?card=${card.id}`,
      }));

    await createNotifications(recipients);

    res.status(201).json({ data: comment });
  }),
);

router.patch(
  "/comments/:id",
  asyncHandler(async (req, res) => {
    const data = commentSchema.parse(req.body);
    const comment = await prisma.comment.findUnique({
      where: { id: req.params.id },
      include: { card: { include: { column: { include: { board: true } } } } },
    });
    if (!comment) {
      throw notFound("Commentaire introuvable");
    }
    if (comment.authorId !== req.user!.id && req.user!.role !== "ADMIN") {
      throw forbidden("Vous ne pouvez modifier que vos propres commentaires");
    }
    await getCardContextForContribution(comment.cardId, req.user!);

    const updated = await prisma.comment.update({
      where: { id: comment.id },
      data: { body: data.body },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });

    res.json({ data: updated });
  }),
);

router.delete(
  "/comments/:id",
  asyncHandler(async (req, res) => {
    const comment = await prisma.comment.findUnique({
      where: { id: req.params.id },
      include: { card: { include: { column: { include: { board: true } } } } },
    });
    if (!comment) {
      throw notFound("Commentaire introuvable");
    }
    if (comment.authorId !== req.user!.id && req.user!.role !== "ADMIN") {
      throw forbidden("Vous ne pouvez supprimer que vos propres commentaires");
    }
    await getCardContextForContribution(comment.cardId, req.user!);

    await prisma.comment.delete({ where: { id: comment.id } });
    res.status(204).send();
  }),
);

router.post(
  "/cards/:id/checklist",
  asyncHandler(async (req, res) => {
    const data = checklistItemSchema.parse(req.body);
    const { card } = await getCardContextForContribution(req.params.id, req.user!);

    const last = await prisma.checklistItem.findFirst({
      where: { cardId: card.id },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const item = await prisma.checklistItem.create({
      data: {
        cardId: card.id,
        text: data.text,
        position: (last?.position ?? -1) + 1,
      },
    });

    res.status(201).json({ data: item });
  }),
);

router.patch(
  "/checklist/:id",
  asyncHandler(async (req, res) => {
    const data = updateChecklistItemSchema.parse(req.body);
    const item = await prisma.checklistItem.findUnique({
      where: { id: req.params.id },
      include: { card: { include: { column: true } } },
    });
    if (!item) {
      throw notFound("Élément de checklist introuvable");
    }
    await getCardContextForContribution(item.cardId, req.user!);

    const updated = await prisma.checklistItem.update({
      where: { id: item.id },
      data: { text: data.text, done: data.done },
    });
    res.json({ data: updated });
  }),
);

router.delete(
  "/checklist/:id",
  asyncHandler(async (req, res) => {
    const item = await prisma.checklistItem.findUnique({ where: { id: req.params.id } });
    if (!item) {
      throw notFound("Élément de checklist introuvable");
    }
    await getCardContextForContribution(item.cardId, req.user!);
    await prisma.checklistItem.delete({ where: { id: item.id } });
    res.status(204).send();
  }),
);

const activityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

router.get(
  "/boards/:id/activity",
  asyncHandler(async (req, res) => {
    const query = activityQuerySchema.parse(req.query);
    const { board } = await getBoardContext(req.params.id, req.user!);

    const logs = await prisma.activityLog.findMany({
      where: { boardId: board.id },
      include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: "desc" },
      take: query.limit,
    });

    res.json({ data: logs });
  }),
);

router.get(
  "/cards/:id/activity",
  asyncHandler(async (req, res) => {
    const query = activityQuerySchema.parse(req.query);
    const { card } = await getCardContext(req.params.id, req.user!);

    const logs = await prisma.activityLog.findMany({
      where: { cardId: card.id },
      include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: "desc" },
      take: query.limit,
    });

    res.json({ data: logs });
  }),
);

export default router;
