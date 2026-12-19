<script lang="ts">
import Icon from "@components/atoms/display/Icon.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import type { GraphEdge, GraphNode } from "@utils/post-graph";
import { zoomIdentity } from "d3-zoom";
import { onMount, untrack } from "svelte";
import { bindGraphGestures, maxZoom, minZoom } from "./post-graph-gestures";
import {
	edgePath,
	type PlotNode,
	positionGraph,
	simulateGraph,
} from "./post-graph-layout";

let {
	nodes,
	edges,
	colorHues = {},
}: {
	nodes: GraphNode[];
	edges: GraphEdge[];
	colorHues?: Record<string, number>;
} = $props();
let hidden = $state<string[]>([]);
let camera = $state.raw(zoomIdentity);
const zoom = $derived(camera.k);
let width = $state(760);
let height = $state(580);
let ready = $state(false);
let stage = $state<HTMLDivElement>();
let canExpand = $state(false);
let expanded = $state(false);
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
	return [...byGroup.entries()].sort(
		(a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
	);
});
function groupColor(name: string, colorHue: number | undefined): string {
	let hue = colorHue;
	if (hue === undefined || !Number.isFinite(hue)) {
		let hash = 2166136261;
		for (const character of name) {
			hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 16777619);
		}
		hue = (hash >>> 0) % 360;
	}
	return `oklch(from var(--primary) calc(l * 0.94) max(c, 0.12) ${hue})`;
}
const colors = $derived(
	new Map(groups.map(([name]) => [name, groupColor(name, colorHues[name])])),
);
const visible = $derived(groups.filter(([key]) => !hidden.includes(key)));
const plotWidth = $derived(Math.max(500, width || 760));
const plotHeight = $derived(
	Math.round(((height || 580) * plotWidth) / (width || 760)),
);
const { positions: seed, connections } = $derived(
	positionGraph(
		visible.map(([, list]) => list),
		edges,
		plotWidth,
		plotHeight,
	),
);
const positions = $derived(live ?? seed);
const lines = $derived.by(() =>
	connections.flatMap((edge) => {
		const from = positions.get(edge.source);
		const to = positions.get(edge.target);
		return from && to
			? [
					{
						...edge,
						ink: colors.get(from.group),
						path: edgePath(from, to, edge.kind),
					},
				]
			: [];
	}),
);
const related = $derived.by(() => {
	const ids = new Set([active]);
	for (const edge of connections) {
		if (edge.source === active) ids.add(edge.target);
		if (edge.target === active) ids.add(edge.source);
	}
	return ids;
});
const posts = $derived(
	[...seed.values()].filter((node) => node.kind === "post").length,
);
const series = $derived(seed.size - posts);
const expandLabel = $derived(
	i18n(
		expanded ? I18nKey.mermaidCloseFullscreen : I18nKey.mermaidOpenFullscreen,
	),
);

async function toggleFullscreen() {
	if (!stage) return;
	try {
		if (expanded) await document.exitFullscreen();
		else await stage.requestFullscreen();
	} catch {
		// An embedded browser can disallow fullscreen even when it exposes the API.
		canExpand = false;
	}
}

onMount(() => {
	canExpand = document.fullscreenEnabled;
	function onFullscreen() {
		expanded = document.fullscreenElement === stage;
	}
	document.addEventListener("fullscreenchange", onFullscreen);
	const preference = matchMedia("(prefers-reduced-motion: reduce)");
	function update() {
		reduced = preference.matches;
	}
	update();
	preference.addEventListener("change", update);
	ready = true;
	return () => {
		preference.removeEventListener("change", update);
		document.removeEventListener("fullscreenchange", onFullscreen);
	};
});
$effect(() => {
	const element = drawing;
	if (!element) return;
	gestures = bindGraphGestures(element, {
		node: (id) => bodies.get(id),
		camera: (view) => {
			camera = view;
		},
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
	return () => {
		gestures?.destroy();
		gestures = undefined;
	};
});
$effect(() => {
	if (!ready) return;
	const initial = seed;
	const links = connections;
	const quiet = reduced;
	bodies = new Map([...initial].map(([id, node]) => [id, { ...node }]));
	const engine = simulateGraph(
		[...bodies.values()],
		links,
		plotWidth < plotHeight,
	);
	simulation = engine;
	// Let the nodes spread before framing the graph, without overriding later gestures.
	engine.tick(quiet ? 150 : 75);
	paintPositions();
	if (!quiet) engine.on("tick", paintPositions).restart();
	untrack(resetView);
	return () => {
		engine.stop();
	};
});
// D3 mutates nodes in place. Give each keyed SVG anchor a new value per frame
// so labels, hit targets and incident edges share the same coordinates.
function paintPositions() {
	live = new Map([...bodies].map(([id, node]) => [id, { ...node }]));
}
function toggle(name: string) {
	active = "";
	hidden = hidden.includes(name)
		? hidden.filter((key) => key !== name)
		: [...hidden, name];
}
function resetView() {
	if (!positions.size) return;
	const points = [...positions.values()];
	const left = Math.min(...points.map((p) => p.x - p.labelWidth / 2 - 20));
	const right = Math.max(...points.map((p) => p.x + p.labelWidth / 2 + 20));
	const top = Math.min(...points.map((p) => p.y - p.ringRadius - 20));
	const bottom = Math.max(
		...points.map((p) => p.y + p.ringRadius + 18 + p.lines.length * 19),
	);
	const scale = Math.max(
		minZoom,
		Math.min(1, plotWidth / (right - left), plotHeight / (bottom - top)),
	);
	gestures?.frame(
		zoomIdentity
			.translate(plotWidth / 2, plotHeight / 2)
			.scale(scale)
			.translate(-(left + right) / 2, -(top + bottom) / 2),
	);
}
function keydown(event: KeyboardEvent) {
	if (event.ctrlKey || event.metaKey || event.altKey) return;
	switch (event.key) {
		case "+":
		case "=":
			gestures?.scaleTo(zoom * 1.25);
			break;
		case "-":
			gestures?.scaleTo(zoom / 1.25);
			break;
		case "0":
			resetView();
			break;
		case "ArrowLeft":
			gestures?.pan(40, 0);
			break;
		case "ArrowRight":
			gestures?.pan(-40, 0);
			break;
		case "ArrowUp":
			gestures?.pan(0, 40);
			break;
		case "ArrowDown":
			gestures?.pan(0, -40);
			break;
		default:
			return;
	}
	event.preventDefault();
}
</script>

<section class="graph-card">
	<header>
		<h1>{i18n(I18nKey.graphTitle)}</h1>
		<span class="counts" aria-live="polite">
			{posts} {i18n(I18nKey.postsCount)}
			{#if series} · {series} {i18n(series === 1 ? I18nKey.seriesCount : I18nKey.seriesCounts)}{/if}
		</span>
	</header>
	<div class="edge-key">
		<span><i class="size-key" aria-hidden="true"><i></i></i>{i18n(I18nKey.graphConnections)}</span>
		<span><i class="line-key reference-key"></i>{i18n(I18nKey.graphReferences)}</span>
		<span><i class="line-key membership-key"></i>{i18n(I18nKey.graphMembership)}</span>
	</div>
	{#if groups.length}
		<div class="filters" role="group" aria-label={i18n(I18nKey.graphGroups)}>
			{#each groups as [name, members] (name)}
				<button type="button" class="group m3-state-layer" disabled={!ready} aria-pressed={!hidden.includes(name)} style:--ink={colors.get(name)} onclick={() => toggle(name)}>
					<span class="swatch" aria-hidden="true"></span>{name}
					<span class="count" aria-hidden="true">{members.filter(node => node.kind === "post").length}</span>
				</button>
			{/each}
		</div>
	{/if}
	<div class="stage" bind:this={stage}>
		<div class="map" bind:clientWidth={width} bind:clientHeight={height}>
			{#if seed.size}
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (A keyboard-pannable chart region contains real article links.) -->
				<div class="viewport" onkeydown={keydown} role="region" aria-label={i18n(I18nKey.graphView)} tabindex="0">
					<svg class="drawing" bind:this={drawing} width="100%" height="100%" viewBox={`0 0 ${plotWidth} ${plotHeight}`} role="group" aria-label={i18n(I18nKey.graphTitle)}>
						<defs>
							<marker id="graph-reference-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
								<path d="M0 0 8 4 0 8 2 4Z" fill="var(--edge-ink)" />
							</marker>
						</defs>
						<g class="camera" transform={camera.toString()}>
							{#each lines as edge}
								{@const linked = active === edge.source || active === edge.target}
								<path class="edge" class:membership={edge.kind === "membership"} class:linked class:muted={active && !linked} style:--ink={edge.ink}
									d={edge.path} marker-end={edge.kind === "reference" ? "url(#graph-reference-arrow)" : undefined} aria-hidden="true" />
							{/each}
							{#each positions.values() as node (node.id)}
								<a class="node" data-node={node.id} class:current={active === node.id} class:adjacent={active && related.has(node.id)}
									class:muted={active && !related.has(node.id)} href={node.url} aria-label={node.title}
									onpointerenter={() => active = node.id} onpointerleave={() => active = ""}
									onfocus={() => active = node.id} onblur={() => active = ""} style:--ink={colors.get(node.group)}>
									<title>{`${node.title} · ${i18n(I18nKey.graphConnections)} ${node.degree}`}</title>
									<g transform={`translate(${node.x} ${node.y})`}>
										<circle class="hit" r="24" />
										<circle class="ring" r={node.ringRadius} />
										{#if node.kind === "series"}
											<path class="dot" d={`M0 ${-node.radius} ${node.radius} 0 0 ${node.radius} ${-node.radius} 0Z`} />
										{:else}
											<circle class="dot" r={node.radius} />
										{/if}
										<text class:series={node.kind === "series"} text-anchor="middle" aria-hidden="true">
											{#each node.lines as line, index}
												<tspan x="0" y={node.ringRadius + 18 + index * 19}>{line}</tspan>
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
		{#if ready && seed.size}
			<div class="tools">
				<p class="gesture-hint"><Icon icon="material-symbols:drag-pan-rounded" />{i18n(I18nKey.graphGestures)}</p>
				<div class="zoom">
					<button type="button" class="m3-state-layer" disabled={zoom <= minZoom} aria-label={i18n(I18nKey.graphZoomOut)} title={i18n(I18nKey.graphZoomOut)} onclick={() => gestures?.scaleTo(zoom / 1.25)}><Icon icon="material-symbols:remove-rounded" /></button>
					<button type="button" class="scale m3-state-layer" title={i18n(I18nKey.graphReset)} aria-label={`${Math.round(zoom * 100)}% · ${i18n(I18nKey.graphReset)}`} onclick={resetView}>{Math.round(zoom * 100)}%</button>
					<button type="button" class="m3-state-layer" disabled={zoom >= maxZoom} aria-label={i18n(I18nKey.graphZoomIn)} title={i18n(I18nKey.graphZoomIn)} onclick={() => gestures?.scaleTo(zoom * 1.25)}><Icon icon="material-symbols:add-rounded" /></button>
					{#if canExpand}
						<span class="separator" aria-hidden="true"></span>
						<button type="button" class="expand m3-state-layer" aria-label={expandLabel} title={expandLabel} onclick={toggleFullscreen}>
							{#if expanded}<Icon icon="material-symbols:fullscreen-exit-rounded" />{:else}<Icon icon="material-symbols:fullscreen-rounded" />{/if}
						</button>
					{/if}
				</div>
			</div>
		{/if}
	</div>
	{#if visible.length}
		<details class="directory">
			<summary>
				<Icon icon="material-symbols:format-list-bulleted-rounded" />
				{i18n(I18nKey.graphArticles)}
				<Icon icon="material-symbols:expand-more-rounded" />
			</summary>
			{#each visible as [name, members] (name)}
				{@const collection = members.find(node => node.kind === "series")}
				<div class="directory-row" style:--ink={colors.get(name)}>
					<strong><span class="swatch"></span>{#if collection}<a href={collection.url}>{name}</a>{:else}{name}{/if}</strong>
					<ul>
						{#each members as node (node.id)}
							{#if node.kind === "post"}<li><a href={node.url}>{node.title}</a></li>{/if}
						{/each}
					</ul>
				</div>
			{/each}
		</details>
	{/if}
</section>

<style>
.graph-card {
	--field: var(--surface-container-lowest);
	--edge-ink: color-mix(in oklab, var(--on-surface-variant) 80%, var(--field));
	--rule: color-mix(in oklab, var(--outline-variant) 80%, transparent);
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	grid-template-areas: "headline legend" "filters filters" "stage stage" "list list";
	align-items: center;
	padding: clamp(1rem, 2.2vw, 1.75rem) clamp(1rem, 2.2vw, 1.75rem) .5rem;
	min-width: 0;
	background: var(--card-bg);
	border-radius: var(--shape-corner-l);
	color: var(--on-surface);
	container-type: inline-size;
}
header { grid-area: headline; display: flex; align-items: baseline; gap: .4rem 1rem; flex-wrap: wrap; }
h1 { margin: 0; font: var(--m3e-type-headline-medium); font-weight: 700; }
.counts, .edge-key, .gesture-hint, .count {
	font: var(--m3e-type-body-small);
	font-variant-numeric: tabular-nums;
	color: var(--on-surface-variant);
}
.edge-key, .edge-key span, .tools, .gesture-hint, .zoom, .group, .directory-row strong, summary {
	display: flex;
	align-items: center;
}
.edge-key { grid-area: legend; gap: 1.25rem; flex-wrap: wrap; }
.edge-key span { gap: .5rem; }
.size-key { display: inline-flex; align-items: center; gap: 3px; }
.size-key::before, .size-key i, .size-key::after { content: ""; width: 5px; aspect-ratio: 1; border-radius: 50%; background: currentColor; }
.size-key i { width: 8px; }
.size-key::after { width: 11px; }
.line-key { width: 1.9rem; border-top: 1.5px solid currentColor; position: relative; }
.line-key::after { content: ""; position: absolute; right: 0; top: -3.5px; width: 6px; height: 6px; transform: rotate(45deg); }
.reference-key::after { border-right: 1.5px solid; border-top: 1.5px solid; }
.membership-key { border-top-style: dashed; }
.membership-key::after { background: currentColor; }
.filters {
	grid-area: filters;
	display: flex;
	flex-wrap: wrap;
	column-gap: clamp(.25rem, 1cqi, .8rem);
	margin: .85rem -.55rem .65rem;
}
button, summary, a { -webkit-tap-highlight-color: transparent; }
button, summary { cursor: pointer; }
.group {
	gap: .48rem; min-height: 40px;
	padding: .4rem .55rem;
	border-radius: var(--shape-corner-m);
	font: var(--m3e-type-label-large);
	color: var(--on-surface);
}
.swatch {
	flex: none; width: .72rem; height: .72rem;
	border: 1.5px solid var(--ink); border-radius: 50%; background: var(--ink);
}
.group[aria-pressed=false] { color: var(--on-surface-variant); text-decoration: line-through; }
.group[aria-pressed=false] .swatch { background: transparent; }
.group:hover, .group:focus-visible { color: var(--ink); }
.stage {
	grid-area: stage; min-width: 0; overflow: hidden; background: var(--field);
	border-radius: var(--shape-corner-m); border: 1px solid var(--rule);
}
.stage:fullscreen { display: flex; flex-direction: column; border: none; border-radius: 0; }
.stage:fullscreen .map { flex: 1; min-height: 0; }
.map {
	height: 580px; overflow: hidden;
	background-image: radial-gradient(color-mix(in oklab, var(--primary) 10%, transparent) .8px, transparent 1px);
	background-position: center; background-size: 22px 22px;
}
.viewport { overflow: hidden; height: 100%; }
.drawing { display: block; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
.drawing:active, .drawing:active .node { cursor: grabbing; }
.edge {
	fill: none; stroke: color-mix(in oklab, var(--ink) 55%, var(--edge-ink));
	stroke-width: 1.25; opacity: .56; pointer-events: none;
}
.edge.membership { stroke-dasharray: 3 5; stroke-linecap: round; stroke: var(--ink); opacity: .55; }
.edge.muted { opacity: .11; }
.edge.linked { stroke: var(--ink); stroke-width: 1.8; opacity: 1; }
.node { cursor: pointer; }
.hit { fill: transparent; }
.dot { fill: var(--ink); stroke: var(--field); stroke-width: 1.5; }
.ring {
	fill: color-mix(in oklab, var(--ink) 13%, var(--field));
	stroke: color-mix(in oklab, var(--ink) 38%, transparent);
	stroke-width: 1;
}
.node text {
	fill: var(--on-surface); stroke: var(--field);
	stroke-width: 5; stroke-linejoin: round; paint-order: stroke;
	font: var(--m3e-type-body-medium); font-weight: 500;
}
.node text.series, .node.current text { fill: var(--ink); font-weight: 700; }
.node text.series { font-size: 1rem; }
.node.muted { opacity: .32; }
.node.adjacent .ring { stroke: var(--ink); stroke-width: 1.5; }
.node.current .ring, .node:focus-visible .ring { stroke: var(--ink); stroke-width: 2.5; }
.node:focus-visible text { text-decoration: underline; text-underline-offset: .2em; }
.tools {
	min-height: 50px; padding: .2rem .5rem .2rem 1rem; gap: .5rem;
	justify-content: space-between; border-top: 1px solid var(--rule);
	background: var(--surface-container-low);
}
.gesture-hint { margin: 0; gap: .5rem; }
.gesture-hint :global(svg) { flex: none; width: 1.15rem; height: 1.15rem; }
.zoom { flex: none; gap: .1rem; }
.zoom button {
	display: grid; place-items: center; min-width: 40px; min-height: 40px;
	border-radius: var(--shape-corner-m); color: var(--on-surface);
}
.zoom button:hover, .zoom button:focus-visible { color: var(--primary); }
.zoom button:disabled { opacity: .4; cursor: default; }
.zoom :global(svg), summary :global(svg) { width: 1.3rem; height: 1.3rem; }
.zoom .scale { min-width: 3.5rem; font: var(--m3e-type-label-large); font-variant-numeric: tabular-nums; }
.separator { height: 1.1rem; width: 1px; margin: 0 .3rem; background: var(--outline-variant); }
.directory { grid-area: list; margin-top: .45rem; }
summary { gap: .6rem; min-height: 50px; font: var(--m3e-type-label-large); font-weight: 600; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary :global(svg) { color: var(--on-surface-variant); }
summary :global(svg:last-child) { margin-inline-start: auto; }
.directory[open] summary :global(svg:last-child) { transform: rotate(180deg); }
.directory-row {
	display: grid; grid-template-columns: 9rem minmax(0, 1fr); align-items: baseline;
	gap: .4rem 1.5rem; padding-block: 1rem;
	border-top: 1px solid var(--rule); font: var(--m3e-type-body-medium);
}
.directory-row strong { gap: .6rem; color: var(--ink); }
.directory-row ul { margin: 0; padding: 0; list-style: none; }
.directory-row a { display: inline-block; padding: .35rem 0; overflow-wrap: anywhere; }
.directory-row a:hover, .directory-row a:focus-visible { color: var(--ink); text-decoration: underline; text-underline-offset: .25em; }
summary:hover, summary:hover :global(svg) { color: var(--primary); }
.empty { display: grid; place-items: center; height: 100%; text-align: center; color: var(--on-surface-variant); }
button:focus-visible, summary:focus-visible, .viewport:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
@media (prefers-reduced-motion: no-preference) {
	.node, .edge { transition: opacity var(--m3e-duration-short) var(--m3e-easing-standard); }
	summary :global(svg:last-child) { transition: transform var(--m3e-duration-short) var(--m3e-easing-standard); }
}
@media (pointer: coarse) {
	.zoom button, .group { min-width: 48px; min-height: 48px; }
}
@media (max-width: 700px) {
	.graph-card {
		grid-template-columns: minmax(0, 1fr);
		grid-template-areas: "headline" "filters" "stage" "legend" "list";
	}
	.edge-key { margin-top: 1rem; justify-content: center; gap: .85rem; }
	.edge-key span { gap: .35rem; }
	.line-key { width: 1.4rem; }
	.directory { border-top: 1px solid var(--rule); margin-top: .9rem; }
}
@container (min-width: 570px) and (max-width: 750px) {
	.filters { column-gap: 0; margin-inline: -.4rem; }
	.group { font: var(--m3e-type-label-medium); padding-inline: .4rem; gap: .38rem; }
}
@container (max-width: 600px) {
	h1 { font: var(--m3e-type-headline-small); font-weight: 700; }
	.filters { margin-block: .5rem; }
	.map { height: clamp(480px, 74svh, 620px); }
	.tools { padding-inline: .45rem; }
	/* The SVG scales its 500-unit viewBox down on phones. Compensate for
	   that reduction within the 19-unit line pitch used by the layout. */
	.node text { font-size: 1.08rem; }
	.node text.series { font-size: 1.15rem; }
	.directory-row { grid-template-columns: 1fr; }
}
@container (max-width: 285px) {
	.edge-key { gap: .55rem; }
	.group { gap: .3rem; }
}
@container (max-width: 440px) {
	.tools { flex-direction: column-reverse; gap: 0; padding: 0 .5rem .7rem; }
	.gesture-hint { text-align: center; }
	.group { padding-inline: .43rem; }
}
</style>
