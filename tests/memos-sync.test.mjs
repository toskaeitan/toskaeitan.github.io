import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import sharp from "sharp";
import { publicMoment, syncMemos } from "../scripts/memos/sync.mjs";

const note = {
	name: "memos/example",
	creator: "users/eitan",
	visibility: "PUBLIC",
	state: "NORMAL",
	content: "# Example",
	tags: ["blog"],
	createTime: "2026-12-29T11:55:54Z",
};

test("Only the owner's public, active, top-level notes qualify", () => {
	for (const change of [
		{ visibility: "PRIVATE" },
		{ visibility: "PROTECTED" },
		{ visibility: "SPACE" },
		{ creator: "users/guest" },
		{ state: "ARCHIVED" },
		{ space: "spaces/test" },
		{ parent: "memos/private" },
		{ relations: [{ type: "COMMENT", memo: { name: note.name } }] },
	])
		assert.equal(publicMoment({ ...note, ...change }), null);
});

test("Update in place, remove private notes and photos, preserve local files on empty and failed syncs", async (t) => {
	const base = await mkdtemp(join(tmpdir(), "eitan-memos-"));
	t.after(() => rm(base, { recursive: true, force: true }));
	const posts = join(base, "src/content/moments/memos");
	const photos = join(base, "public/images/moments/memos");
	const attachment = {
		creator: note.creator,
		memo: note.name,
		name: "attachments/example",
		type: "image/png",
	};
	const image = await sharp({
		create: { width: 3, height: 3, channels: 3, background: "green" },
	})
		.png()
		.toBuffer();
	let data = [
		{
			...note,
			location: "hidden-place",
			content: "# Example\n\n<script>alert(1)</script>",
			attachments: [
				attachment,
				{ ...attachment, name: "attachments/other", memo: "memos/private" },
			],
		},
	];
	const run = () =>
		syncMemos({
			base,
			token: "test-key",
			fetcher: async (url, opts) => {
				assert.equal(url.origin, "https://memos.etflookthrough.com");
				assert.equal(opts.redirect, "error");
				if (url.pathname === "/_blog-sync/file/attachments/example")
					return new Response(image, {
						headers: { "content-type": "image/png" },
					});
				assert.equal(url.pathname, "/_blog-sync/memos");
				return Response.json({ memos: data, revision: "a".repeat(64) });
			},
		});
	assert.equal(await run(), 1);
	const [id] = await readdir(posts);
	const source = await readFile(join(posts, id), "utf8");
	assert.doesNotMatch(source, /test-key|hidden-place|<script>/);
	assert.match(source, /# Example/);
	assert.equal((await readdir(photos)).length, 1);
	const manual = join(posts, "../written.md");
	await writeFile(manual, "manual");
	data = [{ ...note, content: "edited" }];
	await run();
	assert.deepEqual(await readdir(posts), [id]);
	assert.match(await readFile(join(posts, id), "utf8"), /edited/);
	assert.deepEqual(await readdir(photos), []);
	data = null;
	await assert.rejects(run, /Invalid Memos snapshot/);
	assert.deepEqual(await readdir(posts), [id]);
	data = [{ ...note, visibility: "PRIVATE" }];
	assert.equal(await run(), 0);
	assert.deepEqual(await readdir(posts), []);
	data = [note];
	await run();
	data = [];
	await run();
	assert.deepEqual(await readdir(posts), []);
	assert.equal(await readFile(manual, "utf8"), "manual");
});

test("Memos renders a pasted aligned equation after prose without changing the original or code", async (t) => {
	const base = await mkdtemp(join(tmpdir(), "eitan-tex-"));
	t.after(() => rm(base, { recursive: true, force: true }));
	const aligned = String.raw`\begin{aligned}
a&=b,\\
c&=d.
\end{aligned}`;
	const before = "正文**LaTeX**源码";
	const explicit = ["$$", aligned, "$$"].join("\n");
	const preserved = [
		explicit,
		`~~~tex\n${aligned}\n~~~`,
		`\`${aligned.replaceAll("\n", " ")}\``,
		"金额 $50",
		"\\begin{aligned}\nunfinished",
	].join("\n\n");
	const content = `${before + aligned}\n\n${preserved}`;
	const source = { ...note, content };
	await syncMemos({
		base,
		token: "test-key",
		fetcher: async () =>
			Response.json({ revision: "b".repeat(64), memos: [source] }),
	});
	const folder = join(base, "src/content/moments/memos");
	const [file] = await readdir(folder);
	const text = await readFile(join(folder, file), "utf8");
	assert.equal(source.content, content);
	assert.equal(
		text.slice(text.indexOf(before)),
		`${[before, explicit, preserved].join("\n\n")}\n`,
	);
});
