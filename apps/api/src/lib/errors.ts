export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = "ERROR", details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new ApiError(400, message, "BAD_REQUEST", details);

export const unauthorized = (message = "Authentification requise") =>
  new ApiError(401, message, "UNAUTHORIZED");

export const forbidden = (message = "Accès refusé") =>
  new ApiError(403, message, "FORBIDDEN");

export const notFound = (message = "Ressource introuvable") =>
  new ApiError(404, message, "NOT_FOUND");

export const conflict = (message: string, details?: unknown) =>
  new ApiError(409, message, "CONFLICT", details);
