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
	t9n.push(t9n.Heading(3), "The Creation");
	t9n.push(t9n.Paragraph(""));
	b.pushVerse("1");
	t9n.push("In the beginning");
	t9n.push(t9n.Paragraph(""));
	t9n.push("Then God said");

	expect(t9n.doc.toJSON()).toEqual(
		t9n
			.Doc(
				null,
				t9n.Heading(1, "Genesis"),
				t9n.Heading(2, "1"),
				t9n.Heading(3, "The Creation"),
				t9n.Paragraph("", t9n.VerseNum("1"), "In the beginning"),
				t9n.Paragraph("", "Then God said"),
			)
			.toJSON(),
	);
});
