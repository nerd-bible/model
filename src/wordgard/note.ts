import cr from "crelt"
import { Plot, Mark } from "wordgard/doc";
import type { ShortSpan } from "../schema/ref.ts";
export * from "./base.ts";

// Includes special "bcMaybeV" urls
export { Link } from "wordgard/types";

export const Note = Plot.Type.define<ShortSpan>("Note", {
	shape: {
	},
});


