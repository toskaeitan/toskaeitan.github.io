import type { GraphNode, GraphEdge } from "@utils/post-graph";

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

// A deterministic starting position also provides a linked, server-rendered map.
export function positionGraph(
	groups: GraphNode[][],
	width: number,
	height: number,
): Map<string, PlotNode> {
	const positions = new Map<string, PlotNode>();
	const total = groups.reduce((sum, group) => sum + group.length, 0);
	let offset = 0;
	for (const group of groups) {
		const angle =
			((offset + group.length / 2) / total) * 2 * Math.PI + Math.PI / 2;
		const spread = groups.length > 1 ? 0.27 : 0;
		const homeX = width * (0.5 + spread * Math.cos(angle));
		const homeY = height * (0.46 + spread * Math.sin(angle));
		group.forEach((node, i) => {
			const theta = i * 2.39996;
			const radius = 34 * Math.sqrt(i);
			positions.set(node.id, {
				...node,
				homeX,
				homeY,
				x: homeX + Math.cos(theta) * radius,
				y: homeY + Math.sin(theta) * radius,
				lines: wrapTitle(node.title, 130),
			});
		});
		offset += group.length;
	}
	return positions;
}

export function simulateGraph(
	nodes: PlotNode[],
	edges: GraphEdge[],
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
			forceCollide<PlotNode>((node) =>
				node.lines.length > 1 ? 56 : 49,
			).iterations(2),
		)
		.force("x", forceX<PlotNode>((node) => node.homeX).strength(0.085))
		.force("y", forceY<PlotNode>((node) => node.homeY).strength(0.085))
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
	if (!length) return "";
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
	return `M ${clip(from, 9)} Q ${cx} ${cy} ${clip(to, to.kind === "series" ? 14 : 10)}`;
}
