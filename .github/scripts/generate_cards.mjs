import fs from "node:fs";
import path from "node:path";

const CARDS = [
  {
    file: "card-vantage.svg",
    atomic: "01",
    symbol: "Vn",
    code: "FIG.01 // 3D TWIN",
    title: "VANTAGE-CNC",
    line1: "Browser 3D CNC machining center twin with 20",
    line2: "assemblies, telemetry sim & ISO 10816 OEE engine.",
    tags: ["React", "TypeScript", "Three.js", "Tailwind"],
    accent: "#EAB308",
  },
  {
    file: "card-cipher.svg",
    atomic: "02",
    symbol: "Cp",
    code: "FIG.02 // HARNESS",
    title: "Cipher",
    line1: "Terminal-native, provider-agnostic AI coding",
    line2: "agent harness with scoped build/plan/general modes.",
    tags: ["TypeScript", "Bun", "Multi-Agent"],
    accent: "#DC2626",
  },
  {
    file: "card-jalrakshak.svg",
    atomic: "03",
    symbol: "Jr",
    code: "FIG.03 // SIH26085",
    title: "JalRakshak",
    line1: "Offline-first urban flood nowcasting PWA with",
    line2: "hydraulic solver, MapLibre GL & A* safe routing.",
    tags: ["Next.js", "MapLibre GL", "Dexie.js", "PWA"],
    accent: "#EAB308",
  },
  {
    file: "card-qrapi.svg",
    atomic: "04",
    symbol: "Qr",
    code: "FIG.04 // BACKEND",
    title: "QR Code API",
    line1: "Developer-facing FastAPI service generating",
    line2: "custom SVG/PNG QR codes with embedded logos.",
    tags: ["Python", "FastAPI", "OpenAPI"],
    accent: "#DC2626",
  },
  {
    file: "card-zeroscroll.svg",
    atomic: "05",
    symbol: "Zs",
    code: "FIG.05 // EXT MV3",
    title: "ZeroScroll",
    line1: "Manifest V3 Chrome extension stripping YouTube",
    line2: "homepage feeds, Shorts, and endscreen bait.",
    tags: ["JavaScript", "Chrome MV3", "CSS"],
    accent: "#EAB308",
  },
  {
    file: "card-playstore.svg",
    atomic: "06",
    symbol: "Ps",
    code: "FIG.06 // ANALYTICS",
    title: "Play Store BI",
    line1: "Interactive Play Store analytics dashboard with",
    line2: "Plotly visualizations and dynamic cohort filters.",
    tags: ["Plotly", "Analytics", "HTML"],
    accent: "#DC2626",
  },
];

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderCard(c) {
  let tagX = 22;
  const tagsSvg = c.tags
    .map((t) => {
      const w = Math.max(54, t.length * 7.2 + 18);
      const out = `<g transform="translate(${tagX}, 134)">
      <rect width="${w}" height="21" rx="3" fill="#1D1A14" stroke="#453A26"/>
      <text x="${w / 2}" y="14" text-anchor="middle" fill="#E6CF9E" font-size="10" class="mono">${escapeXml(t)}</text>
    </g>`;
      tagX += w + 8;
      return out;
    })
    .join("");

  return `<svg width="440" height="172" viewBox="0 0 440 172" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(c.title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="440" y2="172" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#11100E"/>
      <stop offset="100%" stop-color="#191612"/>
    </linearGradient>
    <style>
      .serif { font-family: Georgia, "Times New Roman", Times, serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    </style>
  </defs>
  <rect x="1" y="1" width="438" height="170" rx="10" fill="url(#bg)" stroke="#7D6231" stroke-opacity="0.7" stroke-width="1.2"/>
  <line x1="22" y1="30" x2="418" y2="30" stroke="#2D271E" stroke-width="1"/>

  <!-- Top codex metadata -->
  <text x="22" y="21" fill="#C9A45C" font-size="10" letter-spacing="0.8" class="mono">${escapeXml(c.code)}</text>
  <text x="418" y="21" text-anchor="end" fill="#78716C" font-size="10" class="mono">OPEN REPO →</text>

  <!-- Warm Parchment Element Tile -->
  <g transform="translate(22, 42)">
    <rect width="62" height="68" rx="4" fill="#EAD4A4" stroke="#6E521C" stroke-width="1.2"/>
    <text x="6" y="13" fill="#181511" font-size="9" font-weight="700" class="mono">${escapeXml(c.atomic)}</text>
    <text x="31" y="45" text-anchor="middle" fill="#181511" font-size="25" font-weight="700" class="serif">${escapeXml(c.symbol)}</text>
    <circle cx="53" cy="10" r="2.5" fill="${c.accent}"/>
  </g>

  <!-- Title & Callout Description -->
  <text x="98" y="64" fill="#F6DFAB" font-size="21" font-weight="700" class="serif">${escapeXml(c.title)}</text>
  <text x="98" y="88" fill="#D6C7A9" font-size="12" class="sans">${escapeXml(c.line1)}</text>
  <text x="98" y="105" fill="#D6C7A9" font-size="12" class="sans">${escapeXml(c.line2)}</text>

  <!-- Stack Pills -->
  ${tagsSvg}
</svg>
`;
}

function renderRagasCard() {
  return `<svg width="900" height="84" viewBox="0 0 900 84" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Open Source Contribution - vibrantlabsai/ragas PR 3188">
  <defs>
    <linearGradient id="ossBg" x1="0" y1="0" x2="900" y2="84" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#14120F"/>
      <stop offset="100%" stop-color="#1D1913"/>
    </linearGradient>
    <style>
      .serif { font-family: Georgia, "Times New Roman", Times, serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    </style>
  </defs>
  <rect x="1" y="1" width="898" height="82" rx="10" fill="url(#ossBg)" stroke="#9A7838" stroke-opacity="0.75" stroke-width="1.2"/>
  <rect x="18" y="16" width="52" height="52" rx="4" fill="#EAD4A4" stroke="#6E521C" stroke-width="1.2"/>
  <text x="23" y="28" fill="#181511" font-size="8.5" font-weight="700" class="mono">PR</text>
  <text x="44" y="53" text-anchor="middle" fill="#181511" font-size="21" font-weight="700" class="serif">Rg</text>

  <text x="86" y="34" fill="#F6DFAB" font-size="16" font-weight="700" class="serif">vibrantlabsai/ragas #3188  ·  CLI Metrics Sentinel Fix</text>
  <text x="86" y="57" fill="#D6C7A9" font-size="12.5" class="sans">Distinguished unmeasured/missing scores (NOT_MEASURED) from 0.0 in baseline gates (#3176) + regression tests.</text>
  <rect x="752" y="27" width="128" height="28" rx="4" fill="#8C1D18"/>
  <text x="816" y="45" text-anchor="middle" fill="#FDE68A" font-size="11" font-weight="700" class="mono">VIEW PR #3188 →</text>
</svg>
`;
}

const outDir = path.resolve("assets");
fs.mkdirSync(outDir, { recursive: true });
for (const c of CARDS) {
  fs.writeFileSync(path.join(outDir, c.file), renderCard(c), "utf8");
}
fs.writeFileSync(path.join(outDir, "card-ragas.svg"), renderRagasCard(), "utf8");
console.log(`Generated ${CARDS.length + 1} specimen cards in ${outDir}`);
