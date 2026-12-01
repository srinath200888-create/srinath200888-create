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

function buildSvg(user) {
  const repos = user.repositories.nodes || [];
  const totalRepos = user.repositories.totalCount ?? repos.length;
  const totalStars = repos.reduce((acc, r) => acc + (r.stargazerCount || 0), 0);
  const totalCommits = user.contributionsCollection?.totalCommitContributions ?? 0;
  const totalPRs = user.pullRequests?.totalCount ?? user.contributionsCollection?.totalPullRequestContributions ?? 0;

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
        color: edge.node.color || "#38BDF8",
      };
      prev.weight += edge.size / repoTotal;
      langMap.set(name, prev);
    }
  }

  const sortedLangs = [...langMap.entries()]
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => b.weight - a.weight);

  const totalWeight = sortedLangs.reduce((acc, l) => acc + l.weight, 0) || 1;
  const topLangs = sortedLangs.slice(0, 5).map((l) => ({
    ...l,
    pct: ((l.weight / totalWeight) * 100).toFixed(1),
    ratio: l.weight / totalWeight,
  }));

  const statsRows = [
    { label: "Commits (Last 12 Mo)", value: formatNumber(totalCommits), accent: "#10B981" },
    { label: "Public Repositories", value: formatNumber(totalRepos), accent: "#22D3EE" },
    { label: "Stars Earned", value: formatNumber(totalStars), accent: "#FBBF24" },
    { label: "Pull Requests", value: formatNumber(totalPRs), accent: "#A78BFA" },
  ];

  const leftRowsSvg = statsRows
    .map((row, idx) => {
      const y = 84 + idx * 34;
      return `
    <g transform="translate(32, ${y})">
      <circle cx="5" cy="-4" r="3.5" fill="${row.accent}"/>
      <text x="18" y="0" fill="#94A3B8" font-size="13" class="sans">${escapeXml(row.label)}</text>
      <text x="372" y="0" text-anchor="end" fill="#F8FAFC" font-size="14" font-weight="700" class="mono">${escapeXml(row.value)}</text>
      <line x1="0" y1="11" x2="372" y2="11" stroke="#1E293B" stroke-opacity="0.55" stroke-width="1"/>
    </g>`;
    })
    .join("");

  const barMaxWidth = 370;
  const langRowsSvg = topLangs
    .map((lang, idx) => {
      const y = 78 + idx * 30;
      const barWidth = Math.max(8, Math.round(lang.ratio * barMaxWidth));
      return `
    <g transform="translate(476, ${y})">
      <text x="0" y="0" fill="#E2E8F0" font-size="12.5" font-weight="600" class="sans">${escapeXml(lang.name)}</text>
      <text x="${barMaxWidth}" y="0" text-anchor="end" fill="#94A3B8" font-size="12" class="mono">${escapeXml(lang.pct)}%</text>
      <rect x="0" y="7" width="${barMaxWidth}" height="7" rx="3.5" fill="#131C2E"/>
      <rect x="0" y="7" width="${barWidth}" height="7" rx="3.5" fill="${escapeXml(lang.color)}"/>
    </g>`;
    })
    .join("");

  const updatedDate = new Date().toISOString().slice(0, 10);

  return `<svg width="900" height="236" viewBox="0 0 900 236" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Srinath Ramesh Live GitHub Telemetry">
  <defs>
    <linearGradient id="cardBg" x1="0" y1="0" x2="900" y2="236" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#080D16"/>
      <stop offset="100%" stop-color="#0B1322"/>
    </linearGradient>
    <linearGradient id="cardStroke" x1="0" y1="0" x2="900" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.5"/>
      <stop offset="50%" stop-color="#22D3EE" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0.3"/>
    </linearGradient>
    <style>
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="1" y="1" width="898" height="234" rx="14" fill="url(#cardBg)" stroke="url(#cardStroke)" stroke-width="1.3"/>

  <!-- Left panel header -->
  <text x="32" y="38" fill="#10B981" font-size="12" font-weight="700" letter-spacing="0.8" class="mono">LIVE GITHUB TELEMETRY</text>
  <text x="404" y="38" text-anchor="end" fill="#475569" font-size="11" class="mono">updated ${escapeXml(updatedDate)}</text>
  <line x1="32" y1="49" x2="404" y2="49" stroke="#1E293B" stroke-width="1"/>
  ${leftRowsSvg}

  <!-- Vertical divider -->
  <line x1="440" y1="24" x2="440" y2="212" stroke="#1E293B" stroke-width="1"/>

  <!-- Right panel header -->
  <text x="476" y="38" fill="#22D3EE" font-size="12" font-weight="700" letter-spacing="0.8" class="mono">PROGRAMMING LANGUAGES</text>
  <text x="846" y="38" text-anchor="end" fill="#475569" font-size="11" class="mono">per-repo avg (public)</text>
  <line x1="476" y1="49" x2="846" y2="49" stroke="#1E293B" stroke-width="1"/>
  ${langRowsSvg}
</svg>
`;
}

const user = await fetchStats();
const svg = buildSvg(user);
const outPath = path.resolve("assets/stats-card.svg");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, svg, "utf8");
console.log(`Generated ${outPath}`);
