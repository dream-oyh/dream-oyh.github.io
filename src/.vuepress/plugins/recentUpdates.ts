import { execFileSync } from "node:child_process";
import nodePath from "node:path";
import type { App, Plugin } from "vuepress";

export interface RecentUpdateItem {
  title: string;
  path: string;
  icon: string;
  date: string;
  timestamp: number;
}

export interface RecentUpdatesOptions {
  /**
   * Maximum number of items written to the temp data module.
   * Components can slice fewer items via props.
   */
  maxItems?: number;
  /**
   * Timezone used when formatting YYYY-MM-DD dates.
   */
  timeZone?: string;
  /**
   * Exact route paths to exclude (e.g. encrypted pages).
   */
  excludePaths?: string[];
  /**
   * Route path prefixes to exclude.
   */
  excludePrefixes?: string[];
  /**
   * Git ref to inspect (defaults to HEAD, i.e. the currently checked-out branch).
   */
  gitRef?: string;
}

const DEFAULT_EXCLUDE_PATHS = [
  "/",
  "/404.html",
  "/articles/diary.html",
  "/articles/CSU.html",
];

const DEFAULT_EXCLUDE_PREFIXES = [
  "/article/",
  "/category/",
  "/tag/",
  "/star/",
  "/timeline/",
];

const toPosixPath = (filePath: string): string => filePath.replace(/\\/g, "/");

const formatDate = (timestampMs: number, timeZone: string): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestampMs));

const parseFrontmatterDate = (value: unknown): number | null => {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.getTime();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
};

/**
 * Collect the latest Git commit timestamp (ms) for every file under sourceDir
 * using a single `git log` invocation. Keys are paths relative to the repo root.
 */
const collectGitUpdatedTimes = (
  sourceDir: string,
  gitRef: string,
): { repoRoot: string; map: Map<string, number> } | null => {
  try {
    const repoRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: sourceDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    const relSource = toPosixPath(nodePath.relative(repoRoot, sourceDir)) || ".";
    const stdout = execFileSync(
      "git",
      [
        "-c",
        "core.quotepath=false",
        "log",
        gitRef,
        "--name-only",
        "--format=COMMIT:%ct",
        "--",
        relSource,
      ],
      {
        cwd: repoRoot,
        encoding: "utf8",
        maxBuffer: 20 * 1024 * 1024,
        stdio: ["ignore", "pipe", "ignore"],
      },
    );

    const map = new Map<string, number>();
    let currentTimestampMs = 0;

    for (const rawLine of stdout.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;

      if (line.startsWith("COMMIT:")) {
        const seconds = Number(line.slice("COMMIT:".length));
        currentTimestampMs = Number.isFinite(seconds) ? seconds * 1000 : 0;
        continue;
      }

      if (!currentTimestampMs) continue;

      // git log outputs newest commits first, so keep the first timestamp seen
      const normalized = toPosixPath(line);
      if (!map.has(normalized)) {
        map.set(normalized, currentTimestampMs);
      }
    }

    return { repoRoot, map };
  } catch (err) {
    console.warn("[recent-updates-plugin] Failed to read git history:", err);
    return null;
  }
};

const generateRecentUpdates = async (
  app: App,
  options: Required<RecentUpdatesOptions>,
): Promise<void> => {
  const sourceDir = app.dir.source();
  const gitResult = collectGitUpdatedTimes(sourceDir, options.gitRef);
  const excludePathSet = new Set(options.excludePaths);

  const items: RecentUpdateItem[] = [];

  for (const page of app.pages) {
    const { frontmatter, filePath, filePathRelative, path, title } = page;

    if (!filePathRelative || !title?.trim()) continue;
    if (frontmatter.home === true) continue;
    if (frontmatter.article === false) continue;
    if (frontmatter.layout === "NotFound") continue;
    if (excludePathSet.has(path)) continue;
    if (options.excludePrefixes.some((prefix) => path.startsWith(prefix))) continue;

    let gitTimestamp: number | undefined;
    if (gitResult && filePath) {
      const relToRepo = toPosixPath(nodePath.relative(gitResult.repoRoot, filePath));
      gitTimestamp = gitResult.map.get(relToRepo);
    }

    const gitData = (page.data as { git?: { updatedTime?: number } }).git;
    const timestamp =
      gitTimestamp ??
      gitData?.updatedTime ??
      parseFrontmatterDate(frontmatter.date);

    if (!timestamp) continue;

    const icon = typeof frontmatter.icon === "string" ? frontmatter.icon : "";

    items.push({
      title: title.trim(),
      path,
      icon,
      date: formatDate(timestamp, options.timeZone),
      timestamp,
    });
  }

  items.sort((a, b) => b.timestamp - a.timestamp || a.title.localeCompare(b.title));

  const trimmed = items.slice(0, options.maxItems);

  await app.writeTemp(
    "recent-updates.js",
    `export const recentUpdates = ${JSON.stringify(trimmed, null, 2)};\n`,
  );
};

export const recentUpdatesPlugin = (options: RecentUpdatesOptions = {}): Plugin => {
  const resolved: Required<RecentUpdatesOptions> = {
    maxItems: options.maxItems ?? 15,
    timeZone: options.timeZone ?? "Asia/Shanghai",
    excludePaths: options.excludePaths ?? DEFAULT_EXCLUDE_PATHS,
    excludePrefixes: options.excludePrefixes ?? DEFAULT_EXCLUDE_PREFIXES,
    gitRef: options.gitRef ?? "HEAD",
  };

  return {
    name: "recent-updates-plugin",
    onPrepared: async (app) => {
      await generateRecentUpdates(app, resolved);
    },
  };
};
