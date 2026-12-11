import { Router } from "express";
import { z } from "zod";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { getBoardContext, getBoardContextForWrite, getProjectContextForWrite } from "../services/access";
import { logActivity } from "../services/activity";
import { DEFAULT_COLUMNS } from "../services/defaults";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

const createBoardSchema = z.object({
  name: z.string().trim().min(2).max(120),
  columns: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        wipLimit: z.number().int().min(1).max(100).nullable().optional(),
        isDone: z.boolean().optional(),
      }),
    )
    .optional(),
});

const updateBoardSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

const createColumnSchema = z.object({
  name: z.string().trim().min(1).max(60),
  wipLimit: z.number().int().min(1).max(100).nullable().optional(),
  isDone: z.boolean().optional(),
});

const updateColumnSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  wipLimit: z.number().int().min(1).max(100).nullable().optional(),
  isDone: z.boolean().optional(),
});

const boardInclude = {
  project: {
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
      },
      owner: { select: { id: true, name: true, email: true } },
    },
  },
  columns: {
    orderBy: { position: "asc" as const },
    include: {
      cards: {
        orderBy: { position: "asc" as const },
        include: {
          assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
          createdBy: { select: { id: true, name: true } },
          _count: { select: { comments: true, checklist: true } },
        },
      },
    },
  },
};

router.post(
  "/projects/:projectId/boards",
  asyncHandler(async (req, res) => {
    const data = createBoardSchema.parse(req.body);
    const { project } = await getProjectContextForWrite(req.params.projectId, req.user!);

    const columns = data.columns?.length
      ? data.columns.map((column, index) => ({
          name: column.name,
          position: index,
          wipLimit: column.wipLimit ?? null,
          isDone: column.isDone ?? false,
        }))
      : DEFAULT_COLUMNS;

    const board = await prisma.board.create({
      data: {
        name: data.name,
        projectId: project.id,
        columns: { create: columns },
      },
      include: boardInclude,
    });

    await logActivity({
      action: "board.created",
      actorId: req.user!.id,
      projectId: project.id,
      boardId: board.id,
      metadata: { name: board.name },
    });

    res.status(201).json({ data: board });
  }),
);

router.get(
  "/boards/:id",
  asyncHandler(async (req, res) => {
    const { board } = await getBoardContext(req.params.id, req.user!);
    const full = await prisma.board.findUnique({
      where: { id: board.id },
      include: boardInclude,
    });
    res.json({ data: full });
  }),
);

router.patch(
  "/boards/:id",
  asyncHandler(async (req, res) => {
    const data = updateBoardSchema.parse(req.body);
    const { board } = await getBoardContextForWrite(req.params.id, req.user!);

    const updated = await prisma.board.update({ where: { id: board.id }, data });
    await logActivity({
      action: "board.updated",
      actorId: req.user!.id,
      projectId: board.projectId,
      boardId: board.id,
      metadata: data,
    });

    res.json({ data: updated });
  }),
);

router.delete(
  "/boards/:id",
  asyncHandler(async (req, res) => {
    const { board } = await getBoardContextForWrite(req.params.id, req.user!);
    await prisma.board.delete({ where: { id: board.id } });
    res.status(204).send();
  }),
);

router.post(
  "/boards/:id/columns",
  asyncHandler(async (req, res) => {
    const data = createColumnSchema.parse(req.body);
    const { board } = await getBoardContextForWrite(req.params.id, req.user!);

    const last = await prisma.column.findFirst({
      where: { boardId: board.id },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const column = await prisma.column.create({
      data: {
        boardId: board.id,
        name: data.name,
        wipLimit: data.wipLimit ?? null,
        isDone: data.isDone ?? false,
        position: (last?.position ?? -1) + 1,
      },
    });

    await logActivity({
      action: "column.created",
      actorId: req.user!.id,
      projectId: board.projectId,
      boardId: board.id,
      metadata: { name: column.name },
    });

    res.status(201).json({ data: column });
  }),
);

router.patch(
  "/columns/:id",
  asyncHandler(async (req, res) => {
    const data = updateColumnSchema.parse(req.body);
    const column = await prisma.column.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { cards: true } }, board: true },
    });
    if (!column) {
      throw notFound("Colonne introuvable");
    }

    await getBoardContextForWrite(column.boardId, req.user!);

    if (
      data.wipLimit !== undefined &&
      data.wipLimit !== null &&
      column._count.cards > data.wipLimit
    ) {
      throw badRequest(
        `La limite WIP (${data.wipLimit}) est inférieure au nombre de cartes actuelles (${column._count.cards})`,
      );
    }

    const updated = await prisma.column.update({
      where: { id: column.id },
      data: {
        name: data.name,
        wipLimit: data.wipLimit,
        isDone: data.isDone,
      },
    });

    await logActivity({
      action: "column.updated",
      actorId: req.user!.id,
      projectId: column.board.projectId,
      boardId: column.boardId,
      metadata: { name: updated.name, ...data },
    });

    res.json({ data: updated });
  }),
);

router.delete(
  "/columns/:id",
  asyncHandler(async (req, res) => {
    const column = await prisma.column.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { cards: true } }, board: true },
    });
    if (!column) {
      throw notFound("Colonne introuvable");
    }

    await getBoardContextForWrite(column.boardId, req.user!);

    if (column._count.cards > 0) {
      throw conflict("Déplacez ou supprimez les cartes avant de supprimer cette colonne");
    }

    const remaining = await prisma.column.count({ where: { boardId: column.boardId } });
    if (remaining <= 1) {
      throw forbidden("Un tableau doit conserver au moins une colonne");
    }

    await prisma.column.delete({ where: { id: column.id } });
    res.status(204).send();
  }),
);

export default router;
