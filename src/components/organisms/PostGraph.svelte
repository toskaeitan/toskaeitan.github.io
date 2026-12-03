<script lang="ts">
import Icon from "@components/atoms/display/Icon.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { onMount, untrack } from "svelte";
import { zoomIdentity } from "d3-zoom";
import { bindGraphGestures, minZoom, maxZoom } from "./post-graph-gestures";
import { edgePath, positionGraph, simulateGraph, type PlotNode } from "./post-graph-layout";
import type { GraphNode, GraphEdge } from "@utils/post-graph";

let { nodes, edges, colorHues = {} }: {
	nodes: GraphNode[];
	edges: GraphEdge[];
	colorHues?: Record<string, number>;
} = $props();
let hidden = $state<string[]>([]);
let camera = $state.raw(zoomIdentity);
const zoom = $derived(camera.k);
let width = $state(760);
let ready = $state(false);
let drawing = $state<SVGSVGElement>();
let gestures: ReturnType<typeof bindGraphGestures> | undefined;
let simulation: ReturnType<typeof simulateGraph> | undefined;
let bodies = new Map<string, PlotNode>();
let live = $state.raw<Map<string, PlotNode>>();
let reduced = $state(false);
let active = $state("");
const groups = $derived.by(() => {
	const byGroup = new Map<string, GraphNode[]>();
	for (const node of nodes) {
		const list = byGroup.get(node.group) ?? [];
		list.push(node);
		byGroup.set(node.group, list);
	}
	return [...byGroup.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
});
function groupColor(name: string, hue: number | undefined): string {
	if (hue === undefined || !Number.isFinite(hue)) {
		let hash = 2166136261;
		for (const character of name) {
			hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 16777619);
		}
		hue = (hash >>> 0) % 360;
	}
	return `oklch(from var(--primary) l max(c, 0.11) ${hue})`;
}
const colors = $derived(new Map(groups.map(([name]) => [name, groupColor(name, colorHues[name])])));
const visible = $derived(groups.filter(([key]) => !hidden.includes(key)));
const plotWidth = $derived(Math.max(500, width || 760));
const plotHeight = $derived(width < 600 ? 670 : 500);
const seed = $derived(positionGraph(visible.map(([, list]) => list), plotWidth, plotHeight));
const connections = $derived(edges.filter(e => seed.has(e.source) && seed.has(e.target)));
const positions = $derived(live ?? seed);
const lines = $derived.by(() => connections.flatMap((edge) => {
	const from = positions.get(edge.source);
	const to = positions.get(edge.target);
	return from && to ? [{ ...edge, path: edgePath(from, to, edge.kind) }] : [];
}));
const related = $derived.by(() => {
	const ids = new Set([active]);
	for (const edge of lines) {
		if (edge.source === active) ids.add(edge.target);
		if (edge.target === active) ids.add(edge.source);
	}
	return ids;
});
const posts = $derived(nodes.filter((node) => node.kind === "post").length);

onMount(() => {
	const preference = matchMedia("(prefers-reduced-motion: reduce)");
	function update() { reduced = preference.matches; }
	update();
	preference.addEventListener("change", update);
	ready = true;
	return () => preference.removeEventListener("change", update);
});
$effect(() => {
	const element = drawing;
	if (!element) return;
	gestures = bindGraphGestures(element, {
		node: id => bodies.get(id),
		camera: view => { camera = view; },
		move(node, x, y) {
			node.x = node.fx = x;
			node.y = node.fy = y;
			paintPositions();
			if (!reduced) simulation?.alphaTarget(0.22).restart();
		},
		release(node) {
			node.fx = node.fy = null;
			simulation?.alphaTarget(0);
			if (reduced) {
				simulation?.alpha(0.4).tick(120);
				paintPositions();
			}
		},
	});
	return () => { gestures?.destroy(); gestures = undefined; };
});
$effect(() => {
	if (!ready) return;
	const initial = seed;
	const links = connections;
	const quiet = reduced;
	bodies = new Map([...initial].map(([id, node]) => [id, { ...node }]));
	const engine = simulateGraph([...bodies.values()], links);
	simulation = engine;
	if (quiet) engine.tick(150);
	paintPositions();
	if (!quiet) engine.on("tick", paintPositions).restart();
	untrack(() => gestures?.frame(zoomIdentity));
	return () => { engine.stop(); };
});
// D3 mutates nodes in place. Give each keyed SVG anchor a new value per frame
// so labels, hit targets and incident edges share the same coordinates.
function paintPositions() {
	live = new Map([...bodies].map(([id, node]) => [id, { ...node }]));
}
function toggle(name: string) {
	active = "";
	hidden = hidden.includes(name) ? hidden.filter((key) => key !== name) : [...hidden, name];
}
function resetView() {
	if (!positions.size) return;
	const points = [...positions.values()];
	const left = Math.min(...points.map(p => p.x - 73));
	const right = Math.max(...points.map(p => p.x + 73));
	const top = Math.min(...points.map(p => p.y - 22));
	const bottom = Math.max(...points.map(p => p.y + 30 + p.lines.length * 19));
	const scale = Math.max(minZoom, Math.min(1, plotWidth / (right-left), plotHeight / (bottom-top)));
	gestures?.frame(zoomIdentity.translate(plotWidth/2, plotHeight/2).scale(scale)
		.translate(-(left+right)/2, -(top+bottom)/2));
}
function keydown(event: KeyboardEvent) {
	if (event.ctrlKey || event.metaKey || event.altKey) return;
	switch (event.key) {
		case "+": case "=": gestures?.scaleTo(zoom * 1.25); break;
		case "-": gestures?.scaleTo(zoom / 1.25); break;
		case "0": resetView(); break;
		case "ArrowLeft": gestures?.pan(40, 0); break;
		case "ArrowRight": gestures?.pan(-40, 0); break;
		case "ArrowUp": gestures?.pan(0, 40); break;
		case "ArrowDown": gestures?.pan(0, -40); break;
		default: return;
	}
	event.preventDefault();
}
</script>

<section class="graph-card">
	<header>
		<h1>{i18n(I18nKey.graphTitle)}</h1>
		<span>{posts} {i18n(I18nKey.postsCount)}</span>
	</header>
	{#if groups.length}
		<div class="filters" role="group" aria-label={i18n(I18nKey.graphGroups)}>
			{#each groups as [name] (name)}
				<button type="button" class="group m3-state-layer" disabled={!ready} aria-pressed={!hidden.includes(name)} style:--ink={colors.get(name)} onclick={() => toggle(name)}>
					<span class="swatch" aria-hidden="true"></span>{name}
				</button>
			{/each}
		</div>
	{/if}
	<div class="map" bind:clientWidth={width}>
		{#if seed.size}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (The map scrolls horizontally and vertically using the keyboard.) -->
			<div class="viewport" onkeydown={keydown} role="region" aria-label={i18n(I18nKey.graphView)} tabindex="0">
				<svg class="drawing" bind:this={drawing} width="100%" height={Math.round(plotHeight * (width || 760) / plotWidth)} viewBox={`0 0 ${plotWidth} ${plotHeight}`} role="group" aria-label={i18n(I18nKey.graphTitle)}>
					<defs>
						<marker id="graph-reference-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
							<path d="M0 0 8 4 0 8Z" fill="var(--edge-ink)" />
						</marker>
					</defs>
					<g class="camera" transform={camera.toString()}>
					{#each lines as edge}
						<path class="edge" class:membership={edge.kind === "membership"} class:muted={active && active !== edge.source && active !== edge.target} d={edge.path} marker-end={edge.kind === "reference" ? "url(#graph-reference-arrow)" : undefined} aria-hidden="true" />
					{/each}
					{#each positions.values() as node (node.id)}
						<a class="node" data-node={node.id} class:adjacent={active && related.has(node.id)} href={node.url} aria-label={node.title} onpointerenter={() => active = node.id} onpointerleave={() => active = ""} onfocus={() => active = node.id} onblur={() => active = ""} style:--ink={colors.get(node.group)}>
							<title>{node.title}</title>
							<g transform={`translate(${node.x} ${node.y})`}>
								<circle class="hit" r="24" />
								<circle class="ring" r={node.kind === "series" ? 15 : 11} />
								{#if node.kind === "series"}
									<path class="dot" d="M0 -10 10 0 0 10 -10 0Z" />
								{:else}
									<circle class="dot" r="6.5" />
								{/if}
								<text class:series={node.kind === "series"} text-anchor="middle" aria-hidden="true">
									{#each node.lines as line, index}
										<tspan x="0" y={25 + index * 19}>{line}</tspan>
									{/each}
								</text>
							</g>
						</a>
					{/each}
					</g>
				</svg>
			</div>
		{:else}
			<p class="empty" role="status">{i18n(I18nKey.graphEmpty)}</p>
		{/if}
	</div>
	{#if ready && seed.size}<p class="gesture-hint">{i18n(I18nKey.graphGestures)}</p>{/if}
	<div class="tools">
		<div class="edge-key">
			<span><i class="line-key reference-key"></i>{i18n(I18nKey.graphReferences)}</span>
			<span><i class="line-key membership-key"></i>{i18n(I18nKey.graphMembership)}</span>
		</div>
		{#if ready && seed.size}
			<div class="zoom">
				<button type="button" disabled={zoom <= minZoom} aria-label={i18n(I18nKey.graphZoomOut)} title={i18n(I18nKey.graphZoomOut)} onclick={() => gestures?.scaleTo(zoom / 1.25)}><Icon icon="material-symbols:zoom-out-rounded" /></button>
				<button type="button" class="scale" title={i18n(I18nKey.graphReset)} aria-label={`${Math.round(zoom * 100)}% · ${i18n(I18nKey.graphReset)}`} onclick={resetView}>{Math.round(zoom * 100)}%</button>
				<button type="button" disabled={zoom >= maxZoom} aria-label={i18n(I18nKey.graphZoomIn)} title={i18n(I18nKey.graphZoomIn)} onclick={() => gestures?.scaleTo(zoom * 1.25)}><Icon icon="material-symbols:zoom-in-rounded" /></button>
			</div>
		{/if}
	</div>
	{#if visible.length}
		<details class="directory">
			<summary>{i18n(I18nKey.graphArticles)}</summary>
			{#each visible as [name, members] (name)}
				<div class="directory-row" style:--ink={colors.get(name)}>
					<strong><span class="swatch"></span>{name}</strong>
					<ul>{#each members as node (node.id)}<li><a href={node.url}>{node.title}</a></li>{/each}</ul>
				</div>
			{/each}
		</details>
	{/if}
</section>

<style>
.graph-card {
	--field: var(--surface-container-low);
	--edge-ink: color-mix(in oklab, var(--on-surface-variant) 76%, var(--field));
	padding: clamp(1rem, 3vw, 2rem); min-width: 0; background: var(--card-bg);
	border-radius: var(--shape-corner-l); color: var(--on-surface);
}
header { display: flex; align-items: baseline; gap: 1rem; flex-wrap: wrap; }
h1 { margin: 0; font: var(--m3e-type-headline-medium); font-weight: 700; }
header > span, .edge-key, .directory-row { color: var(--on-surface-variant); font: var(--m3e-type-body-small); }
.filters { display: flex; flex-wrap: wrap; gap: .45rem; margin: 1.15rem 0 .85rem; }
button, summary, a { -webkit-tap-highlight-color: transparent; }
.group { display: inline-flex; align-items: center; gap: .45rem; min-height: 36px; padding: .35rem .7rem; border: 1px solid var(--outline-variant); border-radius: var(--shape-corner-full); font: var(--m3e-type-label-medium); color: var(--on-surface); cursor: pointer; }
.group[aria-pressed=true] { border-color: color-mix(in oklab, var(--ink) 40%, var(--outline-variant)); background: color-mix(in oklab, var(--ink) 8%, var(--card-bg)); }
.swatch { display: inline-block; width: .66rem; height: .66rem; border: 1.5px solid var(--ink); border-radius: 50%; background: var(--ink); flex: none; }
.group[aria-pressed=false] .swatch { background: transparent; }
.map { border: 1px solid var(--outline-variant); border-radius: var(--shape-corner-m); background-color: var(--field); background-image: radial-gradient(color-mix(in oklab, var(--on-surface) 12%, transparent) .7px, transparent .85px); background-position: 8px 8px; background-size: 16px 16px; overflow: hidden; }
.viewport { overflow: hidden; }
.drawing { display: block; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
.drawing:active, .drawing:active .node { cursor: grabbing; }
.edge { fill: none; stroke: var(--edge-ink); stroke-width: 1.15; pointer-events: none; }
.edge.membership { stroke-dasharray: 3 5; }
.edge.muted { opacity: .18; }
.node { cursor: pointer; }
.hit { fill: transparent; }
.dot { fill: var(--ink); stroke: var(--field); stroke-width: 1.5; }
.ring { fill: var(--field); stroke: transparent; stroke-width: 2; }
.node:hover .ring, .node:focus-visible .ring, .node.adjacent .ring { stroke: var(--ink); }
.node:focus-visible text, .node:hover text { text-decoration: underline; }
.node text { fill: var(--on-surface); stroke: var(--field); stroke-width: 5; stroke-linejoin: round; paint-order: stroke; font: var(--m3e-type-body-large); font-weight: 500; }
.node text.series { font-weight: 700; }
.gesture-hint { margin: .45rem 0 0; font: var(--m3e-type-body-small); color: var(--on-surface-variant); }
.tools,.edge-key,.edge-key span,.zoom { display: flex; align-items: center; }
.tools { justify-content: space-between; gap: .5rem 1rem; flex-wrap: wrap; margin-top: .55rem; }
.edge-key { gap: 1rem; flex-wrap: wrap; }
.edge-key span { gap: .38rem; }
.line-key { width: 1.7rem; height: 0; border-top: 1.5px solid var(--edge-ink); position: relative; }
.reference-key::after { content: ""; position: absolute; right: 0; top: -3.5px; width: 6px; height: 6px; border-right: 1.5px solid; border-top: 1.5px solid; transform: rotate(45deg); }
.membership-key { border-top-style: dashed; }
.zoom { gap: .1rem; }
.zoom button { display: grid; place-items: center; min-width: 38px; min-height: 38px; border-radius: var(--shape-corner-full); color: var(--on-surface-variant); cursor: pointer; }
.zoom button:hover, .zoom button:focus-visible { background: var(--surface-container-high); }
.zoom button:disabled { opacity: .4; cursor: default; }
.zoom :global(svg) { width: 1.22rem; height: 1.22rem; }
.scale { font: var(--m3e-type-label-small); font-variant-numeric: tabular-nums; }
.directory { border-top: 1px solid var(--outline-variant); margin-top: .85rem; padding-top: .8rem; }
.directory summary { width: fit-content; cursor: pointer; font: var(--m3e-type-label-large); }
.directory-row { margin-top: 1rem; }
.directory-row strong { display: inline-flex; align-items: center; gap: .5rem; color: var(--on-surface); }
.directory-row ul { padding-left: 1.18rem; line-height: 1.85; }
.directory-row a:hover,.directory-row a:focus-visible { text-decoration: underline; }
.empty { padding: 3rem 1rem; text-align: center; color: var(--on-surface-variant); }
button:focus-visible, summary:focus-visible, .viewport:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
</style>
