import { sourcemap } from "../schema/index.ts";
import { findSpan } from "../bsearch.ts";
import { jsonClass } from "./content.ts";

export class Sourcemap extends jsonClass(sourcemap) {
	mapFrom(pos: number): { pos: number; length: number } | undefined {
		const { from, to } = this.doc;
		const index = findSpan(from, pos);
		if (index != null) return { pos: to.positions[index], length: to.lengths[index] };
	}

	mapTo(pos: number): { pos: number; length: number } | undefined {
		const { from, to } = this.doc;
		const index = findSpan(to, pos);
		if (index != null) return { pos: from.positions[index], length: from.lengths[index] };
	}
}
