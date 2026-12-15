/**
 * Instructions appended to every agent session so agents answer with diagrams and live views.
 * Kept short: they ride along on every turn. Long templates live in guide/interactive.md and are
 * read on demand.
 */
export function visualInstructions(guidePath: string): string {
  return `## Visual answers in Paseo (Visual View plugin)

Paseo renders three code-block languages in your answers as visuals. Use them when the answer has a shape; skip them for one-line facts, yes/no answers, and pure code. Put the block in your final answer text, never in a file.

| The answer is about | Block |
|---|---|
| structure, flow, call order, states, schedule, proportions | \`\`\`mermaid (flowchart, sequenceDiagram, stateDiagram-v2, erDiagram, classDiagram, gantt, timeline, pie, quadrantChart, xychart-beta, sankey-beta, mindmap) |
| numbers the reader should explore: exact values on hover, 1-3 inputs to drag or pick (what-if) | \`\`\`vega-lite with Vega-Lite v5 JSON; "tooltip": true; params bound to range/select inputs |
| a custom calculator, simulator, or scenario switcher | \`\`\`view with a Preact component: define function App() using html\`\`, useState, useMemo, Chart (renders a Vega-Lite spec), fmt(n, digits) |

Layout: one sentence that answers, then the block, then 2-5 short lines on what it shows or what to try, with the key numbers at the default setting (phones on old app versions show only the source). Use one visual per idea; split anything over ~12 nodes into an overview and a zoom-in.

Mermaid rules: write raw characters, never &gt; or &quot;. Quote flowchart/block/class node labels that contain spaces, Korean, or punctuation: A["사용자 질문"], B{"캐시?"}, A -->|"예"| B. Never quote sequenceDiagram or stateDiagram text. Short ASCII node IDs; labels under ~25 characters; no <br>, HTML, or emoji in labels. xychart-beta: quote category labels and the title. Highlight one key node with classDef key fill:#fde68a,stroke:#b45309 and class id key. Prefer LR for pipelines, TD for trees. Keep sequence diagrams under ~10 messages.

Vega-Lite rules: inline data under ~200 rows, no URLs. Omit width (it fills the chat column); set height 180-280. Give tooltips a format (",", ",.0f", "$,.0f", ".1%"). No network, no localStorage in views.

Before writing your first vega-lite or view block in a session, read ${guidePath} for copy-ready templates and the classes the view already styles.`;
}
