import { expect, test } from "@playwright/test";

test("从更多进入留言板，允许昵称留言，仅认证管理员显示博主标识", async ({
	page,
}) => {
	await page.route("**/waline.umd.js*", (route) =>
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

test("访客首字头像按昵称区分，编辑凭证只作用于对应评论", async ({ page }) => {
	await page.route("**/api/comment?*", (r) =>
		r.fulfill({
			json: {
				errno: 0,
				errmsg: "",
				data: {
					count: 2,
					page: 1,
					totalPages: 1,
					pageSize: 10,
					data: ["Zahn", "Test"].map((nick, i) => ({
						objectId: 31 + i,
						nick,
						time: Date.now(),
						comment: "<p>Test</p>",
						status: "approved",
						children: [],
					})),
				},
			},
		}),
	);
	await page.goto("/guestbook/", { waitUntil: "domcontentloaded" });
	const cards = page.locator(".book .wl-card-item");
	await expect(cards).toHaveCount(2);
	await expect(cards.first().locator(".wl-user")).toHaveAttribute(
		"data-initial",
		"Z",
	);
	await expect(cards.last().locator(".wl-user")).toHaveAttribute(
		"data-initial",
		"T",
	);
	const faces = await cards.locator(".wl-user").evaluateAll((els) =>
		els.map((el) => {
			const style = getComputedStyle(el, "::before");
			return [style.backgroundColor, style.backgroundImage];
		}),
	);
	expect(faces[0][0]).not.toBe(faces[1][0]);
	expect(faces.map((f) => f[1])).toEqual(["none", "none"]);
	await expect(page.locator(".visitor-pencil")).toHaveCount(0);
	await page
		.locator("[data-waline-options]")
		.first()
		.evaluate((el) => {
			const server = JSON.parse(
				el.getAttribute("data-waline-options") || "{}",
			).serverURL;
			localStorage.setItem(
				`waline:edit:${server}:31`,
				JSON.stringify({ key: "a".repeat(43), expires: Date.now() + 60000 }),
			);
			localStorage.setItem(
				`waline:edit:${server}:32`,
				JSON.stringify({ key: "b".repeat(43), expires: Date.now() - 1000 }),
			);
		});
	await page.reload({ waitUntil: "domcontentloaded" });
	await expect(
		cards.first().getByRole("button", { name: "编辑", exact: true }),
	).toBeVisible();
	await expect(cards.last().locator(".visitor-pencil")).toHaveCount(0);
	await page.route("**/api/comment/31/edit", (r) =>
		r.fulfill({ status: 403, json: { errno: 403 } }),
	);
	await cards.first().locator(".visitor-pencil").click();
	await expect(page.locator(".visitor-edit [role=status]")).toContainText(
		"无法编辑",
	);
	await expect(page.locator(".visitor-edit .save")).toBeDisabled();
	await expect(page.locator(".visitor-pencil")).toHaveCount(0);
});
