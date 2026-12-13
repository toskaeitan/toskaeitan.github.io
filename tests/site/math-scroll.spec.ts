import { expect, test } from "@playwright/test";

test("fast scrolling preserves display math layout", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/posts/bsm-european-options/");
	const math = page.locator(".custom-md .katex-display");
	await expect(math.first()).toHaveAttribute(
		"data-scrollbar-initialized",
		"true",
	);
	await page.waitForFunction(
		() =>
			getComputedStyle(document.documentElement)
				.getPropertyValue("--mc-primary")
				.trim() &&
			[...document.querySelectorAll<HTMLElement>(".onload-animation")].every(
				(el) =>
					el.offsetParent === null || getComputedStyle(el).opacity === "1",
			),
	);
	await page.evaluate(() => document.fonts.ready.then(() => true));
	const positions = () =>
		math.evaluateAll((nodes) =>
			nodes.map((node) =>
				Math.round(node.getBoundingClientRect().top + scrollY),
			),
		);
	const before = await positions();
	expect(before.length).toBeGreaterThan(10);
	for (let i = 0; i < 15; i++) await page.mouse.wheel(0, 1100);
	await math.last().scrollIntoViewIfNeeded();
	await expect(math.last()).toHaveAttribute(
		"data-scrollbar-initialized",
		"true",
	);
	expect(await positions()).toEqual(before);
});
