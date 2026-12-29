import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { lockPageScroll } from "./scroll-lock";

const copy = async (source: string) => {
	try {
		await navigator.clipboard.writeText(source);
		return true;
	} catch {
		return false;
	}
};

function required<T extends Element>(root: ParentNode, selector: string): T {
	const element = root.querySelector<T>(selector);
	if (!element) throw new Error(`Missing formula control: ${selector}`);
	return element;
}

function inspect(
	template: HTMLTemplateElement,
	math: HTMLElement,
	source: string,
	showSource = false,
) {
	const dialog = required<HTMLDialogElement>(
		template.content,
		"dialog",
	).cloneNode(true) as HTMLDialogElement;
	const canvas = required<HTMLElement>(dialog, ".math-canvas");
	const formula = math.cloneNode(true) as HTMLElement;
	formula.removeAttribute("role");
	formula.removeAttribute("tabindex");
	formula.removeAttribute("aria-label");
	canvas.append(formula);
	const minus = required<HTMLButtonElement>(dialog, "[data-minus]");
	const plus = required<HTMLButtonElement>(dialog, "[data-plus]");
	const field = required<HTMLTextAreaElement>(dialog, "textarea");
	const action = required<HTMLButtonElement>(dialog, "[data-copy]");
	const output = required<HTMLOutputElement>(dialog, "output");
	let zoom = 150;
	function render() {
		formula.style.fontSize = `${zoom}%`;
		output.textContent = `${zoom}%`;
		minus.disabled = zoom <= 75;
		plus.disabled = zoom >= 300;
	}
	function select() {
		field.hidden = false;
		field.value = source;
		field.select();
		action.textContent = i18n(I18nKey.copyFailed);
	}
	minus.onclick = () => {
		zoom -= 25;
		render();
	};
	plus.onclick = () => {
		zoom += 25;
		render();
	};
	action.onclick = async () => {
		if (await copy(source)) action.textContent = i18n(I18nKey.copySuccess);
		else select();
	};
	required<HTMLButtonElement>(dialog, "[data-close]").onclick = () =>
		dialog.close();
	dialog.onclick = (event) => {
		if (event.target === dialog) dialog.close();
	};
	const leave = () => dialog.close();
	document.body.append(dialog);
	render();
	dialog.showModal();
	const release = lockPageScroll();
	document.addEventListener("swup:visit:start", leave);
	dialog.onclose = () => {
		document.removeEventListener("swup:visit:start", leave);
		release();
		dialog.remove();
	};
	if (showSource) select();
}

function updateEdges(display: HTMLElement) {
	const row = display.parentElement;
	if (!row) return;
	row.classList.toggle("more-left", display.scrollLeft > 2);
	row.classList.toggle(
		"more-right",
		display.scrollWidth - display.clientWidth - display.scrollLeft > 2,
	);
}

let observer: ResizeObserver | undefined;
function observe(display: HTMLElement, math: HTMLElement) {
	if (!observer) {
		observer = new ResizeObserver((entries) => {
			for (const { target } of entries) {
				const display = target.closest<HTMLElement>(".katex-display");
				if (display?.isConnected) {
					updateEdges(display);
					// Check the rendered expression, not the full-width KaTeX wrapper.
					const base = display.querySelector(".katex-html > .base:last-child");
					const space = base
						? display.getBoundingClientRect().right -
							base.getBoundingClientRect().right
						: 0;
					display.parentElement?.classList.toggle(
						"tight",
						space < 46 || display.scrollWidth > display.clientWidth,
					);
				} else observer?.unobserve(target);
			}
		});
		document.addEventListener("swup:content:replace", () =>
			observer?.disconnect(),
		);
	}
	observer.observe(display);
	observer.observe(math);
	display.addEventListener("scroll", () => updateEdges(display), {
		passive: true,
	});
}

// Keep native, selectable KaTeX including MathML. The action bar never takes
// space away from the formula and the enlarged view is created only on demand.
export function initKaTeXScrollbars(root: ParentNode = document): void {
	const template =
		document.querySelector<HTMLTemplateElement>("#formula-tools");
	for (const display of root.querySelectorAll<HTMLElement>(".katex-display")) {
		if (display.dataset.scrollbarInitialized === "true") continue;
		display.dataset.scrollbarInitialized = "true";
		display.setAttribute("role", "group");
		display.setAttribute("aria-label", i18n(I18nKey.formulaScrollable));
		const math = display.querySelector<HTMLElement>(":scope > .katex");
		const source = math?.querySelector(
			'annotation[encoding="application/x-tex"]',
		)?.textContent;
		if (
			!template ||
			!math ||
			!source ||
			!display.closest(".post-card .markdown-content")
		)
			continue;
		const row = document.createElement("span");
		row.className = "math-row";
		const button = required<HTMLButtonElement>(
			template.content,
			"button",
		).cloneNode(true) as HTMLButtonElement;
		const notice = document.createElement("span");
		notice.className = "math-notice";
		notice.setAttribute("role", "status");
		display.before(row);
		row.append(display, button, notice);
		display.tabIndex = 0;
		display.setAttribute(
			"aria-label",
			`${i18n(I18nKey.viewFormula)} · ${i18n(I18nKey.formulaScrollable)}`,
		);
		display.addEventListener("keydown", (event) => {
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				inspect(template, math, source);
			}
		});
		display.addEventListener("click", (event) => {
			if (
				!window.getSelection()?.isCollapsed ||
				(event.target as Element).closest("a")
			)
				return;
			inspect(template, math, source);
		});
		button.onclick = async () => {
			if (await copy(source)) {
				notice.textContent = i18n(I18nKey.copySuccess);
				setTimeout(() => (notice.textContent = ""), 1600);
			} else if (button.isConnected) inspect(template, math, source, true);
		};
		observe(display, math);
	}
}
