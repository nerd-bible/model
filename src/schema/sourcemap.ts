import * as z from "zod";

/// Relative file path followed optionally by a Git commit hash.
export const ref = z.string().refine((s) => {
	if (s.split("\0").length > 1) throw Error("only one null byte allowed");
});

export const spans = z
	.strictObject({
		ref,
		positions: z.int().array(),
		lengths: z.int().array(),
	})
	.refine(({ positions, lengths }) => {
		if (positions.length != lengths.length)
			return { error: "invalid sourcemap (positions and lengths mismatch)" };
	});

export const sourcemap = z
	.strictObject({
		type: z.literal("map"),
		from: spans,
		to: spans,
	})
	.refine(({ from, to }) => {
		if (from.positions.length != to.positions.length)
			return { error: "invalid sourcemap (from and to mismatch)" };
	});
export type Sourcemap = z.output<typeof sourcemap>;
