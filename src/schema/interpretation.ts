import * as z from "zod";
import { spans } from "./sourcemap.ts";

// TODO: natively support trees
export const interpretation = z.strictObject({
	type: z.literal("interp"),
	spans: spans
		.safeExtend({
			interpretation: z.looseRecord(z.string(), z.any()),
		})
		.refine(({ positions, interpretation }) => {
			for (const k in interpretation) {
				if (positions.length != interpretation[k].length)
					return {
						error: `invalid interpretation  (positions and interpretation ${k} mismatch)`,
					};
			}
		}),
});
export type Interpretation = z.output<typeof interpretation>;
