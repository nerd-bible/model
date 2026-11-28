import * as z from "zod";
import { scripture } from "./scripture.ts";
import { note } from "./note.ts";
import { interpretation } from "./interpretation.ts";

export * from "./note.ts";
export * from "./scripture.ts";
export * from "./interpretation.ts";

export const doc = z.discriminatedUnion("type", [
	note,
	scripture,
	interpretation,
]);
export type Doc = z.output<typeof doc>;
