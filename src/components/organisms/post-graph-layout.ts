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
	const minRadius = 5;
	const maxRadius = 14;
	const maxDegree = Math.max(1, ...degree.values());
	const areaStep = Math.min(16, (maxRadius ** 2 - minRadius ** 2) / maxDegree);
	const positions = new Map<string, PlotNode>();
	const total = degree.size;
	const portrait = width < height;
	const spreadX = groups.length > 1 ? (portrait ? 0.14 : 0.31) : 0;
	const spreadY = groups.length > 1 ? (portrait ? 0.29 : 0.21) : 0;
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
				ringRadius: radius + 3,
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
				.distance((edge) => (edge.kind === "membership" ? 103 : 134))
				.strength((edge) => (edge.kind === "membership" ? 0.09 : 0.055)),
		)
		.force("charge", forceManyBody().strength(-250))
		.force(
			"labels",
			forceCollide<PlotNode>(
				(node) => 33 + node.ringRadius + (node.lines.length - 1) * 5,
			).iterations(2),
		)
		.force("titles", () => separateLabels(nodes))
		.force(
			"x",
			forceX<PlotNode>((node) => node.homeX).strength(portrait ? 0.22 : 0.09),
		)
		.force(
			"y",
			forceY<PlotNode>((node) => node.homeY).strength(portrait ? 0.11 : 0.15),
		)
		.alphaDecay(0.038)
		.velocityDecay(0.42)
		.stop();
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
	const start = from.ringRadius + 1;
	const end = to.ringRadius + (kind === "reference" ? 3 : 1);
	if (length <= start + end) return "";
	const bend = kind === "reference" ? Math.min(22, length * 0.12) : 0;
	const cx = (from.x + to.x) / 2 - (dy / length) * bend;
	const cy = (from.y + to.y) / 2 + (dx / length) * bend;
	const clip = (node: PlotNode, radius: number) => {
		const distance = Math.hypot(cx - node.x, cy - node.y);
		return [
			node.x + ((cx - node.x) / distance) * radius,
			node.y + ((cy - node.y) / distance) * radius,
		];
	};
	return `M ${clip(from, start)} Q ${cx} ${cy} ${clip(to, end)}`;
}
