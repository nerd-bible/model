import { contentClass } from "./content.ts";
import { note, scripture } from "../schema/index.ts";
export * from "./interpretation.ts";
export * from "./sourcemap.ts";

export class Note extends contentClass(note) {}
export class Scripture extends contentClass(scripture) {}
