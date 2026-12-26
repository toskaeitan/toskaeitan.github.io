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
function curve(from: PlotNode, to: PlotNode, kind: GraphEdge["kind"]) {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const length = Math.hypot(dx, dy);
	const start = from.ringRadius + 1;
	const end = to.ringRadius + (kind === "reference" ? 3 : 1);
	if (length <= start + end) return null;
	const bend = kind === "reference" ? Math.min(35, length * 0.15) : 0;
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
): string {
	const c = curve(from, to, kind);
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
	visible: boolean;
}

// Reserve space for the series and hubs first. Prefer horizontal whitespace
// above or below each point. Side placements keep spokes clear of the text.
// All coordinates are in the graph's own viewBox, independent of pan.
export function placeLabels(
	positions: Map<string, PlotNode>,
	edges: GraphEdge[],
	field: Rect,
	scale: number,
) {
	const nodes = [...positions.values()].sort(
		(a, b) =>
			Number(b.kind === "series") - Number(a.kind === "series") ||
			b.degree - a.degree,
	);
	const labels = new Map<string, GraphLabel>();
	const occupied: Rect[] = nodes.map((n) => {
		const r = n.ringRadius + 4;
		return { x: n.x - r, y: n.y - r, w: 2 * r, h: 2 * r };
	});
	const samples: [number, number][] = [];
	for (const edge of edges) {
		const a = positions.get(edge.source);
		const b = positions.get(edge.target);
		if (!a || !b) continue;
		const c = curve(a, b, edge.kind);
		if (!c) continue;
		const steps = Math.min(
			36,
			Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 10),
		);
		for (let i = 1; i < steps; i++) {
			const t = i / steps;
			const u = 1 - t;
			samples.push([
				u * u * c.start[0] + 2 * u * t * c.cx + t * t * c.end[0],
				u * u * c.start[1] + 2 * u * t * c.cy + t * t * c.end[1],
			]);
		}
	}
	for (const n of nodes) {
		const series = n.kind === "series";
		const w = (n.labelWidth * (series ? 1.1 : 1) + 6) * scale;
		const h = n.lines.length * 19 * scale;
		// Keep the tall ascenders of the serif CJK face above the focus ring,
		// even when titles are magnified to compensate for a narrow viewport.
		const gap = n.ringRadius + Math.max(6, (series ? 8 : 6) * scale);
		const slides = Math.max(0, Math.min(w * 0.32, w / 2 - gap));
		const sides = [
			[0, gap],
			[0, -gap - h],
			[gap + w / 2, -h / 2],
			[-gap - w / 2, -h / 2],
			[slides, gap],
			[-slides, gap],
			[slides, -gap - h],
			[-slides, -gap - h],
		];
		let best = Number.POSITIVE_INFINITY;
		let choice: Rect | undefined;
		for (const [index, [dx, dy]] of sides.entries()) {
			// A title near the frame edge may slide inward as long as it still
			// lines up with its anchor.
			const ideal = n.x + dx - w / 2;
			const x = Math.max(field.x, Math.min(ideal, field.x + field.w - w));
			if (Math.abs(x - ideal) > w * 0.3) continue;
			const y = n.y + dy;
			if (
				x < field.x ||
				y < field.y ||
				x + w > field.x + field.w ||
				y + h > field.y + field.h
			)
				continue;
			if (
				occupied.some(
					(b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y,
				)
			)
				continue;
			let cost = index * (series ? 1.75 : 0.65);
			for (const [px, py] of samples) {
				if (px >= x && px <= x + w && py >= y && py <= y + h) cost++;
				if (cost >= best) break;
			}
			if (cost < best) {
				best = cost;
				choice = { x, y, w, h };
			}
			if (best === 0) break;
		}
		// At overview scales, omit a title only if all eight slots are
		// occupied. Its anchor, accessible name and directory entry remain.
		if (choice) {
			occupied.push({ x: choice.x - 4, y: choice.y - 3, w: w + 8, h: h + 6 });
			labels.set(n.id, {
				x: choice.x + w / 2 - n.x,
				y: choice.y - n.y,
				width: w,
				height: h,
				visible: true,
			});
		} else {
			const x = Math.max(
				field.x + w / 2,
				Math.min(n.x, field.x + field.w - w / 2),
			);
			const y = n.y + gap + h > field.y + field.h ? -gap - h : gap;
			labels.set(n.id, { x: x - n.x, y, width: w, height: h, visible: false });
		}
	}
	return labels;
}
