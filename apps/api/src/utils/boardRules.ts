import { conflict } from "../lib/errors";

export function assertWipAvailable(limit: number | null, currentCount: number, columnName: string) {
  if (limit !== null && currentCount >= limit) {
    throw conflict(`La limite WIP de la colonne « ${columnName} » est atteinte (${limit})`);
  }
}

export function clampPosition(position: number, length: number): number {
  if (!Number.isFinite(position)) {
    return 0;
  }
  return Math.min(Math.max(Math.trunc(position), 0), Math.max(length, 0));
}

export function computeCompletionRate(total: number, done: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((done / total) * 100);
}
