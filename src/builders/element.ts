// Wrapper around Wordgard schemas that adds types and facilities for
// creating elements.
import { Node, Mark, Plot, Leaf } from "wordgard/doc";

const docFlag = 8; // NodeFlag.Doc
export type NodeSpec =
	| Leaf
	| Leaf.Type
	| Plot.Tag
	| Plot.Type
	| Mark
	| Mark.Type;
export type ContentSpec = Node | Mark | string | readonly ContentSpec[];
export type Builder<T extends NodeSpec> =
	T extends Leaf<infer U>
		? (...marks: Mark.Set) => Leaf<U>
		: T extends Leaf.Type<infer U>
			? (param0: U, ...marks: Mark.Set) => Leaf<U>
			: T extends Plot.Tag<infer U>
				? (...children0: ContentSpec[]) => Plot & { tag: Plot.Tag<U> }
				: T extends Plot.Type<infer U>
					? (
							param1: U,
							...children1: ContentSpec[]
						) => Plot & { tag: Plot.Tag<U> }
					: T extends Mark
						? T
						: T extends Mark.Type<infer U>
							? (param2: U) => Mark<U>
							: never;
type TextBuilder = (...children: ContentSpec[]) => Leaf<string>;

export function splitMarks(...children: ContentSpec[]): {
	marks: Mark[];
	rest: Exclude<ContentSpec, Mark>[];
} {
	const res: ReturnType<typeof splitMarks> = {
		marks: [],
		rest: [],
	};
	for (const c of children) {
		if (c instanceof Mark) res.marks.push(c);
		else res.rest.push(c);
	}
	return res;
}

export function builder<T extends NodeSpec>(from: T): Builder<T>;
export function builder(from: NodeSpec): any {
	if (from instanceof Leaf)
		return (...marks: Mark.Set) => from.withMarks(marks);
	if (from instanceof Leaf.Type)
		return (p: any, ...marks: Mark.Set) => from.of(p).withMarks(marks);
	if (from instanceof Plot.Tag)
		return (...children: ContentSpec[]) => {
			const { marks, rest } = splitMarks(...children);
			return from.create(collectChildren(rest)).withMarks(marks);
		};
	if (from instanceof Plot.Type)
		return (p: any, ...children: ContentSpec[]) => {
			// circumvent silly wordgard checks
			const { isDoc } = from;
			if (isDoc) (from as unknown as { flags: number }).flags &= ~docFlag;
			const { marks, rest } = splitMarks(...children);
			const res = from.of(p).create(collectChildren(rest)).withMarks(marks);
			if (isDoc) (from as unknown as { flags: number }).flags |= docFlag;
			return res;
		};
	if (from instanceof Mark) return from;
	if (from instanceof Mark.Type) return (p: any) => from.of(p);

	throw Error("cannot create builder for " + from);
}

export function collectChildren(
	spec: ContentSpec,
	acc: Node[] = [],
): typeof acc {
	if (Array.isArray(spec)) {
		for (const s of spec) collectChildren(s, acc);
	} else if (typeof spec == "string") {
		if (spec) acc.push(Leaf.text(spec));
	} else if (spec instanceof Plot || spec instanceof Leaf) {
		acc.push(spec);
	}
	return acc;
}

export type FactoryT<T extends { [k: string]: NodeSpec }> = {
	[k in keyof T]: Builder<T[k]>;
};

/// A way to build WordGard docs hyperscript-style
export class Element {
	text: TextBuilder;

	protected constructor(textJoiner = "") {
		this.text = (...children: ContentSpec[]) => {
			const { marks, rest } = splitMarks(...children);
			return Leaf.text(rest.join(textJoiner), marks);
		};
	}

	static create<T extends { [k: string]: NodeSpec }>(
		types: T,
	): Element & FactoryT<T> {
		const res = new Element() as Element & FactoryT<T>;
		for (const k in types) (res as any)[k] = builder(types[k]);
		return res;
	}
}
