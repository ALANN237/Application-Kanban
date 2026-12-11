import type { Prisma, Project, ProjectMember, Role } from "@prisma/client";
import { forbidden, notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

const MANAGE_ROLES: Role[] = ["ADMIN", "MANAGER"];

export type ProjectContext = {
  project: Project & { members: ProjectMember[] };
  membership?: ProjectMember;
  isOwner: boolean;
};

type AccessOptions = {
  requireMembership?: boolean;
};

function projectAccess(
  project: Project & { members: ProjectMember[] },
  user: AuthUser,
  options: AccessOptions = {},
): ProjectContext | null {
  const isOwner = project.ownerId === user.id;
  const membership = project.members.find((member) => member.userId === user.id);
  const isMember = user.role === "ADMIN" || isOwner || Boolean(membership);

  if (isMember) {
    return { project, membership, isOwner };
  }
  if (!options.requireMembership && project.visibility === "PUBLIC") {
    return { project, membership, isOwner };
  }
  return null;
}

export async function getProjectContext(
  projectId: string,
  user: AuthUser,
  options: AccessOptions = {},
): Promise<ProjectContext> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });

  if (!project) {
    throw notFound("Projet introuvable");
  }

  const context = projectAccess(project, user, options);
  if (!context) {
    throw forbidden("Vous n'avez pas accès à ce projet");
  }
  return context;
}

export async function getProjectContextForContribution(
  projectId: string,
  user: AuthUser,
): Promise<ProjectContext> {
  return getProjectContext(projectId, user, { requireMembership: true });
}

export async function getProjectContextForWrite(projectId: string, user: AuthUser): Promise<ProjectContext> {
  const context = await getProjectContext(projectId, user);
  const { project, membership, isOwner } = context;

  const canManage =
    user.role === "ADMIN" || isOwner || (membership ? MANAGE_ROLES.includes(membership.role) : false);

  if (!canManage) {
    throw forbidden("Droits insuffisants pour administrer ce projet");
  }
  return context;
}

export async function getBoardContext(
  boardId: string,
  user: AuthUser,
  options: AccessOptions = {},
) {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    include: { project: { include: { members: true } } },
  });

  if (!board) {
    throw notFound("Tableau introuvable");
  }

  const context = projectAccess(board.project, user, options);
  if (!context) {
    throw forbidden("Vous n'avez pas accès à ce tableau");
  }

  return { board, ...context };
}

export async function getBoardContextForContribution(boardId: string, user: AuthUser) {
  return getBoardContext(boardId, user, { requireMembership: true });
}

export async function getBoardContextForWrite(boardId: string, user: AuthUser) {
  const boardContext = await getBoardContext(boardId, user);
  const { project, membership, isOwner } = boardContext;
  const canManage =
    user.role === "ADMIN" || isOwner || (membership ? MANAGE_ROLES.includes(membership.role) : false);

  if (!canManage) {
    throw forbidden("Droits insuffisants pour modifier ce tableau");
  }
  return boardContext;
}

export async function getCardContext(
  cardId: string,
  user: AuthUser,
  options: AccessOptions = {},
) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: {
      column: {
        include: {
          board: {
            include: { project: { include: { members: true } } },
          },
        },
      },
    },
  });

  if (!card) {
    throw notFound("Carte introuvable");
  }

  const context = projectAccess(card.column.board.project, user, options);
  if (!context) {
    throw forbidden("Vous n'avez pas accès à cette carte");
  }

  return { card, ...context };
}

export async function getCardContextForContribution(cardId: string, user: AuthUser) {
  return getCardContext(cardId, user, { requireMembership: true });
}

export function canManageProject(context: ProjectContext, user: AuthUser): boolean {
  if (user.role === "ADMIN" || context.isOwner) {
    return true;
  }
  return Boolean(context.membership && MANAGE_ROLES.includes(context.membership.role));
}

export async function assertProjectMember(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true, members: { where: { userId }, select: { id: true } } },
  });

  if (!project) {
    throw notFound("Projet introuvable");
  }
  if (project.ownerId !== userId && project.members.length === 0) {
    throw forbidden("L'utilisateur n'est pas membre de ce projet");
  }
}

export const projectInclude = {
  members: {
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  },
  boards: {
    include: { _count: { select: { columns: true } } },
    orderBy: { createdAt: "asc" },
  },
  owner: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ProjectInclude;
