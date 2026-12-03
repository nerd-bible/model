import { test } from "node:test";
import { expect } from "expect";
import { Scripture } from "./scripture.ts";

test("build complex scripture", () => {
	const b = new Scripture("gen", {
		lang: "eng",
		published: new Date("2022-10-10T00:00:00.0Z"),
	});
	const { t9n } = b;
	t9n.push(t9n.Heading(1));
	t9n.push("Genesis");
	b.pushChapter("1");
	t9n.push(t9n.Heading(2), "The Creation");
	t9n.push(t9n.Paragraph(""));
	b.pushVerse("1");
	t9n.push("In the beginning");
	t9n.push(t9n.Paragraph(""));
	t9n.push("Then God said");

	console.log(t9n.toString());
	expect(t9n.doc.toJSON()).toEqual({
		type: "Doc",
		content: [
			{
				type: "Heading",
				param: 1,
				content: [
					{
						type: "Text",
						param: "Genesis",
					},
				],
			},
			{
				type: "Heading",
				param: 2,
				content: [
					{
						param: "1",
						type: "Text",
					},
				],
			},
			{
				type: "Heading",
				param: 2,
				content: [
					{
						param: "The Creation",
						type: "Text",
					},
				],
			},
			{
				type: "Paragraph",
				content: [
					{
						type: "VerseNum",
						content: [
							{
								param: "1",
								type: "Text",
							},
						],
					},
					{
						type: "Text",
						param: "In the beginning",
					},
				],
			},
			{
				type: "Paragraph",
				content: [
					{
						type: "Text",
						param: "Then God said",
					},
				],
			},
		],
	});
});
