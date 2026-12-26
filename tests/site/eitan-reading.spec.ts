import { expect, type Page, test } from "@playwright/test";

const article = "/posts/finite-difference-options/";
const reader = "#fab-reading-btn button";

async function visit(page: Page) {
	await page.goto(article, { waitUntil: "domcontentloaded" });
	await page.evaluate(() => document.fonts.ready);
}

test.describe("Eitan 文章阅读", () => {
	test("切换版宽，保留公式字号和阅读位置，优先关闭目录", async ({ page }) => {
		await visit(page);
		const body = page.locator("body");
		const metrics = () =>
			page
				.locator(".post-card .custom-md")
				.first()
				.evaluate((el) => ({
					width: el.clientWidth,
					font: getComputedStyle(el).fontSize,
					leading: getComputedStyle(el).lineHeight,
					math: getComputedStyle(el.getElementsByClassName("katex")[0])
						.fontSize,
				}));
		const normal = await metrics();
		await page.locator(reader).click();
		await expect(body).toHaveAttribute("data-reading", "standard");
		await expect(page.locator("#sidebar")).toBeHidden();
		await expect(page.locator("#top-row")).toBeHidden();
		await expect(page.locator("#reading-exit")).toBeFocused();
		expect(await metrics()).toEqual(normal);
		const heading = page.locator(".custom-md h2").nth(3);
		await heading.evaluate((el) =>
			window.scrollBy({
				top: el.getBoundingClientRect().top - innerHeight / 3 + 8,
				behavior: "instant",
			}),
		);
		const y = await heading.evaluate((el) => el.getBoundingClientRect().top);
		await page.locator("#reading-width").click();
		await expect(page.locator("#reading-width")).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		const wide = await metrics();
		expect(wide.width).toBeGreaterThan(normal.width);
		expect(wide).toEqual({ ...normal, width: wide.width });
		expect(
			Math.abs(
				(await heading.evaluate((el) => el.getBoundingClientRect().top)) - y,
			),
		).toBeLessThan(3);
		await page.locator("#fab-toc-btn button").click();
		const toc = page.locator("#floating-toc-panel");
		await expect(toc).toHaveAttribute("aria-hidden", "false");
		await expect(toc.locator("a").first()).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(toc).toHaveAttribute("aria-hidden", "true");
		await expect(body).toHaveAttribute("data-reading", "wide");
		await page.keyboard.press("Escape");
		await expect(page.locator(reader)).toBeFocused();
		await expect(page.locator("#sidebar")).toBeVisible();
	});

	test("文章间保留宽版，回到首页时复原", async ({ page }) => {
		await visit(page);
		await page.locator(reader).click();
		await page.locator("#reading-width").click();
		await page.waitForFunction(() => Boolean(window.swup?.hooks), undefined, {
			polling: 150,
		});
		const next = "/posts/implicit-crank-nicolson/";
		await page.locator(`.custom-md a[href="${next}"]`).first().click();
		await expect(page).toHaveURL(new RegExp(`${next}$`));
		await expect(
			page.locator(".post-card [data-pagefind-meta=title]").first(),
		).toContainText("Crank");
		await expect(page.locator("body")).toHaveAttribute("data-reading", "wide");
		await page.evaluate(() => window.swup?.navigate("/"));
		await expect(
			page.locator('#swup-container[data-current-page="home"]'),
		).toBeAttached();
		await expect(page.locator("body")).not.toHaveAttribute("data-reading");
		await expect(page.locator(reader)).toBeHidden();
		await expect(page.locator("#reading-exit")).toBeHidden();
	});

	test("手机仅保留目录和退出，滚动后仍可退出", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await visit(page);
		await page.locator(reader).click();
		await expect(page.locator("#reading-width")).toBeHidden();
		await expect(page.locator("#fab-toc-btn button")).toBeVisible();
		await page.mouse.wheel(0, 700);
		await page.waitForFunction(() => scrollY > 300);
		await expect(page.locator("#floating-controls")).toHaveCSS("opacity", "1");
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(375);
		await page.locator("#reading-exit").click();
		await expect(page.locator(reader)).toBeFocused();
		await expect(page.locator("#floating-controls")).not.toHaveClass(
			/fab-scroll-hidden/,
		);
	});

	test("图片请求失败后允许多次手动重试，恢复原图和尺寸", async ({ page }) => {
		let requests = 0;
		await page.route("**/euro-grid-dark.svg", (route) =>
			++requests < 3 ? route.abort() : route.continue(),
		);
		await visit(page);
		const fallback = page.locator(".image-failed-inline").first();
		const retry = fallback.getByRole("button", { name: "重试" });
		await expect(retry).toBeVisible();
		const bounds = (element: Element) => {
			const { top, width } = element.getBoundingClientRect();
			return { offset: Math.round(top + window.scrollY), width };
		};
		const size = await fallback.evaluate(bounds);
		expect(requests).toBe(1);
		await retry.click();
		await expect(retry).toBeEnabled();
		expect(requests).toBe(2);
		await retry.click();
		await expect(fallback).toHaveCount(0);
		const image = page.locator('img[src$="euro-grid-dark.svg"]');
		await expect(image).toBeVisible();
		expect(
			await image.evaluate((el: HTMLImageElement) => el.naturalWidth),
		).toBeGreaterThan(0);
		expect(await image.evaluate(bounds)).toEqual(size);
		expect(requests).toBe(3);
	});

	test("调用系统分享时只传文章标题与路径，用户取消时不报错", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "share", {
				value: async (data: ShareData) => {
					document.body.dataset.shared = JSON.stringify(data);
					throw new DOMException("cancel", "AbortError");
				},
			});
		});
		await page.goto(`${article}?preview=true#demo`, {
			waitUntil: "domcontentloaded",
		});
		const card = page.locator("[data-article-share]");
		await card.scrollIntoViewIfNeeded();
		await card.getByRole("button", { name: "系统分享" }).click();
		const data = await page.locator("body").getAttribute("data-shared");
		expect(JSON.parse(data ?? "null")).toEqual({
			title: "有限差分法与欧式期权定价",
			url: new URL(article, page.url()).href,
		});
		await expect(page.getByText("分享失败，请尝试复制链接。")).toHaveCount(0);
		await expect(card.getByRole("button", { name: "复制链接" })).toHaveCount(0);
	});

	test("不支持系统分享时保留标题复制和海报，Esc 先关闭海报", async ({
		page,
	}) => {
		await page.addInitScript(() =>
			Object.defineProperty(navigator, "share", { value: undefined }),
		);
		await visit(page);
		await page.locator(reader).click();
		await expect(page.locator("#copy-post-link")).toBeVisible();
		const card = page.locator("[data-article-share]");
		await card.scrollIntoViewIfNeeded();
		await card.getByRole("button", { name: "生成海报" }).click();
		await expect(card.getByRole("button", { name: "系统分享" })).toHaveCount(0);
		await expect(page.locator(".share-poster-preview__img")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(page.locator("dialog.m3-dialog")).toBeHidden();
		await expect(page.locator("body")).toHaveAttribute(
			"data-reading",
			"standard",
		);
	});
});
