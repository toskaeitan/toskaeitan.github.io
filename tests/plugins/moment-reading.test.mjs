import assert from "node:assert/strict";
import test from "node:test";
import * as markdown from "../../src/utils/markdown-processor.mjs";

const article = await markdown.siteMarkdownProcessor.createRenderer({});
const moment = await markdown.momentMarkdownProcessor.createRenderer({});

test("headings retain their fragment IDs without appended anchor glyphs", async () => {
	for (const renderer of [article, moment]) {
		const { code } = await renderer.render(
			"# Test\n\n## Test\n\n[back](#test)",
		);
		assert.match(code, /<h1 id="test">Test<\/h1>/);
		assert.match(code, /<h2 id="test-1">Test<\/h2>/);
		assert.match(code, /href="#test"/);
	}
});

test("moments preserve typed returns, articles keep normal Markdown wrapping", async () => {
	const body = "复制**LaTeX**源码\n测试：\n\n下一段  \n已有换行";
	const { code } = await moment.render(body);
	assert.match(code, /<strong>LaTeX<\/strong>源码<br\s*\/?>\s*测试：<\/p>/);
	assert.equal(code.match(/<br\b/g)?.length, 2);
	assert.doesNotMatch((await article.render("line\nwrap")).code, /<br\b/);
});

test("moment breaks leave TeX rows and verbatim code alone", async () => {
	const body = [
		"$$",
		"\\begin{aligned}",
		"x&=1\\\\",
		"y&=2",
		"\\end{aligned}",
		"$$",
		"",
		"~~~",
		"one",
		"two",
		"~~~",
	].join("\n");
	const { code } = await moment.render(body);
	assert.equal(code.match(/<mtr>/g)?.length, 2);
	assert.doesNotMatch(code, /<br\b|katex-error/);
	assert.match(code, /<pre[\s>]/);
});
