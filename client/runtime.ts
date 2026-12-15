import type { ViewFormat } from "../shared/views";
import { MERMAID_SCRIPTS, VENDOR_SCRIPTS } from "./vendor.generated";

/** Message namespace the iframe uses to talk to the plugin. */
export const MESSAGE_SOURCE = "paseo-visual-view";

export interface RuntimeTheme {
  background: string;
  foreground: string;
  muted: string;
  border: string;
  surface: string;
  accent: string;
  dark: boolean;
}

/** JSON that is safe to place inside an inline <script>. */
function inlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(new RegExp(String.fromCharCode(0x2028), "g"), "\\u2028")
    .replace(new RegExp(String.fromCharCode(0x2029), "g"), "\\u2029");
}

const BASE_CSS = `
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:transparent;color:var(--fg);
  font:14px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard",system-ui,sans-serif}
#root{padding:12px 4px}
h1,h2,h3{margin:0 0 8px;line-height:1.3} h1{font-size:18px} h2{font-size:16px} h3{font-size:14px}
p{margin:0 0 8px} .muted{color:var(--muted)}
.row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
.card{border:1px solid var(--border);border-radius:10px;padding:12px;background:var(--surface)}
.stat{font-size:22px;font-weight:650;font-variant-numeric:tabular-nums}
.label{font-size:12px;color:var(--muted)}
.good{color:#16a34a} .bad{color:#dc2626} .warn{color:#d97706}
label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted);min-width:160px}
label b{color:var(--fg);font-size:14px;font-variant-numeric:tabular-nums}
input[type=range]{width:100%;accent-color:var(--accent)}
input[type=number],select,input[type=text]{font:inherit;color:var(--fg);background:var(--surface);
  border:1px solid var(--border);border-radius:6px;padding:4px 8px}
button{font:inherit;color:var(--fg);background:var(--surface);border:1px solid var(--border);
  border-radius:6px;padding:4px 10px;cursor:pointer}
button.on{background:var(--accent);border-color:var(--accent);color:#fff}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--border)} th{color:var(--muted);font-weight:600}
.vega-embed{width:100%;display:block!important} .vega-embed .vega-bindings{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:8px}
.vega-bind{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted)}
.vega-bind input[type=range]{width:160px}
.pvv-error{white-space:pre-wrap;color:#dc2626;font:12px/1.5 ui-monospace,Menlo,monospace}
.pvv-diagram svg{display:block;margin:0 auto;max-width:100%;height:auto}
.pvv-diagram svg[aria-roledescription=pie]{max-height:300px;width:auto}
.pvv-diagram .node rect,.pvv-diagram .node polygon,.pvv-diagram .node circle,.pvv-diagram .node path{transition:opacity .15s,stroke .15s}
.pvv-diagram .node rect,.pvv-diagram rect.actor{rx:10px;ry:10px}
.pvv-diagram .node{cursor:pointer}
.pvv-diagram .flowchart-link,.pvv-diagram .edgePaths path{transition:opacity .15s,stroke .15s,stroke-width .15s}
.pvv-diagram.pvv-dim .node:not(.pvv-hot){opacity:.28}
.pvv-diagram.pvv-dim .flowchart-link:not(.pvv-hot),.pvv-diagram.pvv-dim .edgePaths path:not(.pvv-hot){opacity:.15}
.pvv-diagram .pvv-hot.flowchart-link,.pvv-diagram .edgePaths path.pvv-hot{stroke:var(--accent)!important;stroke-width:2.4px!important}
.pvv-diagram .node.pvv-hot rect,.pvv-diagram .node.pvv-hot polygon,.pvv-diagram .node.pvv-hot circle{stroke:var(--accent)!important;stroke-width:2px!important}
.pvv-diagram-src{white-space:pre-wrap;font:12px/1.5 ui-monospace,Menlo,monospace;color:var(--muted);background:var(--surface);border-radius:8px;padding:10px;margin:0}
`;

// Runs inside the sandboxed iframe. Reports size and errors to the parent.
const BOOT = `
(function(){
  var P = window.__PVV__;
  function post(msg){ msg.source = ${JSON.stringify(MESSAGE_SOURCE)}; msg.id = P.id; parent.postMessage(msg, "*"); }
  function size(){ var r = document.getElementById("root"); post({ type: "size", height: Math.ceil(r.getBoundingClientRect().height) + 4 }); }
  function fail(e){
    var text = String(e && (e.stack || e.message) || e);
    var root = document.getElementById("root");
    root.innerHTML = ""; var pre = document.createElement("pre"); pre.className = "pvv-error"; pre.textContent = text; root.appendChild(pre);
    post({ type: "error", message: text }); size();
  }
  window.addEventListener("error", function(ev){ fail(ev.error || ev.message); });
  window.addEventListener("unhandledrejection", function(ev){ fail(ev.reason); });
  new ResizeObserver(size).observe(document.getElementById("root"));

  var T = P.theme;
  var vegaConfig = {
    background: null, font: "inherit",
    view: { stroke: null },
    axis: { labelColor: T.muted, titleColor: T.foreground, gridColor: T.border, domainColor: T.border, tickColor: T.border, labelFontSize: 11, titleFontSize: 12 },
    legend: { labelColor: T.foreground, titleColor: T.foreground },
    title: { color: T.foreground, fontSize: 14, anchor: "start" },
    header: { labelColor: T.foreground, titleColor: T.foreground },
    range: { category: ["#3b82f6","#f97316","#10b981","#a855f7","#ef4444","#14b8a6","#eab308","#64748b"] },
    mark: { color: T.accent }
  };
  function fitWidth(spec){
    var composite = spec.facet || spec.hconcat || spec.vconcat || spec.concat || spec.repeat;
    if (!composite && spec.width === undefined) spec.width = "container";
    if (spec.autosize === undefined && spec.width === "container") spec.autosize = { type: "fit-x", contains: "padding" };
    return spec;
  }
  function embed(el, spec){
    return vegaEmbed(el, fitWidth(JSON.parse(JSON.stringify(spec))), {
      actions: false, renderer: "svg", config: vegaConfig,
      tooltip: { theme: T.dark ? "dark" : "light" }
    }).then(function(r){ size(); return r; });
  }
  window.__pvvEmbed = embed;

  // ---- mermaid diagrams -------------------------------------------------
  function mix(a, b, t){
    function rgb(h){ h = h.replace("#",""); if (h.length === 3) h = h.split("").map(function(c){ return c + c; }).join(""); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    try { var x = rgb(a), y = rgb(b); return "#" + x.map(function(v, i){ return Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0"); }).join(""); } catch (e) { return a; }
  }
  function renderDiagram(root){
    var node = mix(T.background, T.accent, T.dark ? 0.16 : 0.07);
    var nodeBorder = mix(T.background, T.accent, T.dark ? 0.55 : 0.38);
    var soft = mix(T.background, T.foreground, T.dark ? 0.08 : 0.04);
    mermaid.initialize({
      startOnLoad: false, securityLevel: "strict", theme: "base",
      fontFamily: "-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Pretendard',system-ui,sans-serif",
      themeVariables: {
        darkMode: T.dark, background: T.background, fontSize: "14px",
        primaryColor: node, primaryBorderColor: nodeBorder, primaryTextColor: T.foreground,
        secondaryColor: soft, secondaryBorderColor: T.border, secondaryTextColor: T.foreground,
        tertiaryColor: soft, tertiaryBorderColor: T.border, tertiaryTextColor: T.foreground,
        lineColor: mix(T.background, T.foreground, 0.45), textColor: T.foreground,
        mainBkg: node, nodeBorder: nodeBorder, clusterBkg: soft, clusterBorder: T.border,
        edgeLabelBackground: T.background, titleColor: T.foreground,
        actorBkg: node, actorBorder: nodeBorder, actorTextColor: T.foreground, actorLineColor: T.border,
        signalColor: T.foreground, signalTextColor: T.foreground, labelBoxBkgColor: soft, labelBoxBorderColor: T.border,
        labelTextColor: T.foreground, loopTextColor: T.foreground, activationBkgColor: soft, activationBorderColor: nodeBorder,
        noteBkgColor: mix(T.background, "#f59e0b", T.dark ? 0.18 : 0.12), noteBorderColor: mix(T.background, "#f59e0b", 0.5), noteTextColor: T.foreground,
        pie1: "#3b82f6", pie2: "#f97316", pie3: "#10b981", pie4: "#a855f7", pie5: "#ef4444", pie6: "#14b8a6", pie7: "#eab308",
        pieStrokeColor: T.background, pieOuterStrokeColor: T.background, pieTitleTextColor: T.foreground, pieSectionTextColor: "#ffffff", pieLegendTextColor: T.foreground,
        quadrant1Fill: soft, quadrant2Fill: node, quadrant3Fill: soft, quadrant4Fill: soft,
        quadrantPointFill: T.accent, quadrantTitleFill: T.foreground, quadrantXAxisTextFill: T.muted, quadrantYAxisTextFill: T.muted,
        xyChart: { plotColorPalette: "#3b82f6,#f97316,#10b981,#a855f7", titleColor: T.foreground, xAxisLabelColor: T.muted, yAxisLabelColor: T.muted, xAxisLineColor: T.border, yAxisLineColor: T.border, xAxisTitleColor: T.foreground, yAxisTitleColor: T.foreground, backgroundColor: "transparent" }
      },
      flowchart: { curve: "basis", padding: 14, nodeSpacing: 36, rankSpacing: 46, htmlLabels: true, useMaxWidth: true },
      sequence: { useMaxWidth: true, mirrorActors: false, actorMargin: 56, boxMargin: 8, messageMargin: 32 },
      state: { useMaxWidth: true }, er: { useMaxWidth: true }, gantt: { useMaxWidth: true },
      pie: { useMaxWidth: false, textPosition: 0.7 }, quadrantChart: { useMaxWidth: false, chartWidth: 460, chartHeight: 360 }
    });
    var box = document.createElement("div"); box.className = "pvv-diagram"; root.appendChild(box);
    mermaid.render("pvv" + String(P.id).replace(/[^A-Za-z0-9]/g, ""), P.source).then(function(out){
      box.innerHTML = out.svg;
      if (out.bindFunctions) out.bindFunctions(box);
      wireHighlight(box);
      size();
    }).catch(function(e){
      // A diagram that doesn't parse still shows its source, like Paseo's own renderer.
      box.innerHTML = "";
      var pre = document.createElement("pre"); pre.className = "pvv-diagram-src"; pre.textContent = P.source; box.appendChild(pre);
      var err = document.createElement("div"); err.className = "pvv-error"; err.textContent = String(e && e.message || e).split("\\n")[0]; box.appendChild(err);
      post({ type: "error", message: String(e && e.message || e) }); size();
    });
  }
  // Hover (or tap) a flowchart node: keep it, its edges, and its neighbours lit; dim the rest.
  function wireHighlight(box){
    var svg = box.querySelector("svg"); if (!svg) return;
    var nodes = Array.prototype.slice.call(svg.querySelectorAll("g.node"));
    var idOf = function(n){ var d = n.getAttribute("data-id"); if (d) return d; var m = /flowchart-(.+)-\\d+$/.exec(n.id || ""); return m ? m[1] : null; };
    var known = {}; nodes.forEach(function(n){ var k = idOf(n); if (k) known[k] = n; });
    var edges = Array.prototype.slice.call(svg.querySelectorAll("path.flowchart-link, .edgePaths path"));
    var ends = edges.map(function(e){
      var raw = e.getAttribute("data-id") || e.id || "";
      var m = /^L[_-](.+)[_-]\\d+$/.exec(raw.replace(/^.*?(L[_-])/, "$1")); if (!m) return null;
      var body = m[1], parts = body.split(/[_-]/);
      for (var i = 1; i < parts.length; i += 1) {
        var a = body.slice(0, parts.slice(0, i).join("_").length), b = body.slice(a.length + 1);
        if (known[a] && known[b]) return [a, b];
      }
      return null;
    });
    if (!nodes.length) return;
    var active = null;
    function clear(){ active = null; box.classList.remove("pvv-dim"); box.querySelectorAll(".pvv-hot").forEach(function(x){ x.classList.remove("pvv-hot"); }); }
    function light(key){
      clear(); active = key; box.classList.add("pvv-dim"); known[key].classList.add("pvv-hot");
      edges.forEach(function(e, i){ var p = ends[i]; if (p && (p[0] === key || p[1] === key)) { e.classList.add("pvv-hot"); known[p[0]].classList.add("pvv-hot"); known[p[1]].classList.add("pvv-hot"); } });
    }
    Object.keys(known).forEach(function(key){
      var n = known[key];
      n.addEventListener("mouseenter", function(){ light(key); });
      n.addEventListener("mouseleave", function(){ clear(); });
      n.addEventListener("click", function(ev){ ev.stopPropagation(); if (active === key) clear(); else light(key); });
    });
    svg.addEventListener("click", clear);
  }

  try {
    var root = document.getElementById("root");
    if (P.format === "vega-lite") {
      var spec = JSON.parse(P.source);
      embed(root, spec).catch(fail);
    } else if (P.format === "diagram") {
      renderDiagram(root);
    } else {
      var h = preact.h, html = htm.bind(h);
      var hooks = preactHooks;
      function Chart(props){
        var ref = hooks.useRef(null);
        var key = JSON.stringify(props.spec);
        hooks.useEffect(function(){
          var result = null, alive = true;
          embed(ref.current, props.spec).then(function(r){ if (alive) result = r; else r.finalize(); }).catch(fail);
          return function(){ alive = false; if (result) result.finalize(); };
        }, [key]);
        return h("div", { ref: ref, style: props.style });
      }
      function fmt(n, digits){
        if (typeof n !== "number" || !isFinite(n)) return String(n);
        return n.toLocaleString("ko-KR", { maximumFractionDigits: digits === undefined ? 1 : digits });
      }
      var factory = new Function("html","h","useState","useMemo","useEffect","useRef","useCallback","Chart","fmt",
        P.source + "\\n;return typeof App !== 'undefined' ? App : undefined;");
      var App = factory(html, h, hooks.useState, hooks.useMemo, hooks.useEffect, hooks.useRef, hooks.useCallback, Chart, fmt);
      if (typeof App !== "function") throw new Error("view.js must define function App()");
      preact.render(h(App, null), root);
    }
    setTimeout(size, 50);
  } catch (e) { fail(e); }
})();
`;

export interface ViewDocumentInput {
  id: string;
  format: ViewFormat;
  source: string;
  theme: RuntimeTheme;
}

/** Style, runtime scripts, and mount point, without the html/head/body wrapper. */
export function buildViewFragment(input: ViewDocumentInput): string {
  const { theme } = input;
  const vars = `:root{--bg:${theme.background};--fg:${theme.foreground};--muted:${theme.muted};--border:${theme.border};--surface:${theme.surface};--accent:${theme.accent};color-scheme:${theme.dark ? "dark" : "light"}}`;
  const params = inlineJson({ id: input.id, format: input.format, source: input.source, theme });
  const scripts = input.format === "diagram" ? MERMAID_SCRIPTS : VENDOR_SCRIPTS;
  return `<style>${vars}${BASE_CSS}</style>
${scripts}
<div id="root"></div>
<script>window.__PVV__ = ${params};</script>
<script>${BOOT}</script>`;
}

/** A full document for an iframe srcdoc. */
export function buildViewDocument(input: ViewDocumentInput): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${buildViewFragment(input)}</body></html>`;
}
