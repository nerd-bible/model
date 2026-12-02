// https://code.haverbeke.berlin/wordgard/wordgard/issues/119
// I originally used `GardState`, but its immutable API was 30x slower due to
// array copying and GC
import { Leaf, Mark, Plot, Node, Schema } from "wordgard/doc";
import { builder, collectChildren, Factory } from "./factory.ts";
import type { ContentSpec, FactoryT, NodeSpec } from "./factory.ts";

type Mutable<Type> = {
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
export class DocBuilder extends Factory {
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
		const lastContent = this.doc.content.at(-1);
		if (lastContent) this.lastInsert = lastContent;
		this.push(doc);
		this.isEmpty = true;
	}

	static override create<T extends { [k: string]: Exclude<NodeSpec, Schema> }>(
		types: T,
	): DocBuilder & FactoryT<T> {
		const schema = Schema.define(Object.values(types));
		const res = new DocBuilder(schema) as DocBuilder & FactoryT<T>;
		for (const k in types) (res as any)[k] = builder(types[k]);
		return res;
	}

	push(...tokens: Token[]): number {
		const start = this.doc.contentLength;

		for (const t of collectTokens(tokens)) {
			if (t == Plot.End) {
				this.stack.pop();
				continue;
			}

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
				const parent = this.stack.at(-1) ?? this.doc;
				// workaround WordGard.Node.create(content = [])
				if (parent.content.length == 0) (parent.content as Node[]) = [];
				(parent.content as Node[]).push(node);
				this.lastInsert = node;
			}

			// update contentLength ourselves
			for (const s of this.stack) s.contentLength += node.length;
			this.doc.contentLength += node.length;

			if (node.isPlot) this.stack.push(node);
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
