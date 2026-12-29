import assert from "node:assert/strict";
import { test } from "node:test";
import {
	edgePath,
	planGraph,
	positionGraph,
	simulateGraph,
} from "../src/components/organisms/post-graph-layout.ts";
import { buildPostGraph } from "../src/utils/post-graph.ts";

const site = new URL("https://example.test/");
const post = (id, data = {}, body = "") => ({
	id,
	body,
	data: { title: id, category: "数学", ...data },
});
const catalog = new Map([["algebra", { data: { title: "线性代数" } }]]);

test("node area follows visible incoming, outgoing and membership links", () => {
	const { nodes, edges } = buildPostGraph(
		[
			post("a", { series: "algebra" }, "[b](/posts/b/)"),
			post("b", {}, "[a](/posts/a/)"),
			post("c", { series: "algebra" }),
			post("alone"),
		],
		catalog,
		site,
	);
	const { positions } = positionGraph([nodes], edges, 760, 500);
	const radius = (id) => positions.get(`post:${id}`).radius;
	assert.deepEqual(
		["alone", "c", "b", "a"].map((id) => positions.get(`post:${id}`).degree),
		[0, 1, 2, 3],
	);
	assert.ok(radius("alone") > 0 && radius("alone") < radius("c"));
	assert.ok(radius("c") < radius("b") && radius("b") < radius("a"));
	// A diamond and a circle with two connections have the same area.
	const series = positions.get("series:algebra");
	assert.ok(
		Math.abs(2 * series.radius ** 2 - Math.PI * radius("b") ** 2) < 1e-6,
	);

	const visible = nodes.filter((node) => node.id !== "post:b");
	const filtered = positionGraph([visible], edges, 760, 500);
	assert.equal(filtered.connections.length, 2);
	assert.equal(filtered.positions.get("post:a").radius, radius("c"));
	assert.equal(filtered.positions.get("post:a").degree, 1);
});

test("the layout preserves compound names and clears long labels on both axes", () => {
	const { nodes, edges } = buildPostGraph(
		[
			post("a", {
				title: "隐式有限差分法与 Crank–Nicolson 方法",
				series: "algebra",
			}),
			post("b", { title: "矩阵求导规则与最小二乘", series: "algebra" }),
			post("c", { title: "协方差矩阵与组合方差", series: "algebra" }),
		],
		catalog,
		site,
	);
	for (const [w, h] of [
		[970, 580],
		[500, 890],
	]) {
		const { positions, connections } = positionGraph([nodes], edges, w, h);
		const bodies = [...positions.values()];
		simulateGraph(bodies, connections, w < h).tick(150);
		assert.ok(
			positions
				.get("post:a")
				.lines.some((line) => line.includes("Crank–Nicolson")),
		);
		for (const a of bodies) {
			for (const b of bodies) {
				if (a.id === b.id) continue;
				if (Math.abs(a.x - b.x) >= (a.labelWidth + b.labelWidth) / 2) continue;
				const dy = b.y + b.ringRadius - a.y - a.ringRadius;
				if (dy >= 0) assert.ok(dy >= 19 * a.lines.length);
			}
		}
	}
});

test("labels prefer clear space but stay on the map when links cannot be avoided", () => {
	const { nodes } = buildPostGraph(
		[post("a", { series: "algebra" }), post("b")],
		catalog,
		site,
	);
	const { positions } = positionGraph([nodes], [], 500, 360);
	const series = positions.get("series:algebra");
	const a = positions.get("post:a");
	const b = positions.get("post:b");
	Object.assign(series, { x: 250, y: 170 });
	Object.assign(a, { x: 250, y: 310 });
	Object.assign(b, { x: 250, y: 310 });
	const field = { x: 0, y: 0, w: 500, h: 360 };
	const links = [{ source: a.id, target: series.id, kind: "membership" }];
	const { labels } = planGraph(positions, links, field, 1);
	assert.equal(labels.size, positions.size);
	assert.ok(
		labels.get(series.id).y < 0,
		"use the clear space above the series",
	);
	for (const [id, label] of labels) {
		assert.ok(label.scale > 0);
		const node = positions.get(id);
		assert.ok(
			node.y + label.y >= 0 && node.y + label.y + label.height <= field.h,
		);
		for (const [otherId, other] of labels) {
			if (id === otherId) continue;
			const target = positions.get(otherId);
			const dy = target.y + other.y - node.y - label.y;
			const dx = Math.abs(target.x + other.x - node.x - label.x);
			assert.ok(
				dx >= (label.width + other.width) / 2 ||
					dy >= label.height ||
					-dy >= other.height,
			);
		}
	}
	const { labels: dense } = planGraph(
		positions,
		links,
		{ x: 175, y: 100, w: 150, h: 140 },
		1.25,
	);
	assert.equal(dense.size, positions.size);
	for (const [id, node] of positions) {
		const label = dense.get(id);
		assert.ok(label.scale > 0 && label.scale <= 1.25);
		assert.ok(label.width > 0 && label.height > 0);
		const x = node.x + label.x;
		const y = node.y + label.y;
		assert.ok(x - label.width / 2 >= 175 && x + label.width / 2 <= 325);
		assert.ok(y >= 100 && y + label.height <= 240);
	}
});

test("large hubs stay inside the hit target and edges clear both rings", () => {
	const { nodes, edges } = buildPostGraph(
		Array.from({ length: 100 }, (_, i) =>
			post(String(i), { series: "algebra" }),
		),
		catalog,
		site,
	);
	const { positions } = positionGraph([nodes], edges, 760, 500);
	const from = { ...positions.get("post:0"), x: 0, y: 0 };
	const to = { ...positions.get("series:algebra"), x: 120, y: 0 };
	assert.ok(to.radius > from.radius && to.radius < to.ringRadius);
	assert.ok(to.ringRadius < 24);
	const path = edgePath(from, to, "membership")
		.split(/[MQ, ]+/)
		.filter(Boolean);
	assert.ok(Number(path[0]) >= from.ringRadius);
	assert.ok(Number(path[4]) <= to.x - to.ringRadius);
});

test("follows published post routes, deduplicating references across aliases and anchors", () => {
	const source = post(
		"first",
		{ permalink: "/notes/one/" },
		[
			"[reference][r] and [duplicate](/posts/second/#more).",
			"",
			"[r]: ../two/?mode=print#proof",
			"",
			"[absolute](https://example.test/笔记/三/#start)",
			"",
			"[same post](#start) [other site](https://other.test/posts/unrelated/)",
			"[preview](/posts/draft/) [bad](http://[) [unknown](/404/) [alias](/posts/old-name/)",
			"",
			"`[code](/posts/unrelated/)`",
			"",
			"```markdown",
			"[fenced](/posts/unrelated/)",
			"```",
			"",
			"![image](/posts/unrelated/) <!-- [comment](/posts/unrelated/) -->",
			"",
			"[unused]: /posts/unrelated/",
		].join("\n"),
	);
	const entries = [
		source,
		post("second", { permalink: "/notes/two/", alias: "old-name" }),
		post("third", { permalink: "/笔记/三/" }),
		post("draft", { draft: true }, "[source](/notes/one/)"),
		post("unrelated"),
	];
	const graph = buildPostGraph(entries, catalog, site);
	assert.deepEqual(graph.edges, [
		{ source: "post:first", target: "post:second", kind: "reference" },
		{ source: "post:first", target: "post:third", kind: "reference" },
	]);
	assert.equal(
		graph.nodes.find((n) => n.id === "post:second").url,
		"/notes/two/",
	);
	assert.ok(!graph.nodes.some((n) => n.id === "post:draft"));
});

test("models series membership explicitly with localized category fallback", () => {
	const graph = buildPostGraph(
		[
			post("first", { series: " algebra " }),
			post("second", { series: "algebra" }),
			post("other", { series: "typo" }),
			post("uncategorized", { category: "" }),
		],
		catalog,
		site,
	);
	assert.deepEqual(
		graph.nodes.find((n) => n.kind === "series"),
		{
			id: "series:algebra",
			kind: "series",
			title: "线性代数",
			group: "线性代数",
			url: "/series/algebra/",
		},
	);
	assert.equal(graph.nodes.filter((n) => n.kind === "series").length, 1);
	assert.equal(
		graph.nodes.find((n) => n.id === "post:first").group,
		"线性代数",
	);
	assert.equal(graph.nodes.find((n) => n.id === "post:other").group, "数学");
	assert.ok(graph.nodes.find((n) => n.id === "post:uncategorized").group);
	assert.deepEqual(
		graph.edges,
		["first", "second"].map((id) => ({
			source: `post:${id}`,
			target: "series:algebra",
			kind: "membership",
		})),
	);
});

test("encrypted bodies, hidden metadata and private directives create no public edges", () => {
	const graph = buildPostGraph(
		[
			post(
				"locked",
				{ password: "secret", series: "algebra", hideHomeContent: true },
				"[private](/posts/private/)",
			),
			post(
				"public",
				{},
				[
					":::encrypt{password=secret}",
					"[hidden](/posts/private/)",
					"",
					"[hidden-definition]: /posts/private/",
					":::",
					"",
					"[ref to hidden definition][hidden-definition]",
					"",
					"[locked](/posts/locked/)",
				].join("\n"),
			),
			post("private"),
		],
		catalog,
		site,
	);
	assert.deepEqual(graph.edges, [
		{ source: "post:public", target: "post:locked", kind: "reference" },
	]);
	assert.ok(!graph.nodes.some((n) => n.kind === "series"));
	assert.ok(!JSON.stringify(graph).includes("secret"));
	assert.throws(
		() => buildPostGraph([post("invalid", { encrypted: true })], catalog, site),
		/password/,
	);
});
