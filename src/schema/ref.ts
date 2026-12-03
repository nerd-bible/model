import * as z from "zod";
import { ids } from "../ref/book.ts";

export const book = z.enum(ids);
export type Book = z.output<typeof book>;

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

export const pos = z.union([
	fileCommit.safeExtend({
		pos: z.int(),
	}),
	bcv.safeExtend({
		side: z.enum(["left", "right"]).optional(),
	}),
]);

export const span = z.union([
	fileCommit.safeExtend({
		pos: z.int(),
		length: z.int(),
	}),
	z.strictObject({
		book,
		from: z.strictObject({
			chapter: z.string(),
			verse: z.string(),
		}),
		// undefined means to == from
		to: z.strictObject({
			chapter: z.string(),
			verse: z.string(),
		}).optional(),
	}),
]);
export type Span = z.output<typeof span>;

export const ref = z.discriminatedUnion("type", [
	z.strictObject({ type: z.literal("pos"), data: pos }),
	z.strictObject({ type: z.literal("span"), data: span }),
]);
export type Ref = z.output<typeof ref>;
