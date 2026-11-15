/**
 * Neutral placeholder image generator for RYFT.
 * Produces clean light grey placeholder boxes with an image icon and custom label.
 * No AI images used.
 */

export function createPlaceholderSvg(label: string, width = 800, height = 800): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <rect width="100%" height="100%" fill="#F1F3F5"/>
  <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" fill="none" stroke="#E2E5E9" stroke-width="3"/>
  <g transform="translate(${width / 2}, ${height / 2 - 20})" text-anchor="middle">
    <!-- Camera / Image Icon -->
    <rect x="-24" y="-20" width="48" height="38" rx="4" fill="none" stroke="#9CA3AF" stroke-width="2.5"/>
    <circle cx="0" cy="-1" r="9" fill="none" stroke="#9CA3AF" stroke-width="2.5"/>
    <circle cx="14" cy="-12" r="2.5" fill="#9CA3AF"/>
    <!-- Label -->
    <text y="42" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif" font-size="14" font-weight="600" fill="#6B7280" letter-spacing="0.08em">
      ${escapeXml(label.toUpperCase())}
    </text>
    <text y="60" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif" font-size="11" font-weight="500" fill="#9CA3AF" letter-spacing="0.05em">
      ${width} × ${height}
    </text>
  </g>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      case '"': return "&quot;";
      default: return c;
    }
  });
}

export function safeImageUrl(url?: string | null, fallbackLabel = "Product Image", width = 800, height = 800): string {
  if (!url || typeof url !== "string" || url.trim() === "") {
    return createPlaceholderSvg(fallbackLabel, width, height);
  }
  return url;
}
