import { useSettings } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { Text } from "react-native";
import { visualSettings } from "../shared/settings";

export function VisualSettingsScreen() {
  const settings = useSettings(visualSettings);
  if (settings.status !== "ready") return null;
  return (
    <SettingsSection title="Agent instructions">
      <SettingsCard>
        <SettingsSwitch
          label="Teach agents to answer with visuals"
          hint="Adds short instructions to every agent session on this host so agents use mermaid, vega-lite, and view blocks on their own. Applies the next time an agent starts or reloads."
          value={settings.values.instructions}
          disabled={settings.saving}
          onValueChange={(instructions) => void settings.save({ ...settings.values, instructions }, settings.revision)}
        />
      </SettingsCard>
      {settings.saveError ? <Text>{String(settings.saveError)}</Text> : null}
    </SettingsSection>
  );
}
