import * as z from "zod";
import { ChangeSet, type Mark, type Plot } from "wordgard/doc";
import uFuzzy from "@leeoniya/ufuzzy";
import { GardSelection, GardState } from "wordgard/state";
import type { content } from "../schema/content.ts";

export const utf8encoder = new TextEncoder();
export const utf8decoder = new TextDecoder();

// https://developer.mozilla.org/en-US/docs/Web/API/FileSystemSyncAccessHandle
export interface FileLike {
	close(): void;
	flush(): void;
	getSize(): number;
	read(buffer: ArrayBuffer | ArrayBufferView, opts?: { at: number }): number;
	truncate(newSize: number): void;
	write(buffer: ArrayBuffer | ArrayBufferView, opts?: { at: number }): number;
}

type Span = { pos: number; length: number };

export function jsonClass<T extends z.ZodType>(schema: T) {
	return class JsonClass {
		doc: z.output<T>;

		constructor(doc: z.output<T>) {
			this.doc = doc;
		}

		static read(file: FileLike) {
			const size = file.getSize();
			const buf = new Int8Array(size);
			file.read(buf);
			const json = JSON.parse(utf8decoder.decode(buf));
			return schema.parse(json);
		}

		write(file: FileLike) {
			const encoded = schema.encode(this.doc);
			const json = JSON.stringify(encoded);
			file.write(utf8encoder.encode(json));
		}
	};
}

// Shim to make later implementing binary format easier.
// Currently just reads whole thing into memory.
export function contentClass<
	T extends z.ZodObject<{
		content: ReturnType<typeof content>;
	}>,
>(schema: T) {
	return class ContentClass extends jsonClass(schema) {
		find(query: string, opts?: { typeahead: boolean }): Span[] {
			const res: Span[] = [];

			const haystack: string[] = [];
			const haystackPos: number[] = [];
			this.doc.content.iterate((n, pos) => {
				if (n.isPlot && n.isTextblock) {
					let text = "";
					n.iterate((n2) => {
						if (n2.isPlot && n2.isInline) {
							text += " ".repeat(n2.length);
							return false;
						}
						if (n2.isText) text += n2.param;
					});
					haystack.push(text);
					haystackPos.push(pos);
					return false;
				}
			});

			// https://github.com/leeoniya/uFuzzy/blob/main/demos/compare.html#L295
			const cmp = new Intl.Collator("en").compare;
			const uf = new uFuzzy({
				intraMode: 1,
				sort: opts?.typeahead
					? (info, haystack) => {
							let {
								idx,
								chars,
								terms,
								interLft2,
								interLft1,
								//	interRgt2,
								//	interRgt1,
								start,
								intraIns,
								interIns,
							} = info;

							return idx
								.map((_v, i) => i)
								.sort(
									(ia, ib) =>
										// most contig chars matched
										chars[ib] - chars[ia] ||
										// least char intra-fuzz (most contiguous)
										intraIns[ia] - intraIns[ib] ||
										// earliest start of match
										start[ia] - start[ib] ||
										// shortest match first
										haystack[idx[ia]].length - haystack[idx[ib]].length ||
										// most prefix bounds, boosted by full term matches
										terms[ib] +
											interLft2[ib] +
											0.5 * interLft1[ib] -
											(terms[ia] + interLft2[ia] + 0.5 * interLft1[ia]) ||
										// highest density of match (least span)
										//	span[ia] - span[ib] ||
										// highest density of match (least term inter-fuzz)
										interIns[ia] - interIns[ib] ||
										// alphabetic
										cmp(haystack[idx[ia]], haystack[idx[ib]]),
								);
						}
					: undefined,
			});
			// sort/rank only when <= 1,000 items
			const infoThresh = 1e3;

			const idxs = uf.filter(haystack, query);
			if (idxs && idxs.length > 0) {
				if (idxs.length <= infoThresh) {
					const info = uf.info(idxs, haystack, query);
					const order = uf.sort(info, haystack, query);
					for (let i = 0; i < order.length; i++) {
						// using info.idx here instead of idxs because uf.info() may have
						// further reduced the initial idxs based on prefix/suffix rules
						const start = info.idx[order[i]];
						const [offset, length] = info.ranges[order[i]];
						res.push({ pos: start + offset, length });
					}
				} else {
					for (let i = 0; i < idxs.length; i++) {
						res.push({ pos: haystackPos[idxs[i]], length: 0 });
					}
				}
			}

			// lowest common ancestor
			// const startDepth = start.depth;
			// const endDepth = end.depth;
			// let startParent = start.parent;
			// let endParent = end.parent;
			// if (startDepth > endDepth) {
			// 	for (let i = 0; i < startDepth - endDepth; i++)
			// 		startParent = startParent.parent!;
			// } else {
			// 	for (let i = 0; i < endDepth - startDepth; i++)
			// 		endParent = endParent.parent!;
			// }
			//
			// for (let i = 0; i < Math.min(startDepth, endDepth); i++) {
			// 	startParent = startParent.parent!;
			// 	endParent = endParent.parent!;
			// 	if (startParent == endParent) {
			// 		lca = startParent.node;
			// 		break;
			// 	}
			// }

			return res;
		}

		view(
			span: Span,
			opts?: { highlight?: Mark; wordsBefore?: number },
		): Plot.Doc {
			let sel;
			if (opts?.wordsBefore) {
				const state = GardState.create({
					doc: this.doc.content,
					selection: GardSelection.cursor(span.pos),
				});
				for (let i = 0; i < opts?.wordsBefore; i++)
					sel = state.selection.skipWord(state, false);
			}

			const pos = this.doc.content.resolve(sel ? sel.from : span.pos);
			let newDoc = this.doc.content.schema.doc(pos.parent.node.content);

			if (opts?.highlight) {
				const from = span.pos - pos.parent.start - (sel ? sel.from : 0);
				const cs = ChangeSet.create(newDoc, {
					from,
					to: from + span.length,
					add: opts.highlight,
				});
				newDoc = cs.apply(newDoc);
			}

			return newDoc;
		}
	};
}
