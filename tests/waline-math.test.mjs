import assert from "node:assert/strict";
import test from "node:test";
import { findUnmarkedMath } from "../src/utils/waline-math.ts";

test("识别单独的方程及中文行内公式，保留标点和文字", () => {
	const line = "\\frac{dy}{dt}=-ky,\\qquad y(0)=1.";
	assert.equal(findUnmarkedMath(line)[0].formula, line.slice(0, -1));
	const text =
		"已知 x^2+y^2=1，取 x=\\frac{1}{2} 时，正根是 y=\\frac{\\sqrt{3}}{2}。";
	const spans = findUnmarkedMath(text);
	assert.deepEqual(
		spans.map((x) => x.formula),
		["x^2+y^2=1", "x=\\frac{1}{2}", "y=\\frac{\\sqrt{3}}{2}"],
	);
	for (const span of spans)
		assert.equal(text.slice(span.start, span.end), span.formula);
});

test("只修复公式旁落单的分隔符", () => {
	const body = "\\frac{1}{2}";
	for (const text of [`$${body}`, `${body}$`, `$$${body}`, `${body}$$`]) {
		assert.deepEqual(findUnmarkedMath(text), [
			{ start: 0, end: text.length, formula: body },
		]);
	}
});

test("跳过金额、已标记的数学、代码、路径和普通数字", () => {
	for (const s of [
		"$50",
		"$50 或 $60",
		"$\\sqrt{3}$",
		"$$\\sqrt{3}$$",
		"$5 + \\sqrt{2}$",
		"2026-12-29",
		"C:\\frac\\sqrt",
		"\x60\\frac{1}{2}\x60",
		"0.2%",
		"AAPL=150",
		"x^2",
		"\\href{a}{\\frac{1}{2}}",
	]) {
		assert.deepEqual(findUnmarkedMath(s), []);
	}
});

test("混排时只渲染公式，不吞掉同一行的美元金额", () => {
	for (const text of [
		"金额 $50，比例是 \\frac{1}{2}。",
		"$1,200.50，$2.00 和 \\frac{1}{2}",
		"$5 \\frac{1}{2}",
	]) {
		const spans = findUnmarkedMath(text);
		assert.equal(spans.length, 1);
		assert.equal(text.slice(spans[0].start, spans[0].end), "\\frac{1}{2}");
	}
});
