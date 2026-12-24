import { isDecimalField } from './decimal-fields.js';
import { readWithRetry } from '../db.js';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** تحويل الأعداد العشرية و Date إلى قيم JSON آمنة */
export function jsonSafe(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const row = value as Record<string, unknown>;
    for (const [key, field] of Object.entries(row)) {
      if (key === 'oldValue' || key === 'newValue') out[key] = field;
      else if (typeof field === 'string' && isDecimalField(key, row)) out[key] = Number(field);
      else out[key] = jsonSafe(field);
    }
    return out;
  }
  return value;
}

export function ok<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ data: jsonSafe(data) });
}

/** غلاف للأخطاء غير المتزامنة (Express 5 كيديرها وحدو، ولكن صريح أوضح) */
export function ah(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    // الطلبات القرائية آمنة للتكرار: عند انقطاع القاعدة ننتظر عودتها ونعيد التنفيذ تلقائياً.
    const safe = req.method === 'GET' || req.method === 'HEAD';
    const run = safe ? readWithRetry(() => Promise.resolve(fn(req, res, next))) : Promise.resolve(fn(req, res, next));
    run.catch(next);
  };
}

/** قراءة رقم من الـquery بشكل آمن */
export function qInt(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof value === 'string' ? Number.parseInt(value, 10) : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.trunc(n), min), max);
}

export function paging(req: Request) {
  const page = qInt(req.query.page, 1, 1, 100000);
  const pageSize = qInt(req.query.pageSize, 20, 1, 200);
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}
