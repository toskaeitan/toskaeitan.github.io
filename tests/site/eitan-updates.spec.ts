import { expect, test } from "@playwright/test";

const article = "/posts/finite-difference-options/";

test.describe("Eitan 阅读与搜索", () => {
	test("真实索引、筛选、章节定位和空结果", async ({ page }) => {
		await page.goto("/", { waitUntil: "domcontentloaded" });
		test.skip(
			!(await page.evaluate(() =>
				Boolean(document.querySelector('script[src*="/_astro/"]')),
			)),
			"Requires a Pagefind production build",
		);
		await page.locator("#search-switch").click();
		const panel = page.locator("#search-panel");
		const field = panel.locator("input");
		await expect(field).toBeFocused();
		await field.fill("波动率");
		await expect(panel.locator(".result").first()).toBeVisible();
		await expect(panel.locator("mark").first()).toBeVisible();
		await expect(panel.locator("small").first()).toBeVisible();
		await panel.getByLabel("分类", { exact: true }).selectOption("金融");
		await panel.getByLabel("标签", { exact: true }).selectOption("BSM");
		await expect(panel.locator(".result").first()).toBeVisible();
		await field.fill("未找到中文关键词测试z43212");
		await expect(panel).toContainText("没有找到匹配的文章");
		await field.fill("波动率");
		const chapter = panel.locator(".chapter").first();
		await expect(chapter).toBeVisible();
		const path = await chapter.getAttribute("href");
		await chapter.click();
		await expect(panel).toBeHidden();
		await expect
			.poll(
				() =>
					page.evaluate(() => {
						const el = document.getElementById(
							decodeURIComponent(location.hash.slice(1)),
						);
						const y = el?.getBoundingClientRect().top ?? -1;
						return y >= 0 && y < innerHeight;
					}),
				{ message: path ?? "" },
			)
			.toBe(true);
		await expect(page.locator(".math-row").first()).toBeAttached();
	});

	test("阅读模式中搜索失败后可重试，关闭时保留阅读模式", async ({ page }) => {
		await page.goto(article, { waitUntil: "domcontentloaded" });
		test.skip(
			!(await page.evaluate(() =>
				Boolean(document.querySelector('script[src*="/_astro/"]')),
			)),
			"Requires a Pagefind production build",
		);
		await page.route("**/pagefind/pagefind.js", (route) => route.abort(), {
			times: 1,
		});
		await page.locator("#fab-reading-btn button").click();
		await expect(page.locator("#search-switch")).toBeAttached();
		await page.keyboard.press("Control+k");
		const panel = page.locator("#search-panel");
		await panel.locator("input").fill("BSM");
		await panel.locator(".state button").click();
		await expect(panel.locator(".result").first()).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(panel).toBeHidden();
		await expect(page.locator("#reading-exit")).toBeVisible();
	});

	test("公式放大、复制和按文章恢复", async ({ page, context }) => {
		await context.grantPermissions(["clipboard-write", "clipboard-read"]);
		await page.goto(article, { waitUntil: "domcontentloaded" });
		const eq = page.locator(".math-row").first();
		await eq.locator(".katex-display").click();
		const view = page.locator(".math-view");
		await expect(view).toBeVisible();
		await view.locator("[data-plus]").click();
		await expect(view.locator("output")).toHaveText("175%");
		await view.locator("[data-copy]").click();
		await expect(view.locator("[data-copy]")).toContainText("已复制");
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
			await eq.locator("annotation").first().textContent(),
		);
		await page.keyboard.press("Escape");
		await expect(view).toHaveCount(0);
		await expect
			.poll(() => page.evaluate(() => document.body.style.overflow))
			.not.toBe("hidden");
		await page.evaluate(() => document.fonts.ready);
		const block = page.locator(".markdown-content h2").nth(3);
		await block.evaluate((el) =>
			window.scrollBy({
				top: el.getBoundingClientRect().top - innerHeight * 0.3 + 6,
				behavior: "instant",
			}),
		);
		await expect
			.poll(() =>
				page.evaluate(() =>
					localStorage.getItem("eitan:position:finite-difference-options"),
				),
			)
			.toBeTruthy();
		await page.goto("/", { waitUntil: "domcontentloaded" });
		await page.goto(article, { waitUntil: "domcontentloaded" });
		await page.evaluate(() => document.fonts.ready);
		await page.locator("[data-resume]").click();
		await expect
			.poll(() =>
				block.evaluate((el) =>
					Math.abs(el.getBoundingClientRect().top - innerHeight * 0.3),
				),
			)
			.toBeLessThan(65);
	});

	test("文末双向引用与图谱定位", async ({ page }) => {
		await page.goto(article, { waitUntil: "domcontentloaded" });
		const block = page.locator(".post-backlinks");
		await expect(block.locator("[data-direction=out] a").first()).toBeVisible();
		await expect(block.locator("[data-direction=in] a").first()).toBeVisible();
		await expect(page.locator("[data-discovery-random]")).toHaveCount(0);
		await block.locator(".graph-link").click();
		await expect(
			page.locator('.node.current[data-node="post:finite-difference-options"]'),
		).toHaveCount(1);
		await expect(page.locator(".focus-detail")).toContainText(
			"有限差分法与欧式期权定价",
		);
		await page.locator(".unpin").click();
		await expect(page.locator(".node.current")).toHaveCount(0);
	});

	test("手机目录触控范围、长公式滚动与搜索关闭", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(article, { waitUntil: "domcontentloaded" });
		await page.locator("#search-switch").click();
		await expect(page.locator("#search-panel input")).toBeFocused();
		await page.locator("#search-panel input").fill("BSM");
		await page.keyboard.press("Escape");
		await expect(page.locator("#search-switch")).toBeFocused();
		await page.locator("#fab-reading-btn button").click();
		await page.locator("#fab-toc-btn button").click();
		const link = page.locator("#floating-toc-tree a").first();
		await expect(link).toBeVisible();
		expect(await link.evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(
			48,
		);
		await link.click();
		await expect(page.locator("#floating-toc-panel")).toBeHidden();
		const row = page.locator(".math-row.more-right").first();
		await expect(row).toBeAttached();
		await row
			.locator(".katex-display")
			.evaluate((el) => (el.scrollLeft = el.scrollWidth));
		await expect(page.locator(".more-left").first()).toBeAttached();
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(390);
	});
});
