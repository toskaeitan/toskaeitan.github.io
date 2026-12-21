import assert from "node:assert/strict";
import test from "node:test";
import { collect, parseFeed, readSite, recentPosts } from "./feed.mjs";

const now = Date.parse("2026-12-21T00:00:00Z");
const site = {
	id: 1,
	title: "Blog",
	siteurl: "https://blog.example/",
	legacyFeedHost: "old.example",
};
const rss = `<rss><channel>
<item><title>旧文</title><pubDate>Sun, 01 Nov 2026 12:00:00 GMT</pubDate><link>https://old.example/p#abc</link></item>
<item><title>新文 &amp; 笔记</title><pubDate>2026-12-01T00:00:00+08:00</pubDate><link>/new</link></item>
<item><title>跳过</title><pubDate>2026-09-01</pubDate><link>javascript:void(0)</link></item>
</channel></rss>`;
test("sort by publication date, deduplicate, repair only the known old host", async () => {
	const rows = parseFeed(rss, site.siteurl, site);
	const sorted = await collect([site], [], async () => [...rows, ...rows], now);
	assert.deepEqual(
		sorted.map((p) => p.url),
		["https://blog.example/new", "https://blog.example/p"],
	);
	assert.equal(sorted[0].title, "新文 & 笔记");
	assert.equal(sorted[0].date, "2026-11-30T16:00:00.000Z");
});
test("discover Atom via the home page, prefer published over updated", async () => {
	const rows = await readSite(site, async (url) => {
		const data = {
			"/": '<link href="/notes.xml" rel="alternate" type="application/atom+xml">',
			"/notes.xml":
				'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Note</title><link rel="self" href="/api"/><link href="/note"/><published>2026-01-01</published><updated>2026-05-01</updated></entry></feed>',
		};
		return { url: url.href, body: data[url.pathname] || "<html/>" };
	});
	assert.equal(rows[0].url, "https://blog.example/note");
	assert.equal(rows[0].date, "2026-01-01T00:00:00.000Z");
});
test("retain only failed sites from previous snapshot, exclude disabled and removed sites", async () => {
	const old = parseFeed(rss, site.siteurl, site);
	const cached = [
		...old,
		{ ...old[0], friend: 3, url: "https://removed.example/" },
	];
	const posts = await collect(
		[site, { id: 2 }, { id: 3, feed: false }],
		cached,
		async (f) => {
			if (f.id === 1) return parseFeed("<error>", site.siteurl, site);
			return old.map((p, i) => ({
				...p,
				friend: f.id,
				url: `https://other.example/${i}`,
			}));
		},
		now,
	);
	assert.deepEqual(posts.map((p) => p.friend).sort(), [1, 1, 2, 2]);
});

test("keep the three newest distinct posts per site, including cached feeds", async () => {
	const entry = (friend, day) => ({
		friend,
		date: new Date(Date.UTC(2026, 11, day)).toISOString(),
		url: `https://blog${friend}.example/${day}`,
	});
	const posts = await collect(
		[site, { id: 2, title: "Offline" }],
		[2, 8, 6, 4].map((day) => entry(2, day)),
		async (f) => {
			if (f.id === 2) throw new Error("Offline");
			return [1, 7, 7, 3, 5].map((day) => entry(1, day));
		},
		now,
	);
	assert.deepEqual(
		posts.map((p) => p.url),
		[8, 7, 6, 5, 4, 3].map((day) => entry(day % 2 ? 1 : 2, day).url),
	);
});

test("keep single updates within 90 days, excluding expired, duplicate and future posts", () => {
	const entry = (friend, age) => ({
		friend,
		date: new Date(now - age * 86400000).toISOString(),
		url: `https://blog${friend}.example/${age}`,
	});
	const rows = [
		entry(1, 30),
		entry(1, 90),
		entry(1, 91),
		entry(2, 5),
		entry(2, 5),
		entry(2, 900),
		entry(2, -5),
		entry(3, 100),
	];
	const latest = recentPosts(rows, now);
	assert.deepEqual(latest, [entry(2, 5), entry(1, 30), entry(1, 90)]);
	assert.deepEqual(recentPosts(latest, now + 1), [entry(2, 5), entry(1, 30)]);
	assert.deepEqual(recentPosts(latest, now + 86 * 86400000), []);
	assert.deepEqual(
		recentPosts([...rows, entry(2, 0)], now).map((p) => p.friend),
		[2, 2, 1, 1],
	);
});
