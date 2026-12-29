// Memos and Eitan Editor both consume the same offsets. Never run Markdown
// unescaping on a TeX environment: it would turn the row separator into "\".
export function displayMath(text) {
	const found = [];
	let fence = "";
	let block = null;
	let env = null;
	let ticks = "";
	const lines = text.matchAll(/[^\n]+|\n/g);
	for (const { 0: line, index } of lines) {
		if (line === "\n") continue;
		const trimmed = line.trim();
		if (fence) {
			if (trimmed.startsWith(fence) && !trimmed.replaceAll(fence[0], ""))
				fence = "";
			continue;
		}
		if (block) {
			if (trimmed === "$$") {
				found.push({
					from: block.from,
					to: index + line.length,
					source: text.slice(block.content, index).trim(),
					marked: true,
				});
				block = null;
			}
			continue;
		}
		const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
		if (marker) {
			fence = marker[1];
			env = null;
			ticks = "";
			continue;
		}
		if (trimmed === "$$" && !ticks) {
			env = null;
			block = { from: index, content: index + line.length };
			continue;
		}
		if (!env && /^(?: {4}|\t)/.test(line)) continue;
		for (const token of line.matchAll(
			/`+|\\\\|\\(begin|end)\{(aligned|gathered|cases|[bpvBV]?matrix|smallmatrix|split)\}/g,
		)) {
			const [value, kind, name] = token;
			if (value.startsWith("`")) {
				if (!ticks) ticks = value;
				else if (ticks === value) ticks = "";
				env = null;
				continue;
			}
			if (ticks || !kind) continue;
			const pos = index + token.index;
			if (kind === "begin") {
				if (!env) {
					if (
						/(?:\$|\\\[|\\\()\s*$/.test(text.slice(Math.max(0, pos - 128), pos))
					)
						continue;
					env = { from: pos, name };
				}
			} else if (env?.name === name) {
				const to = pos + value.length;
				const source = text.slice(env.from, to);
				if (source.length <= 20000 && !/\$|\n\s*\n/.test(source))
					found.push({ from: env.from, to, source, marked: false });
				env = null;
			}
		}
	}
	return found;
}

export function wrapDisplayMath(text) {
	let output = "";
	let offset = 0;
	for (const { from, to, source, marked } of displayMath(text)) {
		if (marked) continue;
		const before = text.slice(offset, from);
		output += before;
		if (output && !output.endsWith("\n\n"))
			output += output.endsWith("\n") ? "\n" : "\n\n";
		output += `$$\n${source}\n$$`;
		if (to < text.length && !text.startsWith("\n\n", to))
			output += text[to] === "\n" ? "\n" : "\n\n";
		offset = to;
	}
	return output + text.slice(offset);
}
