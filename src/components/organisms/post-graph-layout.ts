import type { GraphEdge, GraphNode } from "@utils/post-graph";
import {
	forceCollide,
	forceLink,
	forceManyBody,
	forceSimulation,
	forceX,
	forceY,
	type Simulation,
	type SimulationNodeDatum,
} from "d3-force";

export interface PlotNode extends GraphNode, SimulationNodeDatum {
	homeX: number;
	homeY: number;
	x: number;
	y: number;
	degree: number;
	radius: number;
	ringRadius: number;
	lines: string[];
	labelWidth: number;
}

// Balance the lines in a title. Keep names such as Crank–Nicolson together.
function wrapTitle(title: string): string[] {
	const tokens = title.match(/[a-z0-9]+(?:[–-][a-z0-9]+)*|./giu) ?? [];
	const widths = tokens.map((token) =>
		token === " " ? 0.28 : /^[a-z0-9]/i.test(token) ? token.length * 0.56 : 1,
	);
	const breaks: number[] = [];
	const costs = [0];
	for (let end = 1; end <= tokens.length; end++) {
		let length = 0;
		costs[end] = Number.POSITIVE_INFINITY;
		for (let start = end - 1; start >= 0; start--) {
			length += widths[start];
			if (length > 10.25 && start < end - 1) break;
			// Prefer a space or a conjunction to a break inside a phrase.
			const atWord =
				start === 0 ||
				/[与\s]/.test(tokens[start]) ||
				/[的 ]/.test(tokens[start - 1]);
			const cost = costs[start] + (10 - length) ** 2 + (atWord ? 0 : 15);
			if (cost < costs[end]) {
				costs[end] = cost;
				breaks[end] = start;
			}
		}
	}
	const lines: string[] = [];
	for (let end = tokens.length; end > 0; ) {
		const start = breaks[end];
		lines.unshift(tokens.slice(start, end).join("").trim());
		end = start;
	}
	return lines;
}

// A deterministic starting position also provides a linked, server-rendered map.
export function positionGraph(
	groups: GraphNode[][],
	edges: GraphEdge[],
	width: number,
	height: number,
): { positions: Map<string, PlotNode>; connections: GraphEdge[] } {
	// Each visible link counts once at either end, regardless of direction.
	const degree = new Map<string, number>();
	for (const node of groups.flat()) degree.set(node.id, 0);
	const connections: GraphEdge[] = [];
	for (const edge of edges) {
		const from = degree.get(edge.source);
		const to = degree.get(edge.target);
		if (from === undefined || to === undefined) continue;
		connections.push(edge);
		degree.set(edge.source, from + 1);
		degree.set(edge.target, to + 1);
	}

	// Scale area linearly, keeping isolated posts visible and even the
	// largest diamond and its focus ring inside the 24px hit radius.
	const minRadius = 4.5;
	const maxRadius = 12;
	const maxDegree = Math.max(1, ...degree.values());
	const areaStep = Math.min(11, (maxRadius ** 2 - minRadius ** 2) / maxDegree);
	const positions = new Map<string, PlotNode>();
	const total = degree.size;
	const portrait = width < height;
	const spreadX = groups.length > 1 ? (portrait ? 0.14 : 0.28) : 0;
	const spreadY = groups.length > 1 ? (portrait ? 0.31 : 0.245) : 0;
	let offset = 0;
	for (const group of groups) {
		const angle =
			((offset + group.length / 2) / total) * 2 * Math.PI + Math.PI / 2;
		const homeX = width * (0.5 + spreadX * Math.cos(angle));
		const homeY = height * (0.46 + spreadY * Math.sin(angle));
		group.forEach((node, i) => {
			const theta = i * 2.39996;
			const distance = 34 * Math.sqrt(i);
			const connectionsAtNode = degree.get(node.id) ?? 0;
			const circleRadius = Math.sqrt(
				minRadius ** 2 + areaStep * connectionsAtNode,
			);
			// A diamond with half-diagonal r has area 2r².
			const radius =
				node.kind === "series"
					? circleRadius * Math.sqrt(Math.PI / 2)
					: circleRadius;
			const lines = wrapTitle(node.title);
			const labelWidth = Math.max(
				0,
				...lines.map((line) =>
					Array.from(line).reduce(
						(width, char) =>
							width + (/\s/.test(char) ? 4 : /[a-z0-9–]/i.test(char) ? 9 : 15),
						0,
					),
				),
			);
			positions.set(node.id, {
				...node,
				homeX,
				homeY,
				x: homeX + Math.cos(theta) * distance,
				y: homeY + Math.sin(theta) * distance,
				degree: connectionsAtNode,
				radius,
				ringRadius: radius + (node.kind === "series" ? 6 : 3),
				lines,
				labelWidth,
			});
		});
		offset += group.length;
	}
	return { positions, connections };
}

// A long title may collide with a neighbour even when their circles are clear.
// Resolve the smallest overlap first and skip distant pairs along the x axis.
function separateLabels(nodes: PlotNode[]) {
	const sorted = [...nodes].sort((a, b) => a.x - b.x);
	const reach = Math.max(0, ...nodes.map((n) => n.labelWidth)) + 16;
	for (let i = 0; i < sorted.length; i++) {
		const a = sorted[i];
		for (let j = i + 1; j < sorted.length; j++) {
			const b = sorted[j];
			const dx = b.x - a.x;
			if (dx > reach) break;
			const [upper, lower] = a.y < b.y ? [a, b] : [b, a];
			const dy = lower.y - upper.y;
			const bottom = upper.ringRadius + upper.lines.length * 19 + 6;
			const labelGap = lower.ringRadius + 3;
			const overlapY = bottom + lower.ringRadius + 8 - dy;
			if (overlapY <= 0) continue;
			const overlapX =
				upper.labelWidth / 2 +
				(dy + labelGap < bottom + 8 ? lower.labelWidth / 2 : lower.ringRadius) +
				12 -
				dx;
			if (overlapX <= 0) continue;
			if (overlapX < overlapY) {
				a.vx = (a.vx ?? 0) - overlapX * 0.35;
				b.vx = (b.vx ?? 0) + overlapX * 0.35;
			} else {
				upper.vy = (upper.vy ?? 0) - overlapY * 0.35;
				lower.vy = (lower.vy ?? 0) + overlapY * 0.35;
			}
		}
	}
}

export function simulateGraph(
	nodes: PlotNode[],
	edges: GraphEdge[],
	portrait: boolean,
): Simulation<PlotNode, undefined> {
	// D3 replaces link endpoint IDs with node objects; keep the content data immutable.
	const links = edges.map((edge) => ({ ...edge }));
	return forceSimulation(nodes)
		.force(
			"links",
			forceLink<PlotNode, GraphEdge>(links)
				.id((node) => node.id)
				.distance((edge) => (edge.kind === "membership" ? 115 : 158))
				.strength((edge) => (edge.kind === "membership" ? 0.15 : 0.042)),
		)
		.force("charge", forceManyBody().strength(-250))
		.force(
			"labels",
			forceCollide<PlotNode>(
				(node) => 42 + node.ringRadius + (node.lines.length - 1) * 4,
			).iterations(2),
		)
		.force("titles", () => separateLabels(nodes))
		.force(
			"x",
			forceX<PlotNode>((node) => node.homeX).strength(portrait ? 0.25 : 0.115),
		)
		.force(
			"y",
			forceY<PlotNode>((node) => node.homeY).strength(portrait ? 0.095 : 0.12),
		)
		.alphaDecay(0.038)
		.velocityDecay(0.42)
		.stop();
}

// Share the same quadratic curve between the renderer and the label planner.
function curve(
	from: PlotNode,
	to: PlotNode,
	kind: GraphEdge["kind"],
	offset?: number,
) {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const length = Math.hypot(dx, dy);
	const start = from.ringRadius + 1;
	const end = to.ringRadius + (kind === "reference" ? 3 : 1);
	if (length <= start + end) return null;
	const bend =
		offset === undefined
			? kind === "reference"
				? Math.min(35, length * 0.15)
				: 0
			: Math.min(260, length) * offset;
	const cx = (from.x + to.x) / 2 - (dy / length) * bend;
	const cy = (from.y + to.y) / 2 + (dx / length) * bend;
	const clip = (node: PlotNode, radius: number) => {
		const distance = Math.hypot(cx - node.x, cy - node.y);
		return [
			node.x + ((cx - node.x) / distance) * radius,
			node.y + ((cy - node.y) / distance) * radius,
		];
	};
	return { start: clip(from, start), cx, cy, end: clip(to, end) };
}

// Clip at the node boundary. Reciprocal references bow to opposite sides.
export function edgePath(
	from: PlotNode,
	to: PlotNode,
	kind: GraphEdge["kind"],
	offset?: number,
): string {
	const c = curve(from, to, kind, offset);
	return c ? `M ${c.start} Q ${c.cx} ${c.cy} ${c.end}` : "";
}

interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface GraphLabel {
	x: number;
	y: number;
	width: number;
	height: number;
	scale: number;
}

// Return false only when the whole Bézier lies outside the padded label.
// Each half stays in the convex hull of its control points. Subdivide any
// ambiguous hull instead of sampling the curve and missing short crossings.
function intersects(
	box: Rect,
	x0: number,
	y0: number,
	cx: number,
	cy: number,
	x1: number,
	y1: number,
	depth = 0,
): boolean {
	const right = box.x + box.w;
	const bottom = box.y + box.h;
	if (
		Math.max(x0, cx, x1) < box.x ||
		Math.min(x0, cx, x1) > right ||
		Math.max(y0, cy, y1) < box.y ||
		Math.min(y0, cy, y1) > bottom
	)
		return false;
	const x = (x0 + 2 * cx + x1) / 4;
	const y = (y0 + 2 * cy + y1) / 4;
	// Treat a grazing curve as a collision even at the subdivision limit.
	if (depth >= 12 || (x >= box.x && x <= right && y >= box.y && y <= bottom))
		return true;
	return (
		intersects(box, x0, y0, (x0 + cx) / 2, (y0 + cy) / 2, x, y, depth + 1) ||
		intersects(box, x, y, (cx + x1) / 2, (cy + y1) / 2, x1, y1, depth + 1)
	);
}

export type TextBounds = Pick<DOMRect, "x" | "y" | "width" | "height">;

// Try close, centred positions first, then slide along the four sides of
// the point. Never move a caption so far that it looks like a different node's.
function* labelOffsets(w: number, h: number, gap: number) {
	for (const d of [gap, gap + 10, gap + 20]) {
		for (const offset of [0, 0.24, -0.24, 0.46, -0.46, 0.65, -0.65]) {
			yield [offset * w, d];
			yield [offset * w, -d - h];
			yield [d + w / 2, (offset - 0.5) * h];
			yield [-d - w / 2, (offset - 0.5) * h];
		}
	}
}

interface GraphPlan {
	labels: Map<string, GraphLabel>;
	bends: Map<GraphEdge, number | undefined>;
}

// Offer a few smooth alternatives to a straight or shallow connection.
// Opposite references keep opposite sides, so the two arrows stay distinct.
function alternatives(positions: Map<string, PlotNode>, edges: GraphEdge[]) {
	const directions = new Set(
		edges.map((e) => JSON.stringify([e.source, e.target])),
	);
	return edges.flatMap((edge) => {
		const a = positions.get(edge.source);
		const b = positions.get(edge.target);
		if (!a || !b) return [];
		const reciprocal = directions.has(
			JSON.stringify([edge.target, edge.source]),
		);
		const offsets = reciprocal
			? [undefined, 0.05, 0.3, 0.48]
			: [
					undefined,
					edge.kind === "membership" ? 0.15 : 0,
					-0.15,
					0.3,
					-0.3,
					0.48,
					-0.48,
				];
		const options = offsets.flatMap((offset) => {
			const c = curve(a, b, edge.kind, offset);
			if (!c) return [];
			return [
				{
					offset,
					hits: (box: Rect) =>
						intersects(
							box,
							c.start[0],
							c.start[1],
							c.cx,
							c.cy,
							c.end[0],
							c.end[1],
						),
				},
			];
		});
		return options.length ? [{ edge, options }] : [];
	});
}

const COLLISION_PENALTY = 10_000;

export function planGraph(
	positions: Map<string, PlotNode>,
	edges: GraphEdge[],
	field: Rect,
	scale: number,
	metrics?: ReadonlyMap<string, TextBounds>,
): GraphPlan {
	// Nodes near the frame have fewer possible placements.
	const nearEdge = (n: PlotNode) =>
		Math.min(n.y - field.y, field.y + field.h - n.y) <
			n.ringRadius + 5 + n.lines.length * 19 * scale ||
		Math.min(n.x - field.x, field.x + field.w - n.x) <
			(n.labelWidth * scale) / 2;
	const nodes = [...positions.values()].sort(
		(a, b) =>
			Number(b.kind === "series") - Number(a.kind === "series") ||
			Number(nearEdge(b)) - Number(nearEdge(a)) ||
			b.degree - a.degree,
	);
	const labels = new Map<string, GraphLabel>();
	const occupied: Rect[] = nodes.map((n) => {
		const r = n.ringRadius * 1.2 + 2;
		return { x: n.x - r, y: n.y - r, w: 2 * r, h: 2 * r };
	});
	const links = alternatives(positions, edges);
	for (const n of nodes) {
		const size = metrics?.get(n.id);
		const width =
			size?.width ?? n.labelWidth * (n.kind === "series" ? 1.12 : 1);
		const height = size?.height ?? n.lines.length * 19 + 5;
		const gap = n.ringRadius * 1.2 + 5;
		const preferred = Math.min(scale, field.w / width, field.h / height);
		let best = Number.POSITIVE_INFINITY;
		let chosen: Rect | undefined;
		// Prefer normal type. Compact only a crowded title, never the whole map.
		// A crossing costs less than a collision with a node or another title.
		for (const factor of [1, 0.92, 0.84, 0.76, 0.68]) {
			const fontScale = preferred * factor;
			const w = width * fontScale;
			const h = height * fontScale;
			let rank = 0;
			for (const [dx, dy] of labelOffsets(w, h, gap)) {
				let cost = rank++;
				if (cost >= best) break;
				const idealX = n.x + dx - w / 2;
				const idealY = n.y + dy;
				const x = Math.max(field.x, Math.min(idealX, field.x + field.w - w));
				const y = Math.max(field.y, Math.min(idealY, field.y + field.h - h));
				cost += Math.abs(x - idealX) + Math.abs(y - idealY);
				// Keep the title close enough to identify its own node.
				const distance = Math.hypot(
					Math.max(0, x - n.x, n.x - x - w),
					Math.max(0, y - n.y, n.y - y - h),
				);
				cost += Math.max(0, distance - gap) * 2;
				for (const b of occupied) {
					const overlapX = Math.min(x + w, b.x + b.w) - Math.max(x, b.x);
					const overlapY = Math.min(y + h, b.y + b.h) - Math.max(y, b.y);
					if (overlapX > 0 && overlapY > 0)
						cost += COLLISION_PENALTY + overlapX * overlapY;
				}
				if (cost >= best) continue;
				const box = { x: x - 4, y: y - 4, w: w + 8, h: h + 8 };
				for (const link of links) {
					const index = link.options.findIndex((option) => !option.hits(box));
					cost += index < 0 ? 8 : index;
					if (cost >= best) break;
				}
				if (cost < best) {
					best = cost;
					chosen = box;
					labels.set(n.id, {
						x: x + w / 2 - n.x,
						y: y - n.y,
						width: w,
						height: h,
						scale: fontScale,
					});
				}
			}
			if (best < COLLISION_PENALTY) break;
		}
		if (!chosen) continue;
		const box = chosen;
		occupied.push(box);
		// Prefer curves avoiding earlier titles. When all curves intersect this
		// title, retain the routes and paint the caption above them.
		for (const link of links) {
			const clear = link.options.filter((option) => !option.hits(box));
			if (clear.length) link.options = clear;
		}
	}
	return {
		labels,
		bends: new Map(links.map(({ edge, options }) => [edge, options[0].offset])),
	};
}
