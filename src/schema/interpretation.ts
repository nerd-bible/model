import * as z from "zod";

export const ref = z.string().refine((s) => {
	if (s.split("\0").length > 1) throw Error("only one null byte allowed");
});

export const sourceMapDoc = z.strictObject({
	ref,
	positions: z.int().array(),
	lengths: z.int().array(),
});

export const interpretation = z
	.strictObject({
		type: z.literal("i"),
		schema: z.literal(1),
		from: sourceMapDoc,
		to: sourceMapDoc,
	})
	.refine(({ from, to }) => {
		if (from.positions.length != from.lengths.length)
			return { error: "invalid sourcemap fromLen length" };
		if (from.positions.length != to.positions.length)
			return { error: "invalid sourcemap toPos length" };
		if (from.positions.length != to.lengths.length)
			return { error: "invalid sourcemap toLen length" };
	});
export type Interpretation = z.output<typeof interpretation>;
