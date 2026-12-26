import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("文章图谱", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/graph/", { waitUntil: "domcontentloaded" });
		await expect(page.locator(".graph-card .zoom")).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
	});

	test("图谱在深浅配色下均可访问", async ({ page }) => {
		await page.waitForFunction(() =>
			getComputedStyle(document.documentElement)
				.getPropertyValue("--mc-primary")
				.trim()
				.startsWith("#"),
		);
		// Eitan fixes the default theme. Exercise the alternate palette only in this page.
		for (const dark of [true, false]) {
			await page.evaluate(async (dark) => {
				document.documentElement.classList.toggle("dark", dark);
				await new Promise(requestAnimationFrame);
				await Promise.all(
					document
						.getAnimations()
						.filter((a) => a.effect?.getComputedTiming().iterations === 1)
						.map((a) => a.finished.catch(() => {})),
				);
			}, dark);
			const scan = await new AxeBuilder({ page })
				.include(".graph-card")
				.analyze();
			expect(
				scan.violations.map((v) => ({
					id: v.id,
					nodes: v.nodes.map((n) => n.target),
				})),
			).toEqual([]);
		}
	});

	test("聚焦文章时显示引用方向，切换系列后可恢复完整图谱", async ({ page }) => {
		const nodes = page.locator(".drawing .node");
		const total = await nodes.count();
		const target = page.locator('[data-node="post:bsm-european-options"]');
		await target.locator(".dot").hover();
		await expect(page.locator(".focus-detail")).toContainText("BSM 方程");
		await expect(page.locator(".edge.linked").first()).toBeAttached();
		await expect(page.locator(".edge.muted").first()).toBeAttached();
		const group = page.locator(".filters button").filter({ hasText: "金融" });
		await group.click();
		await expect(target).toHaveCount(0);
		await expect(group).toHaveAttribute("aria-pressed", "false");
		await group.click();
		await expect(nodes).toHaveCount(total);
		await page.mouse.move(0, 0);
		await target.focus();
		await expect(page.locator(".focus-detail")).toContainText("BSM 方程");
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/posts\/bsm-european-options\/$/);
	});

	test("小屏保留系列名与文章列表，缩放和复位不影响链接", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		const graph = page.locator(".graph-card");
		const series = graph.locator(".node.hub");
		await expect(series.locator("text")).toHaveCount(await series.count());
		const target = graph.locator('[data-node="post:bsm-european-options"]');
		await target.focus();
		await expect(graph.locator(".edge.linked").first()).toBeAttached();
		await expect(graph.locator("animateMotion")).toHaveCount(0);
		const titles = graph.locator(".node text");
		const linkCount = await graph.locator(".node:not(.hub)").count();
		const scale = graph.locator("button.scale");
		const baseline = await scale.innerText();
		const before = await titles.count();
		await graph.getByRole("button", { name: "放大" }).click();
		await expect(scale).not.toHaveText(baseline);
		expect(await titles.count()).toBeGreaterThanOrEqual(before);
		await scale.click();
		await expect(scale).toHaveText(baseline);
		await graph.locator("summary").click();
		await expect(graph.locator(".directory-row li a")).toHaveCount(linkCount);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(390);
	});
});
