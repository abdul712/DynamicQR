export interface WorkerEnv {
  DB: D1Database;
  QR_CACHE: KVNamespace;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

export interface KvQrEntry {
  id: string;
  targetUrl: string;
  isActive: boolean;
}
