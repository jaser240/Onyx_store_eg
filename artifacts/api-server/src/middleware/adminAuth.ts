import { Request, Response, NextFunction } from "express";

const ADMIN_SECRET = "ONYX_ADMIN_2024";

export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers["authorization"];
  if (!auth || auth !== `Bearer ${ADMIN_SECRET}`) {
    res.status(401).json({ error: "Unauthorized. Admin access required." });
    return;
  }
  next();
}
