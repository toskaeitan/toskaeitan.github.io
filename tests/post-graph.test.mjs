import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPostGraph } from "../src/utils/post-graph.ts";

const site = new URL("https://example.test/");
const post = (id, data = {}, body = "") => ({
	id,
	body,
	data: { title: id, category: "数学", ...data },
});
const catalog = new Map([["algebra", { data: { title: "线性代数" } }]]);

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
