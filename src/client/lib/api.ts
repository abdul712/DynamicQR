import type {
  ApiErrorResponse,
  AuthStatusResponse,
  CreateQrInput,
  DashboardStats,
  QrCodeWithStats,
  UpdateQrInput,
} from "../../shared/types.ts";

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let payload: Partial<ApiErrorResponse> = {};
    try {
      payload = (await res.json()) as Partial<ApiErrorResponse>;
    } catch {
      // ignore non-json error body
    }
    throw new ApiClientError(
      payload.error ?? `Request failed (${res.status})`,
      res.status,
      payload.code ?? "HTTP_ERROR",
    );
  }

  return (await res.json()) as T;
}

export const api = {
  getAuthStatus(): Promise<AuthStatusResponse> {
    return request<AuthStatusResponse>("/api/auth/status");
  },

  login(password: string): Promise<{ ok: true }> {
    return request<{ ok: true }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    });
  },

  logout(): Promise<{ ok: true }> {
    return request<{ ok: true }>("/api/auth/logout", {
      method: "POST",
    });
  },

  getStats(): Promise<DashboardStats> {
    return request<DashboardStats>("/api/stats");
  },

  listQrCodes(): Promise<{ items: QrCodeWithStats[] }> {
    return request<{ items: QrCodeWithStats[] }>("/api/qr");
  },

  createQrCode(input: CreateQrInput): Promise<{ item: QrCodeWithStats }> {
    return request<{ item: QrCodeWithStats }>("/api/qr", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  updateQrCode(
    id: string,
    patch: UpdateQrInput,
  ): Promise<{ item: QrCodeWithStats }> {
    return request<{ item: QrCodeWithStats }>(`/api/qr/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  deleteQrCode(id: string): Promise<{ ok: true }> {
    return request<{ ok: true }>(`/api/qr/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
