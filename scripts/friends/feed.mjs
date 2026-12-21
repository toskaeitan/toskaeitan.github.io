import { XMLParser, XMLValidator } from "fast-xml-parser";
import { fromHtml } from "hast-util-from-html";

const postsPerSite = 3;
const activityWindow = 90 * 86400000;
const xml = new XMLParser({
	ignoreAttributes: false,
	parseTagValue: false,
	removeNSPrefix: true,
	isArray: (tag) => ["item", "entry", "link"].includes(tag),
});
const asText = (value) =>
	typeof value === "string" ? value : value?.["#text"];

export function parseFeed(body, source, friend) {
	if (/<!DOCTYPE/i.test(body) || XMLValidator.validate(body) !== true)
		throw new Error("Invalid XML");
	const doc = xml.parse(body);
	const items = doc.rss?.channel?.item ?? doc.feed?.entry ?? [];
	const posts = [];
	for (const item of items) {
		const title = asText(item.title)?.trim();
		const time = Date.parse(item.pubDate || item.published || item.updated);
		const link = item.link?.find(
			(l) => !l["@_rel"] || l["@_rel"] === "alternate",
		);
		const href = link?.["@_href"] || asText(link);
		if (!title || !href || !Number.isFinite(time)) continue;
		try {
			const url = new URL(href, source);
			if (
				!["http:", "https:"].includes(url.protocol) ||
				url.username ||
				url.password
			)
				continue;
			if (url.hostname === friend.legacyFeedHost)
				url.hostname = new URL(friend.siteurl).hostname;
			url.hash = "";
			posts.push({
				friend: friend.id,
				title,
				url: url.href,
				date: new Date(time).toISOString(),
			});
		} catch {
			// Skip a malformed entry without losing other posts.
		}
	}
	if (!posts.length) throw new Error("No usable entries");
	return posts;
}

async function download(url) {
	const response = await fetch(url, { signal: AbortSignal.timeout(18000) });
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const chunks = [];
	let size = 0;
	for await (const chunk of response.body) {
		size += chunk.length;
		if (size > 24 * 1024 * 1024) throw new Error("Feed too large");
		chunks.push(chunk);
	}
	return { url: response.url, body: Buffer.concat(chunks).toString() };
}

export async function readSite(friend, get = download) {
	const tried = new Set();
	async function read(url) {
		tried.add(url.href);
		const result = await get(url);
		return parseFeed(result.body, result.url, friend);
	}
	const base = new URL(friend.siteurl);
	if (friend.feed) return read(new URL(friend.feed, base));
	try {
		return await read(new URL("rss.xml", base));
	} catch {
		// Look for same-site alternate feeds, then try conventional Atom and WordPress URLs.
	}
	const candidates = [];
	try {
		const home = await get(base);
		const html = fromHtml(home.body).children.find((n) => n.tagName === "html");
		const head = html?.children.find((n) => n.tagName === "head");
		for (const node of head?.children ?? []) {
			const p = node.properties;
			if (
				node.tagName !== "link" ||
				!p.rel?.includes("alternate") ||
				!/^application\/(rss|atom)\+xml/i.test(p.type)
			)
				continue;
			const url = new URL(p.href, home.url);
			if (url.origin === base.origin) candidates.push(url);
		}
	} catch {
		// A site may serve feeds even if its home page is unavailable.
	}
	candidates.push(new URL("atom.xml", base), new URL("feed/", base));
	for (const url of candidates.slice(0, 6)) {
		if (tried.has(url.href)) continue;
		try {
			return await read(url);
		} catch {
			/* continue discovery */
		}
	}
	throw new Error("No readable feed");
}

export async function collect(
	friends,
	previous,
	read = readSite,
	now = Date.now(),
) {
	const active = friends.filter((f) => f.feed !== false);
	const results = await Promise.all(
		active.map(async (friend) => {
			try {
				return await read(friend);
			} catch (error) {
				const cached = previous.filter((post) => post.friend === friend.id);
				console.warn(
					`${friend.title}: ${error.message}, retained ${cached.length}`,
				);
				return cached;
			}
		}),
	);
	return recentPosts(results.flat(), now);
}

export function recentPosts(posts, now = Date.now()) {
	const sorted = posts
		.filter(({ date }) => {
			const age = now - Date.parse(date);
			return age >= 0 && age <= activityWindow;
		})
		.toSorted(
			(a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url),
		);
	const seen = new Set();
	const counts = new Map();
	return sorted.filter(({ friend, url }) => {
		const count = counts.get(friend) ?? 0;
		if (count >= postsPerSite || seen.has(url)) return false;
		seen.add(url);
		counts.set(friend, count + 1);
		return true;
	});
}
