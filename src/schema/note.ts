import * as z from "zod";
import { meta } from "./meta.ts";
import { schema } from "../wordgard/index.ts";
import { content } from "./content.ts";

const cssDeclarations = z.looseRecord(z.string(), z.string());

export const note = meta.safeExtend({
	type: z.literal("note"),
	cssRules: z.looseRecord(z.string(), cssDeclarations),
	content: content(schema.note),
});
export type Note = z.output<typeof note>;
