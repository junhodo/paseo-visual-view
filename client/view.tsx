import type { PluginTimelineItemProps } from "@getpaseo/plugin/client";
import * as PaseoUI from "@getpaseo/plugin/client/ui";
import { Icon, Markdown, ScrollView } from "@getpaseo/plugin/client/ui";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { baseName, type MessageData, type ViewData } from "../shared/views";
import { MESSAGE_SOURCE, type RuntimeTheme, buildViewDocument, buildViewFragment } from "./runtime";

// This plugin typechecks without the DOM library. Declare only what this module uses.
interface FrameMessage {
  source: unknown;
  data: unknown;
}
declare const window: {
  addEventListener(type: "message", listener: (event: FrameMessage) => void): void;
  removeEventListener(type: "message", listener: (event: FrameMessage) => void): void;
};

const INITIAL_HEIGHT = 320;
const MIN_HEIGHT = 60;
const MAX_HEIGHT = 1600;
const FORMAT_LABEL = { "vega-lite": "Vega-Lite", app: "Interactive app", diagram: "Diagram" } as const;
const FORMAT_ICON = { "vega-lite": "ChartColumn", app: "SlidersHorizontal", diagram: "Workflow" } as const;

type Colors = PluginTimelineItemProps["theme"]["colors"];

function isDark(hex: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return false;
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

function runtimeTheme(colors: Colors): RuntimeTheme {
  return {
    background: colors.surface0,
    foreground: colors.foreground,
    muted: colors.foregroundMuted,
    border: colors.border,
    surface: colors.surface1,
    accent: colors.accent,
    dark: isDark(colors.surface0),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

let nextFrameId = 0;

function WebFrame({ format, source, title, colors }: { format: ViewData["format"]; source: string; title: string; colors: Colors }) {
  const frameRef = useRef<{ contentWindow: unknown } | null>(null);
  const [frameId] = useState(() => `pvv-${Date.now()}-${nextFrameId++}`);
  const [height, setHeight] = useState(INITIAL_HEIGHT);
  const [error, setError] = useState<string | null>(null);
  const [reloads, setReloads] = useState(0);
  const themeKey = JSON.stringify(runtimeTheme(colors));
  const doc = useMemo(
    () => buildViewDocument({ id: frameId, format, source, theme: JSON.parse(themeKey) }),
    [frameId, format, source, themeKey],
  );

  useEffect(() => {
    function onMessage(event: FrameMessage) {
      const msg = event.data;
      if (!isRecord(msg) || msg.source !== MESSAGE_SOURCE || msg.id !== frameId) return;
      if (msg.type === "size" && typeof msg.height === "number") {
        setHeight(Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, msg.height)));
      } else if (msg.type === "error" && typeof msg.message === "string") {
        setError(msg.message);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameId]);

  return (
    <View>
      {React.createElement("iframe" as unknown as React.ComponentType<Record<string, unknown>>, {
        key: reloads,
        ref: frameRef,
        title,
        sandbox: "allow-scripts",
        srcDoc: doc,
        "data-testid": "paseo-visual-view-frame",
        style: { display: "block", width: "100%", height, border: 0, background: "transparent" },
      })}
      {error ? (
        <Pressable onPress={() => { setError(null); setReloads((n) => n + 1); }} accessibilityRole="button">
          <Text style={{ color: colors.statusDanger, fontSize: 12, marginTop: 4 }}>View error: {error.split("\n")[0]} (tap to reload)</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// HtmlFrame (Paseo app 0.20+) runs scripts in an isolated WebView on iOS and Android.
// Older apps don't export it; they keep the note below.
interface HtmlFrameProps {
  html: string;
  autoHeight?: { min: number; max: number } | false;
  onError?: (event: { type: string; message: string }) => void;
  testID?: string;
}
const HtmlFrame = (PaseoUI as unknown as { HtmlFrame?: React.ComponentType<HtmlFrameProps> }).HtmlFrame;
const NATIVE_AUTO_HEIGHT = { min: 120, max: 1400 } as const;

function NativeFrame({ format, source, colors }: { format: ViewData["format"]; source: string; colors: Colors }) {
  const [error, setError] = useState<string | null>(null);
  const themeKey = JSON.stringify(runtimeTheme(colors));
  const html = useMemo(
    () => buildViewFragment({ id: "native", format, source, theme: JSON.parse(themeKey) }),
    [format, source, themeKey],
  );
  if (!HtmlFrame) return null;
  return (
    <View>
      <HtmlFrame
        html={html}
        autoHeight={NATIVE_AUTO_HEIGHT}
        testID="paseo-visual-view-native"
        onError={(event) => {
          if (event.type === "script" || event.type === "load") setError(event.message);
        }}
      />
      {error ? <Text style={{ color: colors.statusDanger, fontSize: 12, marginTop: 4 }}>View error: {error.split("\n")[0]}</Text> : null}
    </View>
  );
}

type CardProps = {
  colors: Colors;
  platform: PluginTimelineItemProps["layout"]["platform"];
  format: ViewData["format"];
  title: string | null;
  source: string | null;
};

/** One bordered view: a header with the format, a Source toggle, and the live frame. */
function ViewCard({ colors, platform, format, title, source }: CardProps) {
  const [showSource, setShowSource] = useState(false);
  const label = title ? `${FORMAT_LABEL[format]} · ${title}` : FORMAT_LABEL[format];
  return (
    <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 10, overflow: "hidden", marginVertical: 6, backgroundColor: colors.surface0 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.surface1 }}>
        <Icon name={FORMAT_ICON[format]} size={13} color={colors.foregroundMuted} />
        <Text numberOfLines={1} style={{ flex: 1, color: colors.foregroundMuted, fontSize: 12 }}>
          {label}
        </Text>
        {source !== null ? (
          <Pressable accessibilityRole="button" onPress={() => setShowSource((v) => !v)}>
            <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>{showSource ? "View" : "Source"}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ paddingHorizontal: 8 }}>
        {source === null ? (
          <Text style={{ color: colors.foregroundMuted, fontSize: 13, paddingVertical: 12 }}>Drawing view…</Text>
        ) : showSource ? (
          <ScrollView horizontal style={{ paddingVertical: 8 }}>
            <Text selectable style={{ color: colors.foreground, fontSize: 12, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" }}>
              {source}
            </Text>
          </ScrollView>
        ) : platform === "web" ? (
          <WebFrame format={format} source={source} title={title ?? FORMAT_LABEL[format]} colors={colors} />
        ) : HtmlFrame ? (
          <NativeFrame format={format} source={source} colors={colors} />
        ) : (
          <Text style={{ color: colors.foregroundMuted, fontSize: 13, paddingVertical: 12 }}>
            Update the Paseo app to use this view here. Tap Source to read the spec.
          </Text>
        )}
      </View>
    </View>
  );
}

/** A Write of a *.vl.json / *.view.js file. */
export function ViewRow({ item, theme, layout }: PluginTimelineItemProps<ViewData>) {
  const data = item.data;
  return (
    <ViewCard
      colors={theme.colors}
      platform={layout.platform}
      format={data.format}
      title={baseName(data.path)}
      source={data.state === "ready" ? data.source : null}
    />
  );
}

/** An assistant message with ```vega-lite / ```view fences: markdown with live views in place. */
export function MessageView({ item, theme, layout }: PluginTimelineItemProps<MessageData>) {
  return (
    <View>
      {item.data.segments.map((segment, index) =>
        segment.type === "markdown" ? (
          <Markdown key={index}>{segment.text}</Markdown>
        ) : (
          <ViewCard
            key={index}
            colors={theme.colors}
            platform={layout.platform}
            format={segment.format}
            title={null}
            source={segment.type === "view" ? segment.source : null}
          />
        ),
      )}
    </View>
  );
}
