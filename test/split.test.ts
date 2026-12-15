import assert from "node:assert/strict";
import { test } from "node:test";
import { splitMessage } from "../shared/views.ts";

test("plain message stays native", () => {
  assert.equal(splitMessage("hello\n```js\nx\n```\nbye"), undefined);
});

test("mermaid fence becomes a diagram view", () => {
  const out = splitMessage("a\n```mermaid\nflowchart LR\n  x --> y\n```");
  assert.deepEqual(out?.segments[1], { type: "view", format: "diagram", source: "flowchart LR\n  x --> y" });
});

test("vega-lite fence splits markdown around the view", () => {
  const out = splitMessage('intro\n\n```vega-lite\n{"mark":"bar"}\n```\n\nafter');
  assert.deepEqual(out?.segments, [
    { type: "markdown", text: "intro\n" },
    { type: "view", format: "vega-lite", source: '{"mark":"bar"}' },
    { type: "markdown", text: "\nafter" },
  ]);
});

test("view fence with longer marker and a nested ``` line", () => {
  const out = splitMessage("````view\nconst s = `a`;\n```\nfunction App(){}\n````");
  assert.equal(out?.segments[0].type, "view");
  assert.equal((out?.segments[0] as { source: string }).source, "const s = `a`;\n```\nfunction App(){}");
});

test("unclosed fence while streaming is pending", () => {
  const out = splitMessage("text\n```view\nfunction App(");
  assert.deepEqual(out?.segments.map((s) => s.type), ["markdown", "pending"]);
});
