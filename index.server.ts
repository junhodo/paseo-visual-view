import type { PluginServerContext } from "@getpaseo/plugin/server";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { GUIDE_TEXT } from "./server/guide.generated";
import { visualInstructions } from "./server/instructions";
import { visualSettings } from "./shared/settings";

/** Where agents can read the long template guide. Rewritten on every plugin start. */
const GUIDE_DIR = join(process.env.PASEO_HOME || join(homedir(), ".paseo"), "visual-view");
const GUIDE_PATH = join(GUIDE_DIR, "interactive.md");

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(visualSettings);
  const instructions = visualInstructions(GUIDE_PATH);
  const guideReady = mkdir(GUIDE_DIR, { recursive: true })
    .then(() => writeFile(GUIDE_PATH, GUIDE_TEXT, "utf8"))
    .catch((error: unknown) => console.error("[visual-view] could not write the guide:", error));

  const removeHook = server.addHook("agent.open.before", async ({ request }) => {
    // History opens don't run turns; tools and instructions are ignored there.
    if (request.purpose !== "interactive") return request;
    const current = await settings.read();
    if (current.status === "ready" && !current.values.instructions) return request;
    await guideReady;
    return { ...request, appendSystemPrompt: [...(request.appendSystemPrompt ?? []), instructions] };
  });

  return () => {
    removeHook();
  };
}
