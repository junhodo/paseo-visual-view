import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const visualSettings = defineSettings({
  id: "visual-view",
  scope: "host",
  version: 1,
  schema: z.object({
    /** Add the visual-answer instructions to every agent session on this host. */
    instructions: z.boolean().default(true),
  }),
});
