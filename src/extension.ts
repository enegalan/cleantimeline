import * as vscode from "vscode";
import { getHistoryRootPath, findFolderByResource } from "./historyLocator";
import { deleteFolder, deleteSnapshots, listSnapshots } from "./snapshotService";
import { logError, logInfo, disposeLogger } from "./logger";
import { offerReloadWindow, showConfirmation, showError, showSnapshotPicker, showInfo } from "./ui";

export function activate(context: vscode.ExtensionContext): void {
  const cleanCurrentFile = vscode.commands.registerCommand(
    "cleanTimeline.cleanCurrentFile",
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        showError("No active editor. Open a file to clean its Local History.");
        return;
      }

      const document = editor.document;
      const uriString = document.uri.toString();

      try {
        const historyRoot = getHistoryRootPath();
        logInfo("cleanCurrentFile", `History root resolved to: ${historyRoot}`);

        const match = findFolderByResource(historyRoot, uriString);
        if (!match) {
          showInfo("No Local History entries found for this file.");
          return;
        }

        const confirmed = await showConfirmation("Delete all Local History entries for this file?");
        if (!confirmed) {
          return;
        }

        deleteFolder(match.folderPath);
        showInfo("All Local History entries for this file have been deleted.");
        await offerReloadWindow("Local History was cleaned. Reload the window to ensure the UI reflects the changes.");
      } catch (error) {
        logError("cleanCurrentFile", "Failed to clean Local History for current file.", error);
        showError("Failed to clean Local History for this file. See the CleanTimeline output channel for details.");
      }
    }
  );

  const manageSnapshots = vscode.commands.registerCommand(
    "cleanTimeline.manageSnapshots",
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        showError("No active editor. Open a file to manage its Local History snapshots.");
        return;
      }

      const document = editor.document;
      const uriString = document.uri.toString();

      try {
        const historyRoot = getHistoryRootPath();
        logInfo("manageSnapshots", `History root resolved to: ${historyRoot}`);

        const match = findFolderByResource(historyRoot, uriString);
        if (!match) {
          showInfo("No Local History entries found for this file.");
          return;
        }

        const snapshots = listSnapshots(match.folderPath);
        if (snapshots.length === 0) {
          showInfo("No Local History snapshots found for this file.");
          return;
        }

        const selectedIds = await showSnapshotPicker(snapshots);
        if (!selectedIds || selectedIds.length === 0) {
          return;
        }

        const confirmed = await showConfirmation(
          `Delete ${selectedIds.length} selected Local History snapshot(s) for this file?`
        );
        if (!confirmed) {
          return;
        }

        deleteSnapshots(match.folderPath, selectedIds);
        await offerReloadWindow(
          "Selected Local History snapshots have been deleted. Reload the window to ensure the Local History view is updated."
        );
      } catch (error) {
        logError("manageSnapshots", "Failed to manage Local History snapshots for current file.", error);
        showError("Failed to manage Local History snapshots. See the CleanTimeline output channel for details.");
      }
    }
  );

  context.subscriptions.push(cleanCurrentFile, manageSnapshots);
}

export function deactivate(): void {
  disposeLogger();
}

