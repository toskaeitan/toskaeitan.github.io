import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Check the SVG after font shaping, including labels that used to be hidden.
async function expectReadableTitles(page: Page) {
	const chart = page.locator(".drawing");
	await expect(chart.locator(".node").first()).toBeAttached();
	await expect
		.poll(() =>
			chart.evaluate((svg) => {
				const links = svg.querySelector(".links");
				const boxes: DOMRect[] = [];
				const failures: string[] = [];
				for (const node of svg.querySelectorAll(".node")) {
					const title = node.getAttribute("aria-label") ?? "";
					const text = node.querySelector("text");
					if (
						!text ||
						!links ||
						!(
							links.compareDocumentPosition(text) &
							Node.DOCUMENT_POSITION_FOLLOWING
						)
					) {
						failures.push(title);
						continue;
					}
					const style = getComputedStyle(text);
					const box = text.getBoundingClientRect();
					if (
						style.visibility !== "visible" ||
						!box.width ||
						!box.height ||
						style.stroke === "none" ||
						!style.paintOrder.startsWith("stroke") ||
						text.textContent?.replace(/\s/g, "") !== title.replace(/\s/g, "") ||
						boxes.some(
							(b) =>
								b.left < box.right &&
								b.right > box.left &&
								b.top < box.bottom &&
								b.bottom > box.top,
						)
					)
						failures.push(title);
					boxes.push(box);
				}
				return failures;
			}),
		)
		.toEqual([]);
}

test.describe("文章图谱", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/graph/", { waitUntil: "domcontentloaded" });
		await expect(page.locator(".graph-card .zoom")).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		await page.waitForFunction(
			() =>
				getComputedStyle(document.documentElement)
					.getPropertyValue("--mc-primary")
					.trim()
					.startsWith("#") &&
				[...document.querySelectorAll<HTMLElement>(".onload-animation")].every(
					(el) => !el.offsetParent || getComputedStyle(el).opacity === "1",
				),
		);
	});

	test("每个标题都在连线上方，缩小和聚焦时仍显示完整名称", async ({ page }) => {
		const graph = page.locator(".graph-card");
		expect(await graph.locator("path.edge").count()).toBeGreaterThan(0);
		await expectReadableTitles(page);
		for (let i = 0; i < 3; i++)
			await graph.getByRole("button", { name: "缩小" }).click();
		await expectReadableTitles(page);
		for (const slug of ["vandermonde-matrix", "trinomial-tree-amm"]) {
			const node = graph.locator(`[data-node="post:${slug}"]`);
			await node.focus();
			await expect(graph.locator(".focus-detail strong")).toHaveText(
				(await node.getAttribute("aria-label")) ?? "",
			);
			await expect(node.locator("text")).toBeVisible();
		}
	});

	test("图谱在深浅配色下均可访问", async ({ page }) => {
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
		await expectReadableTitles(page);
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
		await expectReadableTitles(page);
		const linkCount = await graph.locator(".node:not(.hub)").count();
		const scale = graph.locator("button.scale");
		const baseline = await scale.innerText();
		await graph.getByRole("button", { name: "放大" }).click();
		await expect(scale).not.toHaveText(baseline);
		await expectReadableTitles(page);
		await scale.click();
		await expect(scale).toHaveText(baseline);
		await expectReadableTitles(page);
		await graph.locator("summary").click();
		await expect(graph.locator(".directory-row li a")).toHaveCount(linkCount);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(390);
	});
});
