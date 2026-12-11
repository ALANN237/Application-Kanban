export type Role = "ADMIN" | "MANAGER" | "MEMBER";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type Visibility = "PRIVATE" | "PUBLIC";
export type Language = "fr" | "en";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl?: string | null;
  createdAt?: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: Role;
  user: Pick<User, "id" | "name" | "email" | "avatarUrl">;
}

export interface BoardSummary {
  id: string;
  name: string;
  _count?: { columns: number };
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  visibility: Visibility;
  archived: boolean;
  ownerId: string;
  owner: Pick<User, "id" | "name" | "email">;
  members: ProjectMember[];
  boards: BoardSummary[];
  createdAt: string;
  updatedAt: string;
}

export interface CardSummary {
  id: string;
  title: string;
  description: string | null;
  position: number;
  priority: Priority;
  dueDate: string | null;
  tags: string[];
  columnId: string;
  assigneeId: string | null;
  assignee: Pick<User, "id" | "name" | "email" | "avatarUrl"> | null;
  createdById: string;
  createdBy: { id: string; name: string };
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { comments: number; checklist: number };
}

export interface BoardColumn {
  id: string;
  name: string;
  position: number;
  wipLimit: number | null;
  isDone: boolean;
  boardId: string;
  cards: CardSummary[];
}

export type BoardProject = Omit<Project, "boards">;

export interface Board {
  id: string;
  name: string;
  projectId: string;
  project: BoardProject;
  columns: BoardColumn[];
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  body: string;
  cardId: string;
  authorId: string;
  author: Pick<User, "id" | "name" | "avatarUrl">;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  position: number;
  cardId: string;
}

export interface CardDetail extends Omit<CardSummary, "assignee" | "createdBy" | "_count"> {
  assignee: Pick<User, "id" | "name" | "email" | "avatarUrl"> | null;
  createdBy: { id: string; name: string };
  comments: Comment[];
  checklist: ChecklistItem[];
  column: {
    id: string;
    name: string;
    position: number;
    wipLimit: number | null;
    isDone: boolean;
    boardId: string;
    board: {
      id: string;
      name: string;
      projectId: string;
      project: BoardProject;
    };
  };
}

export interface ActivityLog {
  id: string;
  action: string;
  metadata: Record<string, unknown> | null;
  projectId?: string | null;
  boardId?: string | null;
  cardId?: string | null;
  actorId: string;
  actor: Pick<User, "id" | "name" | "avatarUrl">;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  userId: string;
  createdAt: string;
}

export interface Report {
  project: { id: string; name: string };
  totals: {
    cards: number;
    done: number;
    overdue: number;
    completionRate: number;
    averageLeadTimeHours: number | null;
  };
  byColumn: {
    id: string;
    boardId: string;
    name: string;
    count: number;
    wipLimit: number | null;
    isDone: boolean;
  }[];
  byAssignee: {
    userId: string | null;
    name: string;
    total: number;
    done: number;
    overdue: number;
  }[];
  byPriority: { priority: Priority; count: number }[];
  overdueCards: {
    id: string;
    title: string;
    dueDate: string;
    columnName: string;
    assignee: string | null;
  }[];
}
