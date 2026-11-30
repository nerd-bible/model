import * as z from "zod";
import { meta } from "./meta.ts";
import { schema } from "../wordgard/index.ts";
import { content } from "./content.ts";
import { book } from "./ref.ts";

export const scripture = meta.safeExtend({
	type: z.literal("scripture"),
	book,
	content: content(schema.scripture),
});
export type Scripture = z.output<typeof scripture>;
