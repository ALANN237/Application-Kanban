import type {
  ActivityLog,
  AppNotification,
  Board,
  CardDetail,
  CardSummary,
  ChecklistItem,
  Comment,
  Priority,
  Project,
  ProjectMember,
  Report,
  Role,
  User,
  Visibility,
} from "../types";

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";
const TOKEN_KEY = "kanban.token";

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiRequestError("Impossible de joindre le serveur", 0, "NETWORK_ERROR");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { error: { message: text } };
    }
  }

  if (!response.ok) {
    const errorPayload = payload as { error?: { message?: string; code?: string; details?: unknown } };
    if (response.status === 401) {
      window.dispatchEvent(new Event("kanban:unauthorized"));
    }
    throw new ApiRequestError(
      errorPayload?.error?.message ?? `Erreur HTTP ${response.status}`,
      response.status,
      errorPayload?.error?.code,
      errorPayload?.error?.details,
    );
  }

  return payload as T;
}

export type LoginPayload = { email: string; password: string };
export type RegisterPayload = LoginPayload & { name: string };

export type CreateProjectPayload = {
  name: string;
  description?: string;
  visibility: Visibility;
};

export type UpdateProjectPayload = Partial<Omit<CreateProjectPayload, "description">> & {
  description?: string | null;
  archived?: boolean;
};

export type CreateCardPayload = {
  columnId: string;
  title: string;
  description?: string | null;
  priority?: Priority;
  dueDate?: string | null;
  assigneeId?: string | null;
  tags?: string[];
};

export type UpdateCardPayload = {
  title?: string;
  description?: string | null;
  priority?: Priority;
  dueDate?: string | null;
  assigneeId?: string | null;
  tags?: string[];
};

export type ColumnPayload = {
  name: string;
  wipLimit?: number | null;
  isDone?: boolean;
};

export const api = {
  auth: {
    login: (body: LoginPayload) =>
      request<{ token: string; user: User }>("/auth/login", { method: "POST", body }),
    register: (body: RegisterPayload) =>
      request<{ token: string; user: User }>("/auth/register", { method: "POST", body }),
    me: () => request<{ user: User }>("/auth/me"),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      request<{ ok: boolean }>("/auth/password", { method: "PATCH", body }),
  },
  users: {
    list: (search?: string) =>
      request<{ data: User[] }>(`/users${search ? `?search=${encodeURIComponent(search)}` : ""}`),
    updateMe: (body: { name?: string; avatarUrl?: string | null }) =>
      request<{ data: User }>("/users/me", { method: "PATCH", body }),
  },
  projects: {
    list: (includeArchived = false) =>
      request<{ data: Project[] }>(`/projects${includeArchived ? "?includeArchived=true" : ""}`),
    get: (id: string) => request<{ data: Project }>(`/projects/${id}`),
    create: (body: CreateProjectPayload) =>
      request<{ data: Project }>("/projects", { method: "POST", body }),
    update: (id: string, body: UpdateProjectPayload) =>
      request<{ data: Project }>(`/projects/${id}`, { method: "PATCH", body }),
    remove: (id: string) => request<void>(`/projects/${id}`, { method: "DELETE" }),
    addMember: (id: string, body: { email?: string; userId?: string; role?: Role }) =>
      request<{ data: ProjectMember }>(`/projects/${id}/members`, { method: "POST", body }),
    removeMember: (id: string, userId: string) =>
      request<void>(`/projects/${id}/members/${userId}`, { method: "DELETE" }),
    report: (id: string) => request<{ data: Report }>(`/projects/${id}/report`),
    activity: (id: string) => request<{ data: ActivityLog[] }>(`/projects/${id}/activity`),
  },
  boards: {
    get: (id: string) => request<{ data: Board }>(`/boards/${id}`),
    create: (projectId: string, body: { name: string }) =>
      request<{ data: Board }>(`/projects/${projectId}/boards`, { method: "POST", body }),
    update: (id: string, body: { name: string }) =>
      request<{ data: Board }>(`/boards/${id}`, { method: "PATCH", body }),
    remove: (id: string) => request<void>(`/boards/${id}`, { method: "DELETE" }),
    createColumn: (boardId: string, body: ColumnPayload) =>
      request<{ data: unknown }>(`/boards/${boardId}/columns`, { method: "POST", body }),
    updateColumn: (columnId: string, body: ColumnPayload) =>
      request<{ data: unknown }>(`/columns/${columnId}`, { method: "PATCH", body }),
    removeColumn: (columnId: string) =>
      request<void>(`/columns/${columnId}`, { method: "DELETE" }),
    activity: (id: string) => request<{ data: ActivityLog[] }>(`/boards/${id}/activity`),
  },
  cards: {
    create: (boardId: string, body: CreateCardPayload) =>
      request<{ data: CardSummary }>(`/boards/${boardId}/cards`, { method: "POST", body }),
    get: (id: string) => request<{ data: CardDetail }>(`/cards/${id}`),
    update: (id: string, body: UpdateCardPayload) =>
      request<{ data: CardSummary }>(`/cards/${id}`, { method: "PATCH", body }),
    remove: (id: string) => request<void>(`/cards/${id}`, { method: "DELETE" }),
    move: (id: string, body: { columnId: string; position: number }) =>
      request<{ data: CardSummary }>(`/cards/${id}/move`, { method: "POST", body }),
    addComment: (id: string, body: string) =>
      request<{ data: Comment }>(`/cards/${id}/comments`, {
        method: "POST",
        body: { body },
      }),
    deleteComment: (commentId: string) =>
      request<void>(`/comments/${commentId}`, { method: "DELETE" }),
    addChecklist: (id: string, text: string) =>
      request<{ data: ChecklistItem }>(`/cards/${id}/checklist`, {
        method: "POST",
        body: { text },
      }),
    updateChecklist: (itemId: string, body: { text?: string; done?: boolean }) =>
      request<{ data: ChecklistItem }>(`/checklist/${itemId}`, { method: "PATCH", body }),
    deleteChecklist: (itemId: string) =>
      request<void>(`/checklist/${itemId}`, { method: "DELETE" }),
    activity: (id: string) => request<{ data: ActivityLog[] }>(`/cards/${id}/activity`),
  },
  notifications: {
    list: (unreadOnly = false) =>
      request<{ data: AppNotification[] }>(`/notifications${unreadOnly ? "?unread=true" : ""}`),
    unreadCount: () => request<{ data: { count: number } }>("/notifications/unread-count"),
    markRead: (id: string) =>
      request<{ data: AppNotification }>(`/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: () =>
      request<{ ok: boolean }>("/notifications/read-all", { method: "POST" }),
  },
};
