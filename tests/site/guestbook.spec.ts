import { expect, test } from "@playwright/test";

test("从更多进入留言板，允许昵称留言，仅认证管理员显示博主标识", async ({
	page,
}) => {
	await page.route("**/waline.umd.js", (route) =>
		route.fulfill({
			contentType: "application/javascript",
			body: `window.Waline = { init(options) {
          const el = typeof options.el === "string" ? document.querySelector(options.el) : options.el;
          for (const admin of [false,true]) {
            const row = document.createElement("div");
            row.className="wl-card-item";
            row.innerHTML='<div class="wl-user">'+(admin?'<svg class="administrator-icon"></svg>':'')+'</div><div class="wl-card"><div class="wl-head"><span class="wl-nick">Eitan</span></div></div>';
            el.append(row);
          }
          return {destroy() {}};
        }}`,
		}),
	);
	await page.route("**/waline.css", (route) =>
		route.fulfill({ contentType: "text/css", body: "" }),
	);
	await page.goto("/", { waitUntil: "domcontentloaded" });
	const firstPost = page.locator(".m3-blog-postcard").first();
	await expect(firstPost.locator(".m3-blog-postcard__arrow")).toHaveCount(1);
	await expect(firstPost.locator(".m3-blog-postcard__enter")).toHaveCount(0);
	await page
		.locator("button.top-app-bar__nav-link")
		.filter({ hasText: "更多" })
		.click();
	const guestbook = page.getByRole("menuitem", { name: "留言板" });
	await guestbook.click();
	await expect(page).toHaveURL(/\/guestbook\/$/);
	await expect(page.getByRole("heading", { name: "留言板" })).toBeVisible();
	const names = page.locator(".book .wl-nick");
	await expect(names).toHaveCount(2);
	const options = await page
		.locator("[data-waline-options]")
		.getAttribute("data-waline-options");
	expect(JSON.parse(options || "{}")).toMatchObject({
		path: "/guestbook/",
		meta: ["nick"],
		requiredMeta: ["nick"],
		login: "disable",
	});
	expect(
		await names.evaluateAll((els) =>
			els.map((el) => getComputedStyle(el, "::after").content),
		),
	).toEqual(["none", '"博主"']);
	await page.reload({ waitUntil: "domcontentloaded" });
	await expect(names).toHaveCount(2);
});

test("随笔按需打开评论，文章和随笔各有独立讨论路径，支持公式预览", async ({
	page,
}) => {
	await page.route("**/api/comment?*", (route) =>
		route.fulfill({
			json: {
				errno: 0,
				errmsg: "",
				data: { data: [], count: 0, page: 1, totalPages: 0, pageSize: 10 },
			},
		}),
	);
	await page.goto("/moments/");
	const card = page.locator(".moment-card").first();
	await expect(card.locator("shirone-waline")).toHaveCount(0);
	await card.locator(".moment-discussion summary").click();
	const widget = page.locator("shirone-waline").first();
	const id = (await card.getAttribute("id"))?.replace(/^moment-/, "");
	const path = async () =>
		JSON.parse((await widget.getAttribute("data-waline-options")) || "{}").path;
	await expect(widget.locator(".wl-editor")).toBeVisible();
	expect(await path()).toBe(`/moments/${id}/`);
	await widget.locator(".wl-editor").fill("$$\n\\frac{1}{2}\n$$");
	await widget.locator('[title*="预览"]').first().click();
	await expect(widget.locator("mfrac")).toHaveCount(1);
	await page.goto("/posts/finite-difference-options/");
	expect(await path()).toBe("/posts/finite-difference-options/");
	await expect(page.locator("[data-article-discovery]")).toHaveCount(1);
	await expect(page.locator(".post-nav")).toHaveCount(0);
	await widget.scrollIntoViewIfNeeded();
	await expect(widget.locator(".wl-editor")).toBeVisible();
	await expect(widget.locator(".waline-note")).toHaveCount(1);
	await expect(widget.locator(".wl-meta-head")).toBeHidden();
	await expect(widget.locator(".wl-empty")).toBeHidden();
});
