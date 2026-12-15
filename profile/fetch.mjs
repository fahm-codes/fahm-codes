import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const configPath = resolve(__dirname, "config.json");
const outPath = resolve(__dirname, "data", "github.json");

const QUERY = `
query($login: String!, $cursor: String) {
  user(login: $login) {
    followers {
      totalCount
    }
    pullRequests(states: [OPEN, CLOSED, MERGED]) {
      totalCount
    }
    issues(states: [OPEN, CLOSED]) {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(
      first: 100
      after: $cursor
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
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
  }
}
`;

async function graphql(token, query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "fahm-codes-profile-cards",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("No GITHUB_TOKEN found; skipping GitHub API fetch.");
    return;
  }

  const config = JSON.parse(await readFile(configPath, "utf8"));
  const login = config.username;

  let cursor = null;
  let user = null;
  const repoNodes = [];

  do {
    const data = await graphql(token, QUERY, { login, cursor });
    if (!data?.user) {
      throw new Error(`GitHub user "${login}" not found.`);
    }
    user = data.user;
    repoNodes.push(...(user.repositories.nodes || []));
    const pageInfo = user.repositories.pageInfo;
    cursor = pageInfo?.hasNextPage ? pageInfo.endCursor : null;
  } while (cursor);

  let stars = 0;
  const langMap = new Map();

  for (const repo of repoNodes) {
    stars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name || !edge.size) continue;
      const existing = langMap.get(name) || { name, size: 0, color: edge.node.color || "#10B981" };
      existing.size += edge.size;
      langMap.set(name, existing);
    }
  }

  const totalLangSize = Array.from(langMap.values()).reduce((sum, l) => sum + l.size, 0);
  const languages = Array.from(langMap.values())
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      ...l,
      pct: totalLangSize > 0 ? Number(((l.size / totalLangSize) * 100).toFixed(2)) : 0,
    }));

  const cc = user.contributionsCollection;
  const payload = {
    fetchedAt: new Date().toISOString(),
    username: login,
    followers: user.followers?.totalCount ?? 0,
    stats: {
      commits: cc?.totalCommitContributions ?? 0,
      prs: Math.max(user.pullRequests?.totalCount ?? 0, cc?.totalPullRequestContributions ?? 0),
      issues: Math.max(user.issues?.totalCount ?? 0, cc?.totalIssueContributions ?? 0),
      stars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
    },
    contributions: {
      total: cc?.contributionCalendar?.totalContributions ?? 0,
      weeks: cc?.contributionCalendar?.weeks ?? [],
    },
    languages,
  };

  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Saved GitHub data for ${login} to ${resolve(rootDir, "profile/data/github.json")}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
