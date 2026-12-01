import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GITHUB_USERNAME || "srinath200888-create";
const TOKEN = process.env.GITHUB_TOKEN;

if (!TOKEN) {
  console.error("Missing GITHUB_TOKEN environment variable.");
  process.exit(1);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
        totalCount
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
      pullRequests(first: 1) {
        totalCount
      }
    }
  }
`;

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatNumber(n) {
  return Number(n).toLocaleString("en-US");
}

const ELEMENT_SYMBOLS = {
  TypeScript: "Ts",
  JavaScript: "Js",
  Python: "Py",
  PowerShell: "Ps",
  Shell: "Sh",
  Rust: "Rs",
  Java: "Jv",
  C: "C",
  "C++": "Cp",
  Go: "Go",
  Astro: "As",
  Nix: "Nx",
};

async function fetchStats() {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "srinath-profile-skin-generator",
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub API HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data.user;
}

function buildStatsSvg(user) {
  const repos = user.repositories.nodes || [];
  const totalRepos = user.repositories.totalCount ?? repos.length;
  const totalStars = repos.reduce((acc, r) => acc + (r.stargazerCount || 0), 0);
  const totalCommits = user.contributionsCollection?.totalCommitContributions ?? 0;
  const totalPRs =
    user.pullRequests?.totalCount ??
    user.contributionsCollection?.totalPullRequestContributions ??
    0;

  const nonCodeLanguages = new Set([
    "MDX",
    "HTML",
    "CSS",
    "SCSS",
    "Less",
    "Dockerfile",
    "Batchfile",
    "Makefile",
  ]);
  const langMap = new Map();
  for (const repo of repos) {
    const codeEdges = (repo.languages?.edges || []).filter(
      (edge) => !nonCodeLanguages.has(edge.node.name)
    );
    const repoTotal = codeEdges.reduce((acc, edge) => acc + edge.size, 0);
    if (!repoTotal) continue;

    for (const edge of codeEdges) {
      const name = edge.node.name;
      const prev = langMap.get(name) || {
        weight: 0,
        color: edge.node.color || "#EAB308",
      };
      prev.weight += edge.size / repoTotal;
      langMap.set(name, prev);
    }
  }

  const sortedLangs = [...langMap.entries()]
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => b.weight - a.weight);

  const totalWeight = sortedLangs.reduce((acc, l) => acc + l.weight, 0) || 1;
  const topLangs = sortedLangs.slice(0, 5).map((l, idx) => ({
    ...l,
    atomic: String(idx + 1).padStart(2, "0"),
    symbol: ELEMENT_SYMBOLS[l.name] || l.name.slice(0, 2),
    pct: ((l.weight / totalWeight) * 100).toFixed(1),
    ratio: l.weight / totalWeight,
  }));

  const statsRows = [
    { label: "Commits (Last 12 Mo)", value: formatNumber(totalCommits), dot: "#EAB308" },
    { label: "Public Repositories", value: formatNumber(totalRepos), dot: "#EAD4A4" },
    { label: "Stars Earned", value: formatNumber(totalStars), dot: "#F59E0B" },
    { label: "Pull Requests", value: formatNumber(totalPRs), dot: "#DC2626" },
  ];

  const leftRowsSvg = statsRows
    .map((row, idx) => {
      const y = 88 + idx * 35;
      return `
    <g transform="translate(32, ${y})">
      <rect x="0" y="-8" width="7" height="7" rx="1" fill="${row.dot}"/>
      <text x="18" y="0" fill="#D6C7A9" font-size="13" class="sans">${escapeXml(row.label)}</text>
      <text x="372" y="0" text-anchor="end" fill="#F6DFAB" font-size="15" font-weight="700" class="mono">${escapeXml(row.value)}</text>
      <line x1="0" y1="12" x2="372" y2="12" stroke="#2D271E" stroke-width="1"/>
    </g>`;
    })
    .join("");

  const barMaxWidth = 330;
  const barPalette = ["#EAD4A4", "#EAB308", "#D97706", "#B91C1C", "#A89B82"];
  const langRowsSvg = topLangs
    .map((lang, idx) => {
      const y = 78 + idx * 31;
      const barWidth = Math.max(8, Math.round(lang.ratio * barMaxWidth));
      const fill = barPalette[idx] || "#C9A45C";
      return `
    <g transform="translate(476, ${y})">
      <rect x="0" y="-11" width="24" height="22" rx="3" fill="#EAD4A4" stroke="#6E521C" stroke-width="0.9"/>
      <text x="12" y="4" text-anchor="middle" fill="#181511" font-size="11" font-weight="700" class="serif">${escapeXml(lang.symbol)}</text>
      <text x="34" y="0" fill="#F3EAD3" font-size="12.5" font-weight="600" class="sans">${escapeXml(lang.name)}</text>
      <text x="370" y="0" text-anchor="end" fill="#C9A45C" font-size="12" class="mono">${escapeXml(lang.pct)}%</text>
      <rect x="34" y="6" width="${barMaxWidth}" height="6" rx="3" fill="#211D16"/>
      <rect x="34" y="6" width="${barWidth}" height="6" rx="3" fill="${fill}"/>
    </g>`;
    })
    .join("");

  const updatedDate = new Date().toISOString().slice(0, 10);

  return `<svg width="900" height="244" viewBox="0 0 900 244" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Srinath Ramesh Live GitHub Telemetry">
  <defs>
    <linearGradient id="cardBg" x1="0" y1="0" x2="900" y2="244" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#11100E"/>
      <stop offset="100%" stop-color="#191612"/>
    </linearGradient>
    <style>
      .serif { font-family: Georgia, "Times New Roman", Times, serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="1" y="1" width="898" height="242" rx="12" fill="url(#cardBg)" stroke="#9A7838" stroke-opacity="0.7" stroke-width="1.3"/>

  <!-- Left panel header -->
  <text x="32" y="38" fill="#EAB308" font-size="11.5" font-weight="700" letter-spacing="1" class="mono">[FIG.01] ARCHIVE TELEMETRY</text>
  <text x="404" y="38" text-anchor="end" fill="#78716C" font-size="10.5" class="mono">updated ${escapeXml(updatedDate)}</text>
  <line x1="32" y1="49" x2="404" y2="49" stroke="#3A3429" stroke-width="1"/>
  ${leftRowsSvg}

  <!-- Vertical divider -->
  <line x1="440" y1="24" x2="440" y2="220" stroke="#3A3429" stroke-width="1"/>

  <!-- Right panel header -->
  <text x="476" y="38" fill="#EAD4A4" font-size="11.5" font-weight="700" letter-spacing="1" class="mono">PERIODIC CODE MIX</text>
  <text x="846" y="38" text-anchor="end" fill="#78716C" font-size="10.5" class="mono">per-repo avg (public)</text>
  <line x1="476" y1="49" x2="846" y2="49" stroke="#3A3429" stroke-width="1"/>
  ${langRowsSvg}
</svg>
`;
}

function getTowerColors(count, maxCount) {
  if (count <= 0) {
    return { top: "#28231B", left: "#1D1913", right: "#14120E" };
  }
  const ratio = count / Math.max(1, maxCount);
  if (ratio < 0.25) {
    return { top: "#9A742B", left: "#72541C", right: "#4E3912" };
  }
  if (ratio < 0.55) {
    return { top: "#D99B26", left: "#A87419", right: "#76500E" };
  }
  if (ratio < 0.85) {
    return { top: "#F5C451", left: "#C9962B", right: "#8F671B" };
  }
  return { top: "#FDE68A", left: "#EAB308", right: "#A16207" };
}

function buildSkylineSvg(user) {
  const calendar = user.contributionsCollection?.contributionCalendar;
  const weeks = (calendar?.weeks || []).slice(-53);
  const totalYear = calendar?.totalContributions ?? 0;

  let maxCount = 1;
  for (const week of weeks) {
    for (const day of week.contributionDays || []) {
      if (day.contributionCount > maxCount) maxCount = day.contributionCount;
    }
  }

  const rx = 5.4;
  const ry = 3.1;
  const pillars = [];

  for (let w = 0; w < weeks.length; w++) {
    const days = weeks[w].contributionDays || [];
    for (let d = 0; d < days.length; d++) {
      const count = days[d].contributionCount || 0;
      const cx = 150 + w * 12.6 - d * 9.2;
      const cy = 138 + w * 0.8 + d * 7.6;
      const h = count <= 0 ? 3 : Math.min(82, 8 + Math.round(Math.sqrt(count / maxCount) * 74));
      const { top, left, right } = getTowerColors(count, maxCount);

      const topY = cy - h;
      const pTop = `${cx},${topY - ry} ${cx + rx},${topY} ${cx},${topY + ry} ${cx - rx},${topY}`;
      const pLeft = `${cx - rx},${topY} ${cx},${topY + ry} ${cx},${cy + ry} ${cx - rx},${cy}`;
      const pRight = `${cx},${topY + ry} ${cx + rx},${topY} ${cx + rx},${cy} ${cx},${cy + ry}`;

      pillars.push(
        `<polygon points="${pLeft}" fill="${left}"/>` +
          `<polygon points="${pRight}" fill="${right}"/>` +
          `<polygon points="${pTop}" fill="${top}"/>`
      );
    }
  }

  return `<svg width="900" height="256" viewBox="0 0 900 256" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="52-Week Isometric Contribution Monolith">
  <defs>
    <linearGradient id="skyBg" x1="0" y1="0" x2="900" y2="256" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F0E0C"/>
      <stop offset="100%" stop-color="#191612"/>
    </linearGradient>
    <radialGradient id="amberHalo" cx="0.5" cy="0.45" r="0.55">
      <stop offset="0%" stop-color="#EAB308" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#EAB308" stop-opacity="0"/>
    </radialGradient>
    <pattern id="draftGrid" width="30" height="30" patternUnits="userSpaceOnUse">
      <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#2D271E" stroke-width="0.6" stroke-opacity="0.5"/>
    </pattern>
    <style>
      .serif { font-family: Georgia, "Times New Roman", Times, serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    </style>
  </defs>

  <rect x="1" y="1" width="898" height="254" rx="12" fill="url(#skyBg)" stroke="#9A7838" stroke-opacity="0.7" stroke-width="1.3"/>
  <rect x="2" y="2" width="896" height="252" rx="11" fill="url(#draftGrid)"/>
  <rect x="2" y="2" width="896" height="252" rx="11" fill="url(#amberHalo)"/>

  <text x="28" y="34" fill="#EAB308" font-size="11.5" font-weight="700" letter-spacing="1" class="mono">[FIG.02] 52-WEEK CONTRIBUTION MONOLITH</text>
  <text x="872" y="34" text-anchor="end" fill="#EAD4A4" font-size="11" class="mono">${escapeXml(formatNumber(totalYear))} CONTRIBUTIONS · LAST 12 MO</text>
  <line x1="28" y1="44" x2="872" y2="44" stroke="#3A3429" stroke-width="1"/>

  <g>
    ${pillars.join("\n    ")}
  </g>

  <text x="28" y="240" fill="#78716C" font-size="9.5" class="mono">SCALE: SQRT(DAILY_COMMITS) · ISOMETRIC PROJECTION</text>
  <text x="872" y="240" text-anchor="end" fill="#C9A45C" font-size="9.5" class="mono">LOW [■] → PEAK [■] WARM PARCHMENT GOLD</text>
</svg>
`;
}

const user = await fetchStats();
const outDir = path.resolve("assets");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "stats-card.svg"), buildStatsSvg(user), "utf8");
fs.writeFileSync(path.join(outDir, "skyline-card.svg"), buildSkylineSvg(user), "utf8");
console.log(`Generated stats-card.svg and skyline-card.svg in ${outDir}`);
