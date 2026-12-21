import { appendFile, readFile, rm, writeFile } from "node:fs/promises";
import { friendsConfig } from "../../src/config/friendsConfig.ts";
import { siteConfig } from "../../src/config/siteConfig.ts";
import { getFriendsList } from "../../src/data/friends.ts";
import { collect, recentPosts } from "./feed.mjs";

const file = new URL("../../public/friend-feed.json", import.meta.url);
async function sync() {
	if (!friendsConfig.enable || !friendsConfig.feed) {
		await rm(file, { force: true });
		return false;
	}
	let previous;
	let baseline;
	try {
		if (process.argv.includes("--published")) {
			// Read the last successful Pages deployment, independent of the runner's cache.
			const url = new URL(
				"friend-feed.json",
				new URL(siteConfig.base, siteConfig.site),
			);
			const response = await fetch(url, {
				signal: AbortSignal.timeout(12000),
				cache: "no-store",
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			baseline = await response.text();
		} else {
			baseline = await readFile(file, "utf8");
		}
		const data = JSON.parse(baseline);
		if (
			Array.isArray(data) &&
			data.every(
				(p) =>
					typeof p.title === "string" &&
					/^https?:\/\//.test(p.url) &&
					typeof p.date === "string" &&
					Number.isFinite(Date.parse(p.date)),
			)
		)
			previous = data;
	} catch (error) {
		if (error.code !== "ENOENT")
			console.warn("Previous snapshot unavailable:", error.message);
	}
	const posts =
		previous && process.argv.includes("--if-missing")
			? recentPosts(previous)
			: await collect(getFriendsList(), previous ?? []);
	const json = `${JSON.stringify(posts)}\n`;
	console.log(`Friend feed: ${posts.length} posts`);
	if (json !== baseline || process.argv.includes("--published"))
		await writeFile(file, json);
	// Publish an empty snapshot when the last active site ages out.
	return json !== baseline && (posts.length > 0 || previous !== undefined);
}
const changed = await sync();
if (process.env.GITHUB_OUTPUT)
	await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
