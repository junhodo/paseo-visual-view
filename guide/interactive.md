# Interactive views: templates and runtime contract

Write these as fenced code blocks in your answer: ` ```vega-lite ` for A and ` ```view ` for B. Both render inside a sandboxed iframe that already loads Vega 5, Vega-Lite 5, vega-embed 6, Preact 10, and htm 3. Colors, fonts, and widths follow the Paseo theme. Do not add `<script>` tags, CDN links, or styling boilerplate.

## A. ` ```vega-lite `: Vega-Lite spec

Plain Vega-Lite v5 JSON. The runtime adds:
- `width: "container"` when you omit `width` (single views), so the chart fills the chat column. Set `height` (180-280 works well).
- Theme colors, transparent background, and the tooltip handler.

### Hover values

```json
{
  "data": {"values": [{"month": "1월", "users": 120}, {"month": "2월", "users": 180}]},
  "mark": {"type": "bar", "tooltip": true},
  "encoding": {
    "x": {"field": "month", "type": "ordinal", "sort": null, "title": null},
    "y": {"field": "users", "type": "quantitative", "title": "가입자"},
    "tooltip": [{"field": "month", "title": "월"}, {"field": "users", "title": "가입자", "format": ","}]
  },
  "height": 220
}
```

Give tooltips a `format` (`","`, `",.0f"`, `".1%"`); unformatted floats show 10 digits.

### Slider / dropdown that changes the chart (what-if)

Bind a `param` to an input, then use it in `transform` expressions:

```json
{
  "title": "월 구독료에 따른 12개월 매출",
  "params": [
    {"name": "price", "value": 20, "bind": {"input": "range", "min": 5, "max": 50, "step": 1, "name": "월 구독료($) "}},
    {"name": "growth", "value": 0.08, "bind": {"input": "select", "options": [0.04, 0.08, 0.12], "labels": ["보수", "기본", "공격"], "name": "성장 시나리오 "}}
  ],
  "data": {"sequence": {"start": 1, "stop": 13, "as": "month"}},
  "transform": [
    {"calculate": "round(1000 * pow(1 + growth, datum.month) * (30 / (price + 10)))", "as": "users"},
    {"calculate": "datum.users * price", "as": "revenue"}
  ],
  "mark": {"type": "bar", "tooltip": true},
  "encoding": {
    "x": {"field": "month", "type": "ordinal", "title": "월"},
    "y": {"field": "revenue", "type": "quantitative", "title": "매출($)"},
    "tooltip": [{"field": "month", "title": "월"}, {"field": "users", "title": "사용자", "format": ","}, {"field": "revenue", "title": "매출", "format": "$,.0f"}]
  },
  "height": 240
}
```

Input types: `range`, `select` (with `options` / `labels`), `radio`, `checkbox`. Put a trailing space in `name` so the label doesn't touch the control.

### Click a legend to highlight a series

```json
"params": [{"name": "pick", "select": {"type": "point", "fields": ["series"]}, "bind": "legend"}],
"encoding": {"opacity": {"condition": {"param": "pick", "value": 1}, "value": 0.15}}
```

### Drag to zoom on a time series

```json
"params": [{"name": "zoom", "select": "interval", "bind": "scales"}]
```

## B. ` ```view `: Preact app

Define `function App()` and return htm markup. No imports, no `export`. These names are in scope:

| Name | What it is |
|---|---|
| `html` | htm tagged template bound to Preact (`` html`<div>${x}</div>` ``) |
| `useState`, `useMemo`, `useEffect`, `useRef`, `useCallback` | Preact hooks |
| `Chart` | `` html`<${Chart} spec=${vegaLiteSpec} />` `` renders a Vega-Lite spec and redraws when the spec changes |
| `fmt(n, digits = 1)` | Korean-locale number formatting (`fmt(3105.8, 0)` → `3,106`) |
| `h` | Preact `h`, rarely needed |

Pre-styled classes and elements:
- Layout: `.row` (flex, wraps), `.grid` (auto-fit cards), `.card`, `.muted`, `.label`, `.stat` (big number)
- Status colors: `.good`, `.bad`, `.warn`
- `<label>Text <b>${value}</b><input type="range" .../></label>` gives a labeled slider with the value in bold
- `button` and `button.on` for toggles; `table` / `th` / `td` are styled

Template (compound growth what-if):

```js
function App() {
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);
  const rows = useMemo(
    () => Array.from({ length: years + 1 }, (_, y) => ({ year: y, value: 1000 * Math.pow(1 + rate / 100, y) })),
    [rate, years],
  );
  const last = rows[rows.length - 1].value;
  return html`
    <div class="row">
      <label>연 수익률 <b>${rate}%</b><input type="range" min="0" max="15" value=${rate} onInput=${(e) => setRate(+e.target.value)} /></label>
      <label>기간 <b>${years}년</b><input type="range" min="1" max="30" value=${years} onInput=${(e) => setYears(+e.target.value)} /></label>
      <div class="card"><div class="label">최종 금액</div><div class="stat">${fmt(last, 0)}만원</div></div>
    </div>
    <${Chart} spec=${{
      data: { values: rows },
      mark: { type: "area", line: true, tooltip: true },
      encoding: {
        x: { field: "year", type: "quantitative", title: "년" },
        y: { field: "value", type: "quantitative", title: "금액(만원)" },
        tooltip: [{ field: "year", title: "년" }, { field: "value", title: "금액", format: ",.0f" }],
      },
      height: 220,
    }} />`;
}
```

Scenario switcher pattern: keep the scenario in `useState`, render `button` elements with `class=${s === cur ? "on" : ""}`, and derive everything else with `useMemo`.

## Errors

A spec or script error shows red text inside the view and a "View error" line under it. If the user reports it, send a corrected block in your next answer.

## Fallback: file writes

The plugin also renders a Write of a `<name>.vl.json`, `<name>.view.js`, or `<name>.mmd` file (full content). Use this only when you cannot put the block in the answer, for example from a tool-driven agent. The view lands in the folded part of the turn.
