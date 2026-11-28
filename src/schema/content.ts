import * as z from "zod";
import { Plot, Schema, Node } from "wordgard/doc";

export function content(schema: Schema) {
	return z.codec(
		z.custom<Node.JSON>(),
		z.custom<Plot.Doc>().refine((d) => schema.validate(d)),
		{
			decode: (json) => schema.docFromJSON(json),
			encode: (doc) => doc.toJSON(),
		},
	);
}
