import { test } from "node:test";
import { expect } from "expect";
import { Mark, Plot } from "wordgard/doc";
import { Factory } from "./factory.ts";

const Para = Plot.define("Para", {
	inlineContent: true,
	defaultBlock: true,
	shape: { element: "p" },
});
const Foo = Plot.Type.define("Foo", {
	inline: true,
	inlineContent: true,
	defaultParam: 3,
	shape: { element: "foo" },
});
const Bar = Mark.Type.define<number>("Bar", {
	shape: { element: "bar" },
});

test("basic factory", () => {
	const f = Factory.create({ p: Para, foo: Foo, bar: Bar });
	const p = f.p(f.foo(5, f.bar(4), "asdf"));
	expect(p.toJSON()).toEqual({
		type: "Para",
		content: [
			{
				type: "Foo",
				param: 5,
				marks: { Bar: 4 },
				content: [{ type: "Text", param: "asdf" }],
			},
		],
	});
});

test("factory text", () => {
	const f = Factory.create({ Bar });
	const t = f.text("abc", f.Bar(2), "def");
	expect(t.toJSON()).toEqual({
		type: "Text",
		marks: { Bar: 2 },
		param: "abcdef",
	});
});
