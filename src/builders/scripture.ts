import { scripture, note } from "../wordgard/index.ts";
import type { Doc as SchemaDoc, Sourcemap } from "../schema/index.ts";
import type { Meta } from "../schema/meta.ts";
import type { Book } from "../schema/ref.ts";
import { Doc } from "./doc.ts";
import type { FactoryT } from "./element.ts";
import { Plot } from "wordgard/doc";

export type ScriptureBuilder = Doc & FactoryT<typeof scripture>;
export type NoteBuilder = Doc & FactoryT<typeof note>;
export type Token = { position: number; length: number };

const sortTokens = (a: Token, b: Token) => a.position - b.position;

export class Scripture {
	/// translation
	t9n: ScriptureBuilder;
	note: NoteBuilder;
	src?: {
		builder: ScriptureBuilder;
		map: Sourcemap;
		meta: Meta;
	};

	book: Book;
	meta: Meta;

	constructor(book: Book, meta: Meta, sourceMeta?: Meta) {
		this.book = book;
		this.meta = meta;
		this.t9n = Doc.create(scripture);
		this.note = Doc.create(note);
		if (sourceMeta) {
			this.src = {
				builder: Doc.create(scripture),
				map: {
					type: "map",
					from: {
						ref: "fixme",
						positions: [],
						lengths: [],
					},
					to: {
						ref: "fixme2",
						positions: [],
						lengths: [],
					},
				},
				meta: sourceMeta,
			};
		}
	}

	pushChapter(num: string) {
		const cnum = this.t9n.Heading(2, num);
		this.t9n.push(cnum);
		this.src?.builder.push(cnum);
	}

	pushVerse(num: string) {
		const vnum = this.t9n.VerseNum(num);
		this.t9n.tryPushSpace();
		this.t9n.push(vnum, Plot.End);
		if (this.src) {
			this.src.builder.tryPushSpace();
			this.src.builder.push(vnum, Plot.End);
		}
	}

	pushSrcText(s: string, translationTokens: Token[] = []): Token {
		const b = this.src!.builder;
		const position = b.pos;
		const length = b.push(s);
		if (this.src) {
			const { from, to } = this.src.map;
			for (const s of translationTokens.sort(sortTokens)) {
				from.positions.push(position);
				from.positions.push(length);
				to.positions.push(s.position);
				to.lengths.push(s.length);
			}
		}
		return { position, length };
	}

	pushT9nText(s: string, sourceTokens: Token[] = []): Token {
		const b = this.t9n;
		const position = b.pos;
		const length = b.push(s);
		if (this.src) {
			const { from, to } = this.src.map;
			for (const s of sourceTokens.sort(sortTokens)) {
				from.positions.push(s.position);
				from.lengths.push(s.length);
				to.positions.push(position);
				to.positions.push(length);
			}
		}
		return { position, length };
	}

	createNote() {
		return Doc.create(note);
	}

	pushNote(
		n: ReturnType<typeof this.createNote>,
		class_: string = "",
		pos = this.t9n.pos,
		length = 0,
	) {
		const file = "fixme3";
		const instance = this.note.Note(
			{
				class: class_,
				ref: length
					? { type: "span", data: { file, pos, length } }
					: { type: "pos", data: { file, pos } },
			},
			n.doc,
		);
		this.note.push(instance);
	}

	finish(): SchemaDoc[] {
		const res: ReturnType<typeof this.finish> = [
			{
				type: "scripture",
				book: this.book,
				...this.meta,
				content: this.t9n.doc,
			},
		];
		if (this.src) {
			res.push({
				type: "scripture",
				book: this.book,
				...this.src.meta,
				content: this.src.builder.doc,
			});
			res.push(this.src.map);
		}
		return res;
	}

	isEmpty() {
		return this.t9n.isEmpty;
	}
}
