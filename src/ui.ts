import * as vscode from "vscode";

export async function showConfirmation(message: string): Promise<boolean> {
  const yes = "Yes";
  const result = await vscode.window.showWarningMessage(message, { modal: true }, yes, "Cancel");
  return result === yes;
}

export interface SnapshotQuickPickItem extends vscode.QuickPickItem {
  id: string;
}

export async function showSnapshotPicker(
  snapshots: {
    id: string;
    label: string;
    description: string;
    detail: string;
  }[]
): Promise<string[] | undefined> {
  if (snapshots.length === 0) {
    return [];
  }

  const items: SnapshotQuickPickItem[] = snapshots.map((snapshot) => {
    return {
      id: snapshot.id,
      label: snapshot.label,
      description: snapshot.description,
      detail: snapshot.detail
    };
  });

  const picked = await vscode.window.showQuickPick(items, {
    canPickMany: true,
    placeHolder: "Select Local History snapshots to delete for the current file"
  });

  if (!picked || picked.length === 0) {
    return [];
  }

  return picked.map((item) => item.id);
}

export function showInfo(message: string): void {
  void vscode.window.showInformationMessage(message);
}

export function showError(message: string): void {
  void vscode.window.showErrorMessage(message);
}

export async function offerReloadWindow(message: string): Promise<void> {
  const reload = "Reload Window";
  const result = await vscode.window.showInformationMessage(message, reload, "Later");
  if (result === reload) {
    await vscode.commands.executeCommand("workbench.action.reloadWindow");
  }
}

