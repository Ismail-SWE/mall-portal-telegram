import type { Request } from "express";

export function readCookie(req: Request, name: string): string | undefined {
  const pair = req.get("Cookie")?.split(";").find((part) => part.trim().startsWith(`${name}=`));
  return pair?.slice(pair.indexOf("=") + 1).trim();
}
