import type { PluginClientContext } from "@getpaseo/plugin/client";
import { MESSAGE_KIND, MESSAGE_VERSION, VIEW_KIND, VIEW_VERSION, messageSchema, viewSchema } from "./shared/views";
import { transformMessage, transformView } from "./client/transform";
import { MessageView, ViewRow } from "./client/view";
import { VisualSettingsScreen } from "./client/settings";

export default function contribute(client: PluginClientContext) {
  const stops = [
    // ```mermaid / ```vega-lite / ```view fences in an answer: the main path. Stays visible when Paseo folds a turn.
    client.addTimelineTransformer({ id: "message-fences", query: { itemType: "assistant_message" }, transform: transformMessage }),
    client.addTimelineRenderer({ kind: MESSAGE_KIND, version: MESSAGE_VERSION, schema: messageSchema, Component: MessageView }),
    // Writes of *.vl.json / *.view.js files: for agents that build a view as a file.
    client.addTimelineTransformer({ id: "view-files", query: { itemType: "tool_call" }, transform: transformView }),
    client.addTimelineRenderer({ kind: VIEW_KIND, version: VIEW_VERSION, schema: viewSchema, Component: ViewRow }),
    client.addSettingsScreen({ id: "settings", title: "Settings", icon: "Settings", Component: VisualSettingsScreen }),
  ];
  return () => {
    for (const stop of stops) void stop();
  };
}
