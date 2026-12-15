import { z } from "zod";

export const VIEW_KIND = "view";
export const VIEW_VERSION = 1;

/** Max source size we render inline; larger files fall back to Paseo's own row. */
export const MAX_SOURCE_CHARS = 200_000;

export const VIEW_FORMATS = ["vega-lite", "app", "diagram"] as const;
export type ViewFormat = (typeof VIEW_FORMATS)[number];

const FORMAT_BY_SUFFIX: ReadonlyArray<readonly [string, ViewFormat]> = [
  [".vl.json", "vega-lite"],
  [".view.js", "app"],
  [".mmd", "diagram"],
];

export const viewSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("running"), path: z.string(), format: z.enum(VIEW_FORMATS) }),
  z.object({ state: z.literal("ready"), path: z.string(), format: z.enum(VIEW_FORMATS), source: z.string() }),
]);

export type ViewData = z.output<typeof viewSchema>;

export function viewFormat(filePath: string): ViewFormat | undefined {
  const lower = filePath.toLowerCase();
  return FORMAT_BY_SUFFIX.find(([suffix]) => lower.endsWith(suffix))?.[1];
}

export function baseName(filePath: string): string {
  return filePath.split(/[\\/]/).pop() ?? filePath;
}

/**
 * Codex writes new files through apply_patch, which reaches the timeline as an
 * edit with a unified diff. A diff that only adds lines is a whole new file.
 */
export function newFileFromDiff(diff: string): string | undefined {
  const lines = diff.split("\n");
  const body: string[] = [];
  let inHunk = false;
  for (const line of lines) {
    if (line.startsWith("@@")) {
      inHunk = true;
      continue;
    }
    if (!inHunk || line.startsWith("\\ No newline")) continue;
    if (line.startsWith("+++") || line.startsWith("---")) continue;
    if (line.startsWith("+")) body.push(line.slice(1));
    else if (line.startsWith("-")) return undefined;
    else if (line.length > 0) return undefined;
  }
  return inHunk ? body.join("\n") : undefined;
}

// ---------------------------------------------------------------------------
// Fenced views inside an assistant message: ```vega-lite and ```view blocks.

export const MESSAGE_KIND = "message";
export const MESSAGE_VERSION = 1;

const FENCE_FORMATS: Record<string, ViewFormat> = {
  "vega-lite": "vega-lite",
  vegalite: "vega-lite",
  vl: "vega-lite",
  view: "app",
  "view-js": "app",
  mermaid: "diagram",
};

const segmentSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("markdown"), text: z.string() }),
  z.object({ type: z.literal("view"), format: z.enum(VIEW_FORMATS), source: z.string() }),
  z.object({ type: z.literal("pending"), format: z.enum(VIEW_FORMATS) }),
]);

export const messageSchema = z.object({ segments: z.array(segmentSchema) });
export type MessageSegment = z.output<typeof segmentSchema>;
export type MessageData = z.output<typeof messageSchema>;

const OPEN_FENCE = /^ {0,3}(`{3,}|~{3,})[ \t]*([A-Za-z-]+)[ \t]*$/;

/**
 * Splits a message into markdown and view segments. Returns undefined when the
 * message has no view fence, so Paseo keeps rendering it natively.
 */
export function splitMessage(text: string): MessageData | undefined {
  const lines = text.split("\n");
  const segments: MessageSegment[] = [];
  let markdown: string[] = [];
  let found = false;
  const flush = () => {
    const joined = markdown.join("\n");
    if (joined.trim()) segments.push({ type: "markdown", text: joined });
    markdown = [];
  };
  for (let i = 0; i < lines.length; i += 1) {
    const open = OPEN_FENCE.exec(lines[i]);
    const format = open ? FENCE_FORMATS[open[2].toLowerCase()] : undefined;
    if (!open || !format) {
      markdown.push(lines[i]);
      continue;
    }
    // Markdown fences close with at least as many of the same character.
    const marker = open[1];
    const close = new RegExp(`^ {0,3}${marker[0] === "`" ? "`" : "~"}{${marker.length},}[ \\t]*$`);
    let end = i + 1;
    while (end < lines.length && !close.test(lines[end])) end += 1;
    found = true;
    flush();
    if (end >= lines.length) {
      segments.push({ type: "pending", format });
      break;
    }
    segments.push({ type: "view", format, source: lines.slice(i + 1, end).join("\n") });
    i = end;
  }
  if (!found) return undefined;
  flush();
  return { segments };
}
