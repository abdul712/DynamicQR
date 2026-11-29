export interface DailyScanPoint {
  date: string; // YYYY-MM-DD (UTC)
  count: number;
}

export interface QrCodeRecord {
  id: string;
  slug: string;
  name: string;
  targetUrl: string;
  isActive: boolean;
  scanCount: number;
  fgColor: string;
  bgColor: string;
  label: string;
  createdAt: string;
  updatedAt: string;
}

export interface QrCodeWithStats extends QrCodeRecord {
  dailyScans: DailyScanPoint[];
}

export interface CreateQrInput {
  name: string;
  targetUrl: string;
  slug?: string;
  fgColor?: string;
  bgColor?: string;
  label?: string;
}

export interface UpdateQrInput {
  name?: string;
  targetUrl?: string;
  slug?: string;
  isActive?: boolean;
  fgColor?: string;
  bgColor?: string;
  label?: string;
}

export interface DashboardStats {
  totalCodes: number;
  activeCodes: number;
  totalScans: number;
  scansLast7Days: number;
}

export interface AuthStatusResponse {
  configured: boolean;
  authenticated: boolean;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  requestId?: string;
}
