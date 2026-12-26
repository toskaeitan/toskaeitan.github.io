import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Check actual screen coordinates after font shaping and all SVG transforms.
// This is independent of the planner's conservative Bézier intersection test.
async function expectClearLinks(page: Page) {
	const chart = page.locator(".drawing");
	await expect(chart.locator("clipPath,mask,[clip-path]")).toHaveCount(0);
	const hits = await chart.evaluate((svg) => {
		const titles = [...svg.querySelectorAll(".node text")]
			.filter((el) => getComputedStyle(el).visibility === "visible")
			.map((el) => ({
				title: el.textContent,
				box: el.getBoundingClientRect(),
			}));
		const hits = new Set<string | null>();
		for (const path of svg.querySelectorAll<SVGPathElement>("path.edge")) {
			const matrix = path.getScreenCTM();
			if (!matrix) throw new Error("Missing graph transform");
			const length = path.getTotalLength();
			for (let d = 0; d <= length; d += 1) {
				const point = path.getPointAtLength(d).matrixTransform(matrix);
				for (const { box, title } of titles) {
					if (
						point.x >= box.left &&
						point.x <= box.right &&
						point.y >= box.top &&
						point.y <= box.bottom
					)
						hits.add(title);
				}
			}
		}
		return [...hits];
	});
	expect(hits).toEqual([]);
}

test.describe("文章图谱", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/graph/", { waitUntil: "domcontentloaded" });
		await expect(page.locator(".graph-card .zoom")).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
	});

	test("标题避开整条连线，聚焦没有空位的节点时在工具栏读标题", async ({
		page,
	}) => {
		const graph = page.locator(".graph-card");
		const nodes = graph.locator(".node");
		const links = graph.locator("path.edge");
		expect(await links.count()).toBeGreaterThan(0);
		await expectClearLinks(page);
		// Zooming out makes the available caption slots scarcer.
		for (let i = 0; i < 3; i++)
			await graph.getByRole("button", { name: "缩小" }).click();
		const node = nodes
			.filter({ has: page.locator("text[visibility=hidden]") })
			.first();
		await node.focus();
		await expect(graph.locator(".focus-detail strong")).toHaveText(
			(await node.getAttribute("aria-label")) ?? "",
		);
		await expect(node.locator("text")).toBeHidden();
		await expectClearLinks(page);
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
		await expectClearLinks(page);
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
		await expect(series.locator("text:visible")).toHaveCount(
			await series.count(),
		);
		const target = graph.locator('[data-node="post:bsm-european-options"]');
		await target.focus();
		await expect(graph.locator(".edge.linked").first()).toBeAttached();
		await expect(graph.locator("animateMotion")).toHaveCount(0);
		const titles = graph.locator(".node text:visible");
		await expectClearLinks(page);
		const linkCount = await graph.locator(".node:not(.hub)").count();
		const scale = graph.locator("button.scale");
		const baseline = await scale.innerText();
		const before = await titles.count();
		await graph.getByRole("button", { name: "放大" }).click();
		await expect(scale).not.toHaveText(baseline);
		expect(await titles.count()).toBeGreaterThanOrEqual(before);
		await expectClearLinks(page);
		await scale.click();
		await expect(scale).toHaveText(baseline);
		await graph.locator("summary").click();
		await expect(graph.locator(".directory-row li a")).toHaveCount(linkCount);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(390);
	});
});
