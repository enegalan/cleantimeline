import * as fs from "fs";
import * as path from "path";
import { getHistoryRootPath } from "./historyLocator";

export interface HistoryEntry {
  id: string;
  timestamp: number;
  source?: string;
  file?: string;
}

export interface HistoryEntriesFile {
  resource?: string;
  entries?: HistoryEntry[];
}

export interface SnapshotInfo {
  id: string;
  label: string;
  description: string;
  detail: string;
  filePath: string;
  size: number | null;
}

function isPathInsideRoot(root: string, candidate: string): boolean {
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(candidate);
  return resolvedCandidate === resolvedRoot || resolvedCandidate.startsWith(resolvedRoot + path.sep);
}

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function formatRelativeAge(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;

  if (diffMs < 0) {
    return "in the future";
  }

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) {
    return `${seconds} seconds ago`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes} minutes ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hours ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    return `${days} days ago`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return `${months} months ago`;
  }

  const years = Math.floor(months / 12);
  return `${years} years ago`;
}

export function listSnapshots(folderPath: string): SnapshotInfo[] {
  const entriesJsonPath = path.join(folderPath, "entries.json");

  let parsed: HistoryEntriesFile | undefined;

  try {
    if (!fs.existsSync(entriesJsonPath)) {
      return [];
    }

    const content = fs.readFileSync(entriesJsonPath, "utf8");
    if (!content) {
      return [];
    }

    parsed = JSON.parse(content) as HistoryEntriesFile;
  } catch {
    return [];
  }

  const entries = parsed.entries || [];
  const historyRoot = getHistoryRootPath();

  const snapshots: SnapshotInfo[] = [];

  const sortedEntries = entries.slice().sort((a, b) => b.timestamp - a.timestamp);

  for (const entry of sortedEntries) {
    const labelTimestamp = formatTimestamp(entry.timestamp);
    const relativeAge = formatRelativeAge(entry.timestamp);

    const snapshotFileName = entry.file || entry.id;
    const snapshotFilePath = path.join(folderPath, snapshotFileName);

    let size: number | null = null;
    try {
      const stat = fs.statSync(snapshotFilePath);
      if (stat.isFile()) {
        size = stat.size;
      }
    } catch {
      size = null;
    }

    const sizeText = size === null ? "size unknown" : `${size} bytes`;
    const detailParts = [`${sizeText}`, `file: ${snapshotFileName}`];

    snapshots.push({
      id: entry.id,
      label: labelTimestamp,
      description: relativeAge,
      detail: detailParts.join(" | "),
      filePath: snapshotFilePath,
      size
    });
  }

  return snapshots;
}

export function deleteSnapshots(folderPath: string, ids: string[]): void {
  if (ids.length === 0) {
    return;
  }

  const entriesJsonPath = path.join(folderPath, "entries.json");
  let parsed: HistoryEntriesFile | undefined;

  try {
    if (!fs.existsSync(entriesJsonPath)) {
      return;
    }

    const content = fs.readFileSync(entriesJsonPath, "utf8");
    if (!content) {
      return;
    }

    parsed = JSON.parse(content) as HistoryEntriesFile;
  } catch {
    return;
  }

  const historyRoot = getHistoryRootPath();
  const remainingEntries: HistoryEntry[] = [];

  for (const entry of parsed.entries || []) {
    if (!ids.includes(entry.id)) {
      remainingEntries.push(entry);
      continue;
    }

    const snapshotFileName = entry.file || entry.id;
    const snapshotFilePath = path.join(folderPath, snapshotFileName);

    if (!isPathInsideRoot(historyRoot, snapshotFilePath)) {
      continue;
    }

    try {
      if (fs.existsSync(snapshotFilePath)) {
        fs.unlinkSync(snapshotFilePath);
      }
    } catch {
      // Ignore deletion errors for individual snapshots.
    }
  }

  const updated: HistoryEntriesFile = {
    resource: parsed.resource,
    entries: remainingEntries
  };

  try {
    const tempPath = `${entriesJsonPath}.cleanTimeline.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(updated, null, 2), "utf8");
    fs.renameSync(tempPath, entriesJsonPath);
  } catch {
    // If this fails (for example due to concurrent writes), leave the original file as-is.
  }
}

export function deleteFolder(folderPath: string): void {
  const historyRoot = getHistoryRootPath();

  if (!isPathInsideRoot(historyRoot, folderPath)) {
    return;
  }

  try {
    if (!fs.existsSync(folderPath)) {
      return;
    }

    fs.rmSync(folderPath, { recursive: true, force: true });
  } catch {
    // Ignore folder deletion errors; caller decides how to report issues.
  }
}

