Visual View lets agents answer with diagrams and live views. It renders three code-block languages in agent answers:

- `mermaid`: diagrams in Paseo's colors with rounded nodes. Hovering or tapping a flowchart node highlights its edges and neighbours.
- `vega-lite`: charts with hover tooltips and any sliders, dropdowns, or checkboxes the spec binds to its parameters.
- `view`: a small Preact component for calculators, simulators, and scenario switchers. It can draw Vega-Lite charts that redraw as inputs change.

The rest of the answer renders as usual. A Source button on each view shows the code the agent wrote. If a diagram fails to parse, the view shows its source and the error.

## Agent instructions

The plugin adds about 700 tokens of instructions to every agent session on the host, telling agents when to use each block and how to write it. These instructions are sent to the agent's model provider with the rest of the system prompt. Turn them off under the plugin's settings; rendering keeps working. On start the plugin writes a longer template guide to `visual-view/interactive.md` inside the Paseo home directory, and the instructions point agents to that file. Agents over ACP do not receive system instructions, so they draw only when asked. Codex needs version 0.121 or later to receive them.

## Where views run

Each view runs in a sandboxed frame with scripts allowed and no access to Paseo, storage, or the network. The code in a `view` block is written by the agent and executed inside that frame, and so are Vega-Lite expressions. Vega, Vega-Lite, vega-embed, Preact, htm, and Mermaid are bundled with the plugin, so nothing is downloaded. Views run in the desktop and web apps, and on iOS and Android with Paseo app 0.20 or later; older phone apps show the source. Agents also write the key numbers in plain text so the answer still reads on those apps.

Agents that write a `*.vl.json`, `*.view.js`, or `*.mmd` file get the same view in the file-write row, but Paseo folds a finished turn's tool rows, so answers in the message text are the main path.
