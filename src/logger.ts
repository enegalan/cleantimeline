import * as vscode from "vscode";

let outputChannel: vscode.OutputChannel | undefined;

function getChannel(): vscode.OutputChannel {
  if (!outputChannel) {
    outputChannel = vscode.window.createOutputChannel("CleanTimeline");
  }
  return outputChannel;
}

function formatMessage(level: string, context: string, message: string): string {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level}] [${context}] ${message}`;
}

export function logInfo(context: string, message: string): void {
  getChannel().appendLine(formatMessage("INFO", context, message));
}

export function logWarning(context: string, message: string): void {
  getChannel().appendLine(formatMessage("WARN", context, message));
}

export function logError(context: string, message: string, error?: unknown): void {
  const base = formatMessage("ERROR", context, message);
  if (error instanceof Error) {
    getChannel().appendLine(`${base} - ${error.message}`);
  } else if (typeof error === "string") {
    getChannel().appendLine(`${base} - ${error}`);
  } else if (error !== undefined) {
    try {
      getChannel().appendLine(`${base} - ${JSON.stringify(error)}`);
    } catch {
      getChannel().appendLine(base);
    }
  } else {
    getChannel().appendLine(base);
  }
}

export function disposeLogger(): void {
  if (outputChannel) {
    outputChannel.dispose();
    outputChannel = undefined;
  }
}

