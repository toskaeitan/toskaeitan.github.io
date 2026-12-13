import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";

// Native overflow is present before hydration. Never reparent math on scroll:
// changing a display's margins moves every subsequent line in a long post.
export function initKaTeXScrollbars(root: ParentNode = document): void {
	const label = i18n(I18nKey.formulaScrollable);
	for (const element of root.querySelectorAll<HTMLElement>(".katex-display")) {
		if (element.dataset.scrollbarInitialized === "true") continue;
		element.setAttribute("role", "group");
		element.setAttribute("aria-label", label);
		element.dataset.scrollbarInitialized = "true";
	}
}
