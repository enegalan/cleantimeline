import * as fs from "fs";
import * as os from "os";
import * as path from "path";

export interface HistoryFolderMatch {
  folderPath: string;
}

export function getHistoryRootPath(): string {
  const homeDir = os.homedir();
  const platform = os.platform();

  if (platform === "darwin") {
    return path.join(homeDir, "Library", "Application Support", "Code", "User", "History");
  }

  if (platform === "win32") {
    const appData = process.env.APPDATA || path.join(homeDir, "AppData", "Roaming");
    return path.join(appData, "Code", "User", "History");
  }

  // Default to Linux-style path.
  return path.join(homeDir, ".config", "Code", "User", "History");
}

export function findFolderByResource(
  historyRoot: string,
  resourceUri: string
): HistoryFolderMatch | undefined {
  const resolvedRoot = path.resolve(historyRoot);

  if (!fs.existsSync(resolvedRoot)) {
    return undefined;
  }

  const entries = fs.readdirSync(resolvedRoot, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const folderPath = path.join(resolvedRoot, entry.name);
    const entriesJsonPath = path.join(folderPath, "entries.json");

    try {
      if (!fs.existsSync(entriesJsonPath)) {
        continue;
      }

      const content = fs.readFileSync(entriesJsonPath, "utf8");
      if (!content) {
        continue;
      }

      const parsed = JSON.parse(content) as {
        resource?: string;
      };

      if (parsed.resource === resourceUri) {
        const resolvedFolder = path.resolve(folderPath);
        if (resolvedFolder.startsWith(resolvedRoot + path.sep)) {
          return {
            folderPath: resolvedFolder
          };
        }
      }
    } catch {
      // Ignore folders with unreadable or malformed entries.json.
      continue;
    }
  }

  return undefined;
}

