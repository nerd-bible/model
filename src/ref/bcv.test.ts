import { test } from "node:test";
import { expect } from "expect";
import { parseBcv } from "./bcv.ts";

test("basic ref", () => {
	expect(parseBcv("1 corinthians")).toEqual({ book: "1co" });
	expect(parseBcv("1cor")).toEqual({ book: "1co" });
	expect(parseBcv("1cor2")).toEqual({ book: "1co", chapter: 2 });
	expect(parseBcv("1cor2:a")).toEqual({ book: "1co", chapter: 2 });
	expect(parseBcv("1cor2:3")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
	expect(parseBcv("1cor2:3a")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
	expect(parseBcv("1cor2:3#4")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
	expect(parseBcv("Psalm 1:1")).toEqual({
		book: "psa",
		chapter: 1,
		verse: 1,
	});
	expect(parseBcv("John 20:11")).toEqual({
		book: "jhn",
		chapter: 20,
		verse: 11,
	});
	expect(parseBcv("1 John 20:11")).toEqual({
		book: "1jn",
		chapter: 20,
		verse: 11,
	});
});

test("weird delimiters", () => {
	expect(parseBcv("1cor2::::3")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
	expect(parseBcv("1cor2v3")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
	expect(parseBcv("1 cor 2 verse 3")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
	expect(parseBcv("cor i 2.3")).toEqual({
		book: "1co",
		chapter: 2,
		verse: 3,
	});
});
