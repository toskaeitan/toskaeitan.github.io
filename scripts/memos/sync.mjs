// Run separately from Astro. Only allowlisted public fields reach the moments collection.
import { createHash } from "node:crypto";
import {
	mkdir,
	mkdtemp,
	readdir,
	rename,
	rm,
	writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import sharp from "sharp";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { wrapDisplayMath } from "./display-math.mjs";

const origin = "https://memos.etflookthrough.com/_blog-sync/";
const owner = "users/eitan";
const root = fileURLToPath(new URL("../../", import.meta.url));
const parser = unified().use(remarkParse).use(remarkMath);
const stableId = (name) =>
	createHash("sha256").update(name).digest("hex").slice(0, 24);

// Never include location, reactions, linked memos, user details or response metadata.
export function publicMoment(m) {
	if (
		m?.visibility !== "PUBLIC" ||
		m.state !== "NORMAL" ||
		m.creator !== owner ||
		m.parent ||
		m.space ||
		m.relations?.some((r) => r.type === "COMMENT" && r.memo?.name === m.name)
	)
		return null;
	if (
		!/^memos\/[a-zA-Z0-9_-]{1,128}$/.test(m.name) ||
		typeof m.content !== "string" ||
		m.content.length > 200000 ||
		typeof m.createTime !== "string" ||
		!Number.isFinite(Date.parse(m.createTime)) ||
		!Array.isArray(m.tags ?? []) ||
		!Array.isArray(m.attachments ?? [])
	) {
		throw new Error("Unexpected public memo schema");
	}
	return {
		id: stableId(m.name),
		published: new Date(m.createTime).toISOString(),
		pinned: m.pinned === true,
		tags: (m.tags ?? [])
			.filter((t) => typeof t === "string" && t.length > 0 && t.length <= 100)
			.slice(0, 50),
		body: m.content,
		photos: (m.attachments ?? [])
			.filter(
				(a) =>
					a?.memo === m.name &&
					a.creator === owner &&
					!a.externalLink &&
					/^attachments\/[a-zA-Z0-9_-]{1,128}$/.test(a.name) &&
					/^image\/(png|jpeg|webp|gif|avif|heic|heif)$/i.test(a.type),
			)
			.map((a) => a.name),
	};
}

function markdown(moment, images) {
	// Escape HTML from the phone while preserving Markdown, TeX and code samples.
	const escaped = [];
	const body = wrapDisplayMath(moment.body);
	visit(parser.parse(body), (node) => {
		const { start, end } = node.position ?? {};
		if (node.type === "html" && start && end) {
			escaped.push([
				start.offset,
				end.offset,
				node.value.replaceAll("<", "&lt;"),
			]);
		}
		if (
			["link", "image", "definition"].includes(node.type) &&
			/^(?:javascript|vbscript|data|file):/i.test(node.url.replace(/\s/g, ""))
		) {
			throw new Error("Unsafe link in public memo");
		}
	});
	let content = body;
	for (const [from, to, text] of escaped.reverse())
		content = content.slice(0, from) + text + content.slice(to);
	return [
		"---",
		`published: ${moment.published}`,
		`pinned: ${moment.pinned}`,
		`tags: ${JSON.stringify(moment.tags)}`,
		`images: ${JSON.stringify(images)}`,
		"---",
		"",
		content,
		"",
	].join("\n");
}

async function request(url, token, fetcher, isImage = false) {
	const response = await fetcher(url, {
		headers: {
			"User-Agent": "Eitan-Moments/1.0",
			Authorization: `Bearer ${token}`,
			Accept: isImage ? "image/*" : "application/json",
		},
		signal: AbortSignal.timeout(15000),
		redirect: "error",
	});
	const type = response.headers.get("content-type") ?? "";
	if (
		!response.ok ||
		!(isImage ? /^image\//i : /^application\/json\b/i).test(type)
	) {
		throw new Error(`Memos response rejected (HTTP ${response.status})`);
	}
	const limit = isImage ? 32 * 1024 * 1024 : 5 * 1024 * 1024;
	const chunks = [];
	let bytes = 0;
	for await (const chunk of response.body) {
		bytes += chunk.byteLength;
		if (bytes > limit) throw new Error("Oversize Memos response");
		chunks.push(chunk);
	}
	return Buffer.concat(chunks);
}

async function collect(token, fetcher) {
	const data = JSON.parse(
		(await request(new URL("memos", origin), token, fetcher)).toString(),
	);
	if (!Array.isArray(data.memos) || !/^[a-f0-9]{64}$/.test(data.revision)) {
		throw new Error("Invalid Memos snapshot");
	}
	const entries = data.memos.map(publicMoment).filter(Boolean);
	return { entries, revision: data.revision };
}

// These two ignored, generated directories are replaced as a unit. A successful
// empty sync removes withdrawn notes and their photos without touching local posts.
async function replaceSnapshot(base, temp) {
	const done = [];
	try {
		for (const [name, parent] of [
			["photos", "public/images/moments"],
			["posts", "src/content/moments"],
		]) {
			const target = join(base, parent, "memos");
			const old = join(temp, `old-${name}`);
			await mkdir(join(base, parent), { recursive: true });
			const names = await readdir(target).catch((err) => {
				if (err.code === "ENOENT") return [];
				throw err;
			});
			const generated =
				name === "photos" ? /^[a-f0-9]{24}\.webp$/ : /^[a-f0-9]{24}\.md$/;
			if (names.some((file) => !generated.test(file)))
				throw new Error("Refusing to replace manually added content");
			const previous = await rename(target, old)
				.then(() => true)
				.catch((err) => {
					if (err.code === "ENOENT") return false;
					throw err;
				});
			done.push({ target, old, previous });
			await rename(join(temp, name), target);
		}
	} catch (err) {
		for (const { target, old, previous } of done.reverse()) {
			await rm(target, { recursive: true, force: true });
			if (previous) await rename(old, target);
		}
		throw err;
	}
}

export async function syncMemos({
	base = root,
	token = process.env.MEMOS_FEED_KEY,
	fetcher = fetch,
} = {}) {
	if (!token) throw new Error("Missing MEMOS_FEED_KEY");
	const { entries, revision } = await collect(token, fetcher);
	const temp = await mkdtemp(join(base, ".memos-stage-"));
	try {
		await mkdir(join(temp, "posts"));
		await mkdir(join(temp, "photos"));
		for (const entry of entries) {
			const images = [];
			for (const photo of entry.photos) {
				const url = new URL(`file/${photo}`, origin);
				const raw = await request(url, token, fetcher, true);
				// Re-encode to remove GPS, EXIF and filenames before serving a public image.
				const image = await sharp(raw, { limitInputPixels: 60000000 })
					.rotate()
					.webp({ quality: 90 })
					.toBuffer();
				const name = `${stableId(image)}.webp`;
				await writeFile(join(temp, "photos", name), image);
				images.push({ src: `/images/moments/memos/${name}`, alt: "" });
			}
			await writeFile(
				join(temp, "posts", `${entry.id}.md`),
				markdown(entry, images),
				"utf8",
			);
		}
		await replaceSnapshot(base, temp);
	} finally {
		await rm(temp, { recursive: true, force: true });
	}
	await writeFile(
		join(base, "public/memos-revision.txt"),
		`${revision}\n`,
		"utf8",
	);
	return entries.length;
}

if (import.meta.main) {
	try {
		console.log("Public moments synced:", await syncMemos());
	} catch (error) {
		console.error("Memos sync failed. No blog build started.", error.name);
		process.exitCode = 1;
	}
}
