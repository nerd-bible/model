import { parse, Plot, Node } from "wordgard/doc";
import { ref, type Ref } from "../schema/ref.ts";
export * from "./base.ts";

// Includes special "bcMaybeV" urls
export { Link } from "wordgard/types";

export type NoteProps = {
	class: string;
	ref: Ref;
	context: number;
};
export const Note = Plot.Type.define<NoteProps>("Note", {
	blockContent: Node.Group.Content,
	group: Node.Group.Block,
	shape: {
		element: "span",
		attributes: (cite) => ({
			class: ["note", cite.class].join(" "),
			"data-ref": JSON.stringify(cite.ref),
			"data-context": cite.context.toString(),
		}),
	},
	parseRules: [
		{
			selector: "span.note",
			readElement(element) {
				const myRef = ref.decode(
					JSON.parse(element.getAttribute("data-span") ?? ""),
				);
				if (!myRef) return parse.Reject;
				const className = element.classList.values().find((c) => c != "note");
				const context = Number.parseInt(
					element.getAttribute("data-context") ?? "0",
				);
				return {
					class: className ?? "",
					ref: myRef,
					context,
				};
			},
		},
	],
});
