import type { GraphNode, GraphEdge } from "@utils/post-graph";

export interface PlotNode extends GraphNode {
	x: number;
	y: number;
	lines: string[];
}

// Approximate advances in em. Preserve whole Latin words where they fit.
function wrapTitle(title: string, width: number): string[] {
	const limit = width / 16;
	const lines: string[] = [];
	let line = "";
	let length = 0;
	for (const token of title.match(/[A-Za-z0-9]+|./gu) ?? []) {
		const advance = /^[\x20-\x7e]+$/.test(token) ? token.length * 0.58 : 1;
		if (line && length + advance > limit) {
			lines.push(line.trimEnd());
			line = "";
			length = 0;
		}
		if (!line && !token.trim()) continue;
		line += token;
		length += advance;
	}
	if (line.trim()) lines.push(line.trim());
	return lines;
}

function arrangeGroup(nodes: GraphNode[], width: number) {
	const hub = nodes.find((node) => node.kind === "series");
	const articles = nodes.filter((node) => node !== hub);
	const maxColumns = Math.max(2, Math.floor(width / 220));
	const columns = Math.max(
		1,
		Math.ceil(
			articles.length / Math.max(1, Math.ceil(articles.length / maxColumns)),
		),
	);
	const rows: GraphNode[][] = [];
	for (let i = 0; i < articles.length; i += columns) {
		rows.push(articles.slice(i, i + columns));
	}
	if (hub) rows.splice(Math.floor(rows.length / 2), 0, [hub]);

	const placed: PlotNode[] = [];
	let y = 23;
	for (const row of rows) {
		const cell = width / row.length;
		let textRows = 1;
		row.forEach((node, index) => {
			const lines = wrapTitle(node.title, Math.min(cell - 18, 252));
			textRows = Math.max(textRows, lines.length);
			placed.push({ ...node, x: cell * (index + 0.5), y, lines });
		});
		y += 49 + textRows * 19;
	}
	return { placed, height: y - 12 };
}

export function positionGraph(
	groups: GraphNode[][],
	width: number,
): { positions: Map<string, PlotNode>; height: number } {
	const positions = new Map<string, PlotNode>();
	let left = 0;
	let top = 10;
	let rowHeight = 0;
	for (const nodes of groups) {
		let fraction = 1;
		if (nodes.length === 1) fraction = width >= 620 ? 0.25 : 0.5;
		else if (nodes.length <= 3 && width >= 620) fraction = 0.5;
		if (left + fraction > 1) {
			top += rowHeight;
			left = 0;
			rowHeight = 0;
		}
		const group = arrangeGroup(nodes, width * fraction);
		for (const node of group.placed) {
			positions.set(node.id, {
				...node,
				x: node.x + left * width,
				y: node.y + top,
			});
		}
		left += fraction;
		rowHeight = Math.max(group.height, rowHeight);
	}
	return { positions, height: top + rowHeight + 8 };
}

// Clip at the node boundary. Reciprocal references bow to opposite sides.
export function edgePath(
	from: PlotNode,
	to: PlotNode,
	kind: GraphEdge["kind"],
): string {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const length = Math.hypot(dx, dy);
	if (!length) return "";
	const bend = kind === "reference" ? Math.min(65, length * 0.3) : 0;
	const cx = (from.x + to.x) / 2 - (dy / length) * bend;
	const cy = (from.y + to.y) / 2 + (dx / length) * bend;
	const clip = (node: PlotNode, radius: number) => {
		const distance = Math.hypot(cx - node.x, cy - node.y);
		return [
			node.x + ((cx - node.x) / distance) * radius,
			node.y + ((cy - node.y) / distance) * radius,
		];
	};
	return `M ${clip(from, 9)} Q ${cx} ${cy} ${clip(to, to.kind === "series" ? 14 : 10)}`;
}
