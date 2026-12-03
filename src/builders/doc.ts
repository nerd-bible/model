// https://code.haverbeke.berlin/wordgard/wordgard/issues/119
// I originally used `GardState`, but its immutable API was 30x slower due to
// array copying and GC
import { Leaf, Mark, Plot, Node, Schema } from "wordgard/doc";
import { builder, collectChildren, Element } from "./element.ts";
import type { FactoryT, NodeSpec } from "./element.ts";

export type Mutable<Type> = {
	-readonly [Key in keyof Type]: Type[Key];
};

type Token = Node | string | typeof Plot.End | readonly Token[];

function collectTokens(
	spec: Token,
	acc: (Node | typeof Plot.End)[] = [],
): typeof acc {
	if (Array.isArray(spec)) {
		for (const s of spec) collectTokens(s, acc);
	} else if (spec == Plot.End) acc.push(spec);
	else collectChildren(spec as any, acc as Node[]);
	return acc;
}

/// Build a `Plot.Doc` by pushing to it.
export class Doc extends Element {
	doc: Plot.Doc;
	stack: Plot[] = [];
	lastInsert: Node;
	activeMarks: Mark.Set = [];
	isEmpty = true;

	constructor(schema: Schema, textJoiner = "") {
		super(textJoiner);
		const doc = schema.doc(
			schema.docTag.type.canBeEmpty
				? []
				: [schema.createAndFill(schema.defaultContentTag(schema.docTag.type)!)],
		);
		this.lastInsert = this.doc = doc;
		this.stack.push(doc);
		doc.iterate((n) => {
			if (n.isPlot) this.stack.push(n);
			this.lastInsert = n;
		});
	}

	static override create<T extends { [k: string]: Exclude<NodeSpec, Schema> }>(
		types: T,
	): Doc & FactoryT<T> {
		const schema = Schema.define(Object.values(types));
		const res = new Doc(schema) as Doc & FactoryT<T>;
		for (const k in types) (res as any)[k] = builder(types[k]);
		return res;
	}

	push(...tokens: Token[]): number {
		const start = this.doc.contentLength;

		for (const t of collectTokens(tokens)) {
			if (t == Plot.End && this.stack.length > 1) {
				this.stack.pop();
				continue;
			}

			let added = true;
			const node = (t as Exclude<typeof t, typeof Plot.End>).withMarks(
				this.activeMarks,
			);

			if (
				this.lastInsert.isText &&
				node.isText &&
				Mark.sameSet(this.lastInsert.marks, node.marks)
			) {
				// optimize text concatenation
				(this.lastInsert as Mutable<Leaf<string>>).param += node.param;
			} else {
				// try going up stack until we can add
				let parent;
				for (let i = 0; i < this.stack.length; i++) {
					parent = this.stack.at(this.stack.length - i - 1)!;
					const wrapping = this.doc.schema.findWrapping(parent.type, node.type);
					if (wrapping != null) {
						for (let j = 0; j < wrapping.length; j++) {
							const node2 = wrapping.at(-j)!.create();
							(parent.content as Node[]).push(node2);
							parent = node2;
						}
						(parent.content as Node[]).push(node);
						this.lastInsert = node;
						this.stack.length = this.stack.length - i;
						break;
					}
				}

				if (!parent) added = false;
			}

			if (added) {
				// update contentLength ourselves
				for (const s of this.stack) s.contentLength += node.length;

				if (node.isPlot) this.stack.push(node);
			} else {
				console.warn(
					"cannot add",
					node.type,
					"anywhere on stack",
					this.stack.map((s) => s.name),
				);
			}
		}

		const res = this.doc.contentLength - start;
		if (res) this.isEmpty = false;
		return res;
	}

	activate(mark: Mark) {
		this.activeMarks = mark.addToSet(this.activeMarks);
	}

	deactivate(mark: Mark | Mark.Type) {
		this.activeMarks = mark.removeFromSet(this.activeMarks);
	}

	get pos() {
		return this.doc.length - this.stack.length;
	}

	/// Put spaces before verse numbers instead of after.
	tryPushSpace(next?: string) {
		const prevCanSpace =
			this.lastInsert.isText &&
			!/[\p{Pc}|\p{Pd}|\p{Ps}|\p{Pi}]$/u.test(this.lastInsert.param as string);
		const curCanSpace = next ? !/^[\p{Pc}\p{Po}.]/u.test(next) : true;
		if (prevCanSpace && curCanSpace) this.push(" ");
	}

	toString(n: Node = this.doc, depth = 0) {
		let res = "\t".repeat(depth);
		if (!n.isText) res += n.type.name;
		if (n.isPlot) {
			for (const n2 of n.content) {
				res += n.content.length > 1 ? "\n" : " ";
				res += this.toString(n2, depth + 1);
			}
		} else {
			if (!n.isText && !n.type.hasRole(Node.Role.LineBreak)) res += "\n";

			if (n.param) res += JSON.stringify(n.param);
			if (n.marks.length) res += `[${n.marks.map((m) => m.name).join(",")}]`;
		}
		return res;
	}

	validate() {
		this.doc.schema.validate(this.doc);
	}

	finish() {
		return this.doc.toJSON();
	}
}
