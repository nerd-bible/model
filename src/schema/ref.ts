import * as z from "zod";
import { ids } from "../ref/book.ts";

export const book = z.enum(ids);

export const bcv = z.strictObject({
	book,
	chapter: z.string(),
	verse: z.string(),
});
export type Bcv = z.output<typeof bcv>;

export const fileCommit = z.strictObject({
	file: z.string(),
	commit: z.string().optional(),
});

export const span = fileCommit.safeExtend({
	pos: z.number(),
	length: z.number(),
});
export type Span = z.output<typeof span>;

export const shortSpan = z.union([bcv, span]);
export type ShortSpan = z.output<typeof shortSpan>;
