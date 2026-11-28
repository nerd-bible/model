import { Schema } from "wordgard/doc";
import * as scripture from "./scripture.ts";
import * as note from "./note.ts";

export { scripture, note };
export const schema = {
	scripture: Schema.define(Object.values(scripture)),
	note: Schema.define(Object.values(note)),
};
