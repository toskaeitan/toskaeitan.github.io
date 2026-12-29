import type { KatexOptions } from "katex";

type Render = (
	formula: string,
	target: HTMLElement,
	options: KatexOptions,
) => void;

// Only consider short runs of mathematical tokens. Natural language, currency,
// paths, code and existing TeX delimiters are not invitations to rewrite text.
const run =
	/(?:\\[A-Za-z]+|\\[,;! ]|(?<![A-Za-z])(?!(?:is|or|of|to|in|at|as|on|an|if|by)\b)[A-Za-z]{1,2}(?![A-Za-z])|[0-9 \t.,=+*/(){}[\]_|^<>!-])+/g;
const command =
	/\\(?:[dt]?frac|sqrt|sum|prod|lim|i{1,3}nt|partial|infty|nabla|alpha|beta|gamma|delta|theta|sigma|pi|lambda|mu|rho|omega|phi|tau|sin|cos|tan|log|ln|exp|Delta|Gamma|Theta|Phi|Sigma|Omega)\b/;
const power = /[A-Za-z0-9)]\^(?:\d|\{)/;
const excluded =
	"code, pre, kbd, samp, math, .katex, [data-auto-formula], a, textarea, [contenteditable]";

export function findUnmarkedMath(text: string) {
	const matches: { start: number; end: number; formula: string }[] = [];
	if (text.length > 3000 || !/[\\^]/.test(text) || /[^\s]:\\|\x60/.test(text))
		return matches;
	for (const line of text.matchAll(/[^\r\n]+/g)) {
		// Mask just the prices, preserving offsets in the original text node.
		// Do not treat the leading number in an explicitly delimited sum as a price.
		const source = line[0].replace(
			/(?<![\\$])\$[ \t]?\d+(?:,\d{3})*(?:\.\d+)?(?=$|[\s，。；、！？：,;!?]|\p{Script=Han})/gu,
			(amount, offset: number, lineText: string) => {
				const rest = lineText.slice(offset + amount.length);
				if (/^[ \t]*[+*/=^-].*?\$/.test(rest)) return amount;
				return "·".repeat(amount.length);
			},
		);
		const markers = [...source.matchAll(/\$+/g)];
		if (
			markers.length > 1 ||
			(markers[0] && (markers[0][0].length > 2 || /\\\$|\$\s*\d/.test(source)))
		)
			continue;
		for (const match of source.matchAll(run)) {
			const formula = match[0]
				.trim()
				.replace(/^[.,]+\s*|[.,]+$/g, "")
				.trim();
			if (
				formula.length > 768 ||
				!(
					command.test(formula) ||
					(power.test(formula) && /[=<>]/.test(formula))
				)
			)
				continue;
			if (
				/\\(?:def|gdef|edef|let|newcommand|renewcommand|providecommand|html\w*|href|url|includegraphics|class|style|color|rule|require)\b/i.test(
					formula,
				)
			)
				continue;
			let start = line.index + match.index + match[0].indexOf(formula);
			let end = start + formula.length;
			if (markers[0]) {
				const left = line.index + markers[0].index;
				const right = left + markers[0][0].length;
				if (right <= start && !text.slice(right, start).trim()) start = left;
				else if (left >= end && !text.slice(end, left).trim()) end = right;
				else continue;
			}
			matches.push({ start, end, formula });
			if (matches.length >= 12) return matches;
		}
	}
	return matches;
}

export function commentMath(render: Render) {
	const seen = new WeakMap<Text, string>();
	function replace(node: Text, text: string, parts: Node[] = [node]) {
		if (seen.get(node) === text) return;
		seen.set(node, text);
		const fragment = document.createDocumentFragment();
		let cursor = 0;
		for (const { start, end, formula } of findUnmarkedMath(text)) {
			const display =
				parts[0]?.previousSibling === null &&
				parts.at(-1)?.nextSibling === null &&
				!text.slice(0, start).trim() &&
				/^[.\s]*$/.test(text.slice(end));
			const target = document.createElement("span");
			try {
				render(display ? formula + text.slice(end).trim() : formula, target, {
					displayMode: display,
					output: "mathml",
					throwOnError: true,
					trust: false,
					strict: "error",
					maxSize: 12,
					maxExpand: 300,
				});
			} catch {
				continue;
			}
			target.dataset.autoFormula = display ? "block" : "inline";
			fragment.append(text.slice(cursor, start), target);
			cursor = display ? text.length : end;
		}
		if (!cursor) return;
		fragment.append(text.slice(cursor));
		for (const part of parts.slice(1)) part.parentNode?.removeChild(part);
		node.replaceWith(fragment);
	}
	return (container: HTMLElement) => {
		for (const box of container.querySelectorAll(
			".wl-cards .wl-content, .wl-preview",
		)) {
			// Markdown can interpret paired carets in a polynomial as a single
			// superscript. Only rejoin that precise shape, never arbitrary elements.
			for (const sup of box.querySelectorAll("p > sup")) {
				const a = sup.previousSibling;
				const b = sup.nextSibling;
				if (
					!(a instanceof Text) ||
					!(b instanceof Text) ||
					sup.closest(excluded) ||
					sup.childElementCount
				)
					continue;
				if (
					!/[A-Za-z)]$/.test(a.data) ||
					!/^\d+[+-][a-z]$/i.test(sup.textContent ?? "") ||
					!/^\d+\s*=/.test(b.data)
				)
					continue;
				replace(a, `${a.data}^${sup.textContent}^${b.data}`, [a, sup, b]);
			}
			const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
			const leaves: Text[] = [];
			while (walker.nextNode()) {
				const leaf = walker.currentNode as Text;
				if (/[\\^]/.test(leaf.data) && !leaf.parentElement?.closest(excluded))
					leaves.push(leaf);
			}
			for (const leaf of leaves) replace(leaf, leaf.data);
		}
	};
}
