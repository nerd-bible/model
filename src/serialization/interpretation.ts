import { interpretation } from "../schema/index.ts";
import { findSpan } from "../bsearch.ts";
import { jsonClass } from "./content.ts";

export class Interpretation extends jsonClass(interpretation) {
	find(pos: number): Record<string, any> | undefined {
		const { spans } = this.doc;
		const index = findSpan(spans, pos);

		if (index != null) return spans.interpretation[index];
	}
}
