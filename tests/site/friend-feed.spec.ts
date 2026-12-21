import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { getFriendsList } from "../../src/data/friends";

const friends = getFriendsList();
const sample = Array.from({ length: 5 }, (_, index) => ({
	friend: friends[(index + 1) % 2].id,
	title: `测试文章 ${index}`,
	url: `https://example.org/articles/${index}`,
	date: new Date(Date.now() - (index + 1) * 86400000).toISOString(),
}));

test.beforeEach(async ({ page }) => {
	await page.route("**/friend-feed.json", (route) =>
		route.fulfill({ json: sample }),
	);
});
test("按最近发文时间排列博主，每组文章倒序，打开文章不记录阅读状态", async ({
	page,
	context,
}) => {
	await context.route("https://example.org/**", (route) =>
		route.fulfill({ body: "article" }),
	);
	await page.goto("/friends/", { waitUntil: "domcontentloaded" });
	await expect(page.locator(".friend-card")).toHaveCount(friends.length);
	const feed = page.getByRole("button", { name: "友站动态" });
	await expect(
		page.locator("astro-island:not([ssr]) .friend-section .mode"),
	).toHaveCount(1);
	await feed.click();
	await expect(page).toHaveURL(/view=feed/);
	const posts = page.locator(".feed .article");
	await expect(posts).toHaveCount(sample.length);
	await expect(page.locator(".feed")).not.toContainText(/已读|未读/);
	await expect(page.locator(".feed .dot")).toHaveCount(0);
	const groups = page.locator(".feed .group");
	await expect(groups).toHaveCount(2);
	await expect(groups.locator("h2 strong")).toHaveText([
		friends[1].title,
		friends[0].title,
	]);
	await expect(groups.first().locator(".name")).toHaveText([
		sample[0].title,
		sample[2].title,
		sample[4].title,
	]);
	await expect(groups.first().locator(".author")).toHaveAttribute(
		"href",
		friends[1].siteurl,
	);
	await expect(posts.first()).toHaveAttribute("href", sample[0].url);
	await expect(page.locator(".feed select, .choices")).toHaveCount(0);
	const popup = page.waitForEvent("popup");
	await posts.first().click();
	await (await popup).close();
	expect(
		await page.evaluate(() => localStorage.getItem("eitan:friend-feed:read")),
	).toBeNull();
	await expect(page.locator(".feed")).not.toContainText(/已读|未读/);
	await page.reload({ waitUntil: "domcontentloaded" });
	await expect(posts).toHaveCount(sample.length);
	await expect(page.locator(".feed .seen, .feed .dot")).toHaveCount(0);
	await page.getByRole("button", { name: "友链列表" }).click();
	await expect(page).not.toHaveURL(/view=feed/);
	await page.locator(".friend-section__search input").fill(friends[0].title);
	await expect(page.locator(".friend-card")).toHaveCount(1);
});
test("手机窄屏、加载失败重试、无障碍", async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.route(
		"**/friend-feed.json",
		(route) => route.fulfill({ status: 503 }),
		{ times: 1 },
	);
	await page.goto("/friends/?view=feed");
	await page.locator(".feed button").click();
	await expect(page.locator(".feed .article")).toHaveCount(sample.length);
	await expect(page.locator(".feed")).toBeVisible();
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
	await page.waitForFunction(
		() =>
			getComputedStyle(document.documentElement)
				.getPropertyValue("--mc-primary")
				.trim().length > 0 &&
			[...document.querySelectorAll(".onload-animation")].every(
				(el) =>
					!(el as HTMLElement).offsetParent ||
					getComputedStyle(el).opacity === "1",
			),
	);
	const scan = await new AxeBuilder({ page }).include(".friend-page").analyze();
	expect(scan.violations.map((v) => v.id)).toEqual([]);
});

test("从更多进入友链默认显示动态，键盘可切换列表和动态", async ({ page }) => {
	await page.goto("/");
	const openFriends = async () => {
		await page
			.locator("button.top-app-bar__nav-link")
			.filter({ hasText: "更多" })
			.click();
		await page.getByRole("menuitem", { name: "友链" }).click();
	};
	await openFriends();
	await expect(
		page.locator("astro-island:not([ssr]) .friend-section .mode"),
	).toHaveCount(1);
	await expect(page).toHaveURL(/\/friends\/\?view=feed$/);
	await expect(page.getByRole("button", { name: "友站动态" })).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(page.locator(".feed .article")).toHaveCount(sample.length);
	await page.getByRole("button", { name: "友链列表" }).press("Enter");
	await expect(page.locator(".friend-card")).toHaveCount(friends.length);
	await page.getByRole("button", { name: "友站动态" }).press("Enter");
	await expect(page.getByRole("button", { name: "友站动态" })).toBeFocused();
	await expect(page.locator(".feed .article")).toHaveCount(sample.length);
	await expect(page.locator(".feed .article").first()).toHaveCSS(
		"display",
		"flex",
	);

	await page.getByRole("button", { name: "友链列表" }).click();
	await expect(page).toHaveURL(/\/friends\/$/);
	await openFriends();
	await expect(page.locator(".feed .article")).toHaveCount(sample.length);
});

test("近 90 天没有新文章时保留友链列表，隐藏动态筛选", async ({ page }) => {
	await page.route("**/friend-feed.json", (route) =>
		route.fulfill({ json: [] }),
	);
	await page.goto("/friends/?view=feed", { waitUntil: "domcontentloaded" });
	await expect(page.locator(".feed .feedback")).toBeVisible();
	await expect(page.locator(".feed select")).toHaveCount(0);
	await page.getByRole("button", { name: "友链列表" }).click();
	await expect(page.locator(".friend-card")).toHaveCount(friends.length);
});
