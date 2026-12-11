import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { unauthorized } from "../lib/errors";
import { prisma } from "../lib/prisma";

type TokenPayload = {
  sub: string;
  role: string;
};

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw unauthorized();
    }

    const token = header.slice("Bearer ".length).trim();
    let payload: TokenPayload;
    try {
      payload = jwt.verify(token, config.jwtSecret) as TokenPayload;
    } catch {
      throw unauthorized("Session expirée ou token invalide");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      throw unauthorized("Utilisateur introuvable");
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireGlobalAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== "ADMIN") {
    return next(unauthorized("Réservé aux administrateurs"));
  }
  next();
}
