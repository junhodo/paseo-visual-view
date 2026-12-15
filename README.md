# Visual View for Paseo

Agents in [Paseo](https://paseo.sh) answer with diagrams and live views instead of walls of text.

<p align="center">
  <img src="assets/demo.gif" width="900" alt="Typing a question in Paseo, the agent answering with an architecture diagram and a latency simulator, then dragging its sliders until the database saturates">
</p>
<p align="center"><a href="assets/demo.mp4">Watch the full-quality video</a> · A real Paseo session with Claude Opus 5.5. The 2-minute generation wait is sped up 23x; typing and interaction play at 1.5–2x.</p>

- ` ```mermaid ` blocks render as clean diagrams in Paseo's theme. Hover or tap a node to highlight its edges.
- ` ```vega-lite ` blocks render as charts with hover tooltips, sliders, and dropdowns.
- ` ```view ` blocks run a small Preact app: calculators, simulators, scenario switchers.

The plugin also adds short instructions to every agent session, so agents pick the right visual on their own.

## Install

```bash
paseo plugin add git:junhodo/paseo-visual-view
```

Requires Paseo 0.17.4 or later. Views run in the desktop and web apps, and on iOS and Android with app 0.20 or later.

## What agents write

````markdown
Revenue at each price, 12 months out:

```vega-lite
{
  "params": [{"name": "price", "value": 20, "bind": {"input": "range", "min": 5, "max": 50, "name": "Price "}}],
  "data": {"sequence": {"start": 1, "stop": 13, "as": "month"}},
  "transform": [{"calculate": "datum.month * price * 40", "as": "revenue"}],
  "mark": {"type": "bar", "tooltip": true},
  "encoding": {
    "x": {"field": "month", "type": "ordinal"},
    "y": {"field": "revenue", "type": "quantitative"}
  }
}
```
````

`guide/interactive.md` has the full template set agents read before writing a view.

## Settings

**Settings → Plugins → Visual View → Teach agents to answer with visuals** turns the instructions on or off. Rendering stays on either way.

## How it works

- A client timeline transformer splits assistant messages at ` ```mermaid `, ` ```vega-lite `, and ` ```view ` fences. Markdown renders with Paseo's own component; each fence renders in a sandboxed frame (an `iframe` with `allow-scripts` on web, `HtmlFrame` on iOS and Android).
- Writes of `*.vl.json`, `*.view.js`, and `*.mmd` files render the same way.
- The server adds instructions through the `agent.open.before` hook and writes `guide/interactive.md` to `$PASEO_HOME/visual-view/interactive.md` so agents can read it.
- Vega, Vega-Lite, vega-embed, Preact, htm, and Mermaid are vendored, so views load without network access. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Development

```bash
npm install            # dev dependencies for type checking only
npm run typecheck
npm test
paseo plugin add .     # install from this directory
paseo plugin reload paseo-visual-view
```

After changing a vendored library version, update `scripts/fetch-vendor.mjs` and run:

```bash
node scripts/fetch-vendor.mjs   # downloads and checks SHA-256
npm run build                   # regenerates client/vendor.generated.ts and server/guide.generated.ts
```

## License

MIT. Bundled libraries keep their own licenses; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
