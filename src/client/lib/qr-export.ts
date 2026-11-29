import QRCode from "qrcode";

export interface QrRenderOptions {
  url: string;
  fgColor: string;
  bgColor: string;
  label?: string;
  includeFrame?: boolean;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generates a print-ready, vector SVG with Error Correction Level H (30% damage recovery),
 * proper quiet zone, and an optional bottom label banner suitable for menus, flyers, and signs.
 */
export function generatePrintSvg(options: QrRenderOptions): string {
  const { url, fgColor, bgColor, label = "", includeFrame = true } = options;
  const trimmedLabel = label.trim();

  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const moduleCount = qr.modules.size;
  const quietZone = 4;
  const totalModules = moduleCount + quietZone * 2;

  const qrAreaSize = 400;
  const moduleSize = qrAreaSize / totalModules;
  const outerPad = includeFrame ? 28 : 0;
  const labelHeight = trimmedLabel ? 64 : 0;

  const width = qrAreaSize + outerPad * 2;
  const height = qrAreaSize + outerPad * 2 + labelHeight;

  // Build a single crisp vector <path> for all dark modules (no sub-pixel gaps when printed)
  const paths: string[] = [];
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const x = (outerPad + (col + quietZone) * moduleSize).toFixed(3);
        const y = (outerPad + (row + quietZone) * moduleSize).toFixed(3);
        const size = (moduleSize + 0.04).toFixed(3);
        paths.push(`M${x},${y}h${size}v${size}h-${size}z`);
      }
    }
  }

  const frameRect = includeFrame
    ? `<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="20" fill="${escapeXml(bgColor)}" stroke="${escapeXml(fgColor)}" stroke-opacity="0.18" stroke-width="3"/>`
    : `<rect x="0" y="0" width="${width}" height="${height}" fill="${escapeXml(bgColor)}"/>`;

  const labelMarkup = trimmedLabel
    ? `<g>
        <rect x="${outerPad}" y="${outerPad + qrAreaSize + 4}" width="${qrAreaSize}" height="46" rx="10" fill="${escapeXml(fgColor)}"/>
        <text x="${width / 2}" y="${outerPad + qrAreaSize + 34}" text-anchor="middle" fill="${escapeXml(bgColor)}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="0.06em">${escapeXml(trimmedLabel.toUpperCase())}</text>
      </g>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="QR code for ${escapeXml(url)}">
  ${frameRect}
  <path d="${paths.join("")}" fill="${escapeXml(fgColor)}" shape-rendering="crispEdges"/>
  ${labelMarkup}
</svg>`;
}

/**
 * Converts the vector print SVG into a crisp, high-DPI PNG data URL (e.g. 1024px or 2048px wide).
 */
export async function generatePrintPngBlob(
  options: QrRenderOptions,
  targetWidthPx: number = 2048,
): Promise<Blob> {
  const svgString = generatePrintSvg(options);
  const svgBlob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });
  const blobUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to render SVG to PNG."));
      image.src = blobUrl;
    });

    const scale = targetWidthPx / img.width;
    const canvas = document.createElement("canvas");
    canvas.width = targetWidthPx;
    canvas.height = Math.round(img.height * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to encode PNG."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildShortUrl(slug: string): string {
  return `${window.location.origin}/q/${slug}`;
}
