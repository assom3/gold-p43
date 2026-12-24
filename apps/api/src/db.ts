import { Prisma, PrismaClient } from '@prisma/client';
import { config } from './config.js';

// اتصال واحد يضع عمليات الكتابة في طابور ويمنع تزاحمها على ملف SQLite.
const url = new URLSearchParams(config.DATABASE_URL.split('?')[1]);
url.set('connection_limit', '1');
url.set('socket_timeout', '20');
const dbFile = config.DATABASE_URL.split('?')[0];

export const prisma = new PrismaClient({
  datasources: { db: { url: `${dbFile}?${url}` } },
  log: config.isProd ? ['error'] : ['warn', 'error'],
});

export type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** أخطاء انقطاع/تعذر الاتصال: P1001 لا يمكن الوصول، P1002 مهلة، P1008 مهلة عملية،
 *  P1017 أغلق الخادم الاتصال، P2024 انتهت مهلة الحوض، P2028 فشل واجهة المعاملات. */
const CONNECTION_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2028']);
/** تعارض/تزاحم مؤقت: المعاملة أُلغيت بالكامل وإعادتها آمنة. */
const TRANSIENT_TX_CODES = new Set(['P2034', 'P1008']);

const CONNECTION_TEXT =
  /Can't reach database server|Server has closed the connection|Connection (?:refused|reset|closed|lost)|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EPIPE|connection pool|Timed out fetching a new connection|Error in the underlying|kind: (?:Io|Closed)|gone away|Lost connection/i;

export function isConnectionError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientInitializationError) return true;
  if (err instanceof Prisma.PrismaClientRustPanicError) return true;
  if (err instanceof Prisma.PrismaClientKnownRequestError && CONNECTION_CODES.has(err.code)) return true;
  if (err instanceof Prisma.PrismaClientUnknownRequestError) return CONNECTION_TEXT.test(err.message);
  return err instanceof Error && CONNECTION_TEXT.test(err.message) && /prisma|invocation/i.test(err.message);
}

export function isTransientTxError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && TRANSIENT_TX_CODES.has(err.code);
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

let healthy = true;
let lastError: string | null = null;
let lastOkAt = Date.now();
let recovery: Promise<boolean> | null = null;

export function dbStatus() {
  return { healthy, lastError, lastOkAt: new Date(lastOkAt).toISOString() };
}

/** يُستدعى عند أي خطأ اتصال: الطلب التالي سيتحقق من القاعدة وينتظر عودتها أولاً. */
export function markDbUnhealthy(err?: unknown): void {
  if (healthy) console.warn('[db] انقطع الاتصال بقاعدة البيانات — سأحاول إعادة الاتصال تلقائياً');
  healthy = false;
  if (err instanceof Error) lastError = err.message.split('\n').filter(Boolean).pop()?.slice(0, 300) ?? null;
}

async function ping(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    if (!healthy) console.log('[db] ✓ عاد الاتصال بقاعدة البيانات');
    healthy = true;
    lastError = null;
    lastOkAt = Date.now();
    return true;
  } catch (err) {
    markDbUnhealthy(err);
    return false;
  }
}

// المحاولات المتزامنة تشترك في اتصال واحد.
export function waitForDb(budgetMs = 20_000): Promise<boolean> {
  if (recovery) return recovery;
  recovery = (async () => {
    const deadline = Date.now() + budgetMs;
    let delay = 200;
    for (;;) {
      if (await ping()) return true;
      if (Date.now() + delay >= deadline) return false;
      await sleep(delay);
      delay = Math.min(delay * 2, 2_000);
    }
  })().finally(() => {
    recovery = null;
  });
  return recovery;
}

/** إن كانت القاعدة معلَّمة غير سليمة ننتظر عودتها؛ وإلا لا كلفة تُذكر. */
export async function ensureDbReady(budgetMs = 20_000): Promise<boolean> {
  if (healthy && !recovery) return true;
  return waitForDb(budgetMs);
}

// القراءة آمنة للتكرار.
export async function readWithRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i += 1) {
    try {
      return await fn();
    } catch (err) {
      if (!isConnectionError(err) || i >= attempts) throw err;
      markDbUnhealthy(err);
      if (!(await waitForDb())) throw err;
    }
  }
}

// بعد انقطاع الاتصال عند COMMIT، لا نعيد إلا العمليات المحمية من التكرار.
export async function runTransaction<T>(
  fn: (tx: Tx) => Promise<T>,
  opts: { retryOnDisconnect?: boolean; attempts?: number } = {},
): Promise<T> {
  const attempts = opts.attempts ?? 3;
  for (let i = 1; ; i += 1) {
    try {
      return await prisma.$transaction(fn, { maxWait: 10_000, timeout: 20_000 });
    } catch (err) {
      const transient = isTransientTxError(err);
      const disconnected = isConnectionError(err);
      if (disconnected) markDbUnhealthy(err);
      if (i >= attempts || !(transient || (disconnected && opts.retryOnDisconnect))) throw err;
      if (disconnected && !(await waitForDb())) throw err;
      if (transient) await sleep(50 * i);
    }
  }
}
