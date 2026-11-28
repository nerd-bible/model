import * as z from "zod";

export const meta = z.strictObject({
	title: z.string().optional(),
	authors: z.string().array().optional(),
	published: z.date(),
	lang: z.string(),
});
export type Meta = z.output<typeof meta>;
