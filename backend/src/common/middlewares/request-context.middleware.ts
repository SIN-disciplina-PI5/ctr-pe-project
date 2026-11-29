import type { NextFunction, Request, Response } from "express";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

interface RequestContext {
  readonly traceId: string;
}

const requestContextStorage = new AsyncLocalStorage<RequestContext>();

export function getRequestTraceId(): string | null {
  return requestContextStorage.getStore()?.traceId ?? null;
}

export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const traceId = randomUUID();

  req.traceId = traceId;
  res.setHeader("X-Trace-Id", traceId);

  requestContextStorage.run({ traceId }, next);
}
