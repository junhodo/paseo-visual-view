import type { PluginTimelineTransformerContribution } from "@getpaseo/plugin/client";
import { MAX_SOURCE_CHARS, MESSAGE_KIND, MESSAGE_VERSION, VIEW_KIND, VIEW_VERSION, type ViewData, newFileFromDiff, splitMessage, viewFormat } from "../shared/views";

type ToolCall = Parameters<PluginTimelineTransformerContribution<"tool_call">["transform"]>[0]["item"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** The file a tool call writes in full, or undefined for anything else. */
function writtenFile(item: ToolCall): { path: string; source: string | undefined } | undefined {
  const detail: unknown = item.detail;
  if (!isRecord(detail)) return undefined;
  const path = str(detail.filePath);
  if (!path) return undefined;
  if (detail.type === "write") return { path, source: str(detail.content) };
  if (detail.type === "edit") {
    // A Claude edit that replaces nothing with everything, or a Codex add-file patch.
    const oldString = str(detail.oldString);
    const newString = str(detail.newString);
    if (oldString === "" && newString !== undefined) return { path, source: newString };
    const diff = str(detail.unifiedDiff);
    if (diff) return { path, source: newFileFromDiff(diff) };
    return { path, source: undefined };
  }
  return undefined;
}

export function viewData(item: ToolCall): ViewData | undefined {
  const file = writtenFile(item);
  if (!file) return undefined;
  const format = viewFormat(file.path);
  if (!format) return undefined;
  if (item.status === "running") return { state: "running", path: file.path, format };
  // A failed or canceled write, or one whose content we can't read, keeps Paseo's own row.
  if (item.status !== "completed" || file.source === undefined) return undefined;
  if (file.source.length > MAX_SOURCE_CHARS) return undefined;
  return { state: "ready", path: file.path, format, source: file.source };
}

export function transformView({ item }: { item: ToolCall }) {
  const data = viewData(item);
  return data && { items: [{ type: "plugin" as const, kind: VIEW_KIND, version: VIEW_VERSION, data }] };
}

type AssistantMessage = Parameters<PluginTimelineTransformerContribution<"assistant_message">["transform"]>[0]["item"];

/** An assistant message with ```vega-lite or ```view fences becomes markdown plus live views. */
export function transformMessage({ item }: { item: AssistantMessage }) {
  if (item.text.length > MAX_SOURCE_CHARS) return undefined;
  const data = splitMessage(item.text);
  return data && { items: [{ type: "plugin" as const, kind: MESSAGE_KIND, version: MESSAGE_VERSION, data }] };
}
