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
	planGraph,
	positionGraph,
	simulateGraph,
	type TextBounds,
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
let hovered = $state("");
let pinned = $state("");
const active = $derived(hovered || pinned);
function clearPin() {
	pinned = "";
	const url = new URL(location.href);
	url.searchParams.delete("focus");
	history.replaceState(history.state, "", url);
}
let highlightedGroup = $state("");
// Plan labels only on settled positions. While dragging, their offsets stay
// attached to the nodes without a layout search on every animation frame.
let settled = $state.raw<Map<string, PlotNode>>();
let metrics = $state.raw<Map<string, TextBounds>>();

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
	return `oklch(from var(--primary) calc(l * 0.96) max(c, 0.105) ${hue})`;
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
const focused = $derived(positions.get(active));
const groupIndex = $derived(new Map(groups.map(([key], i) => [key, i])));
// Bucket by tenths to avoid reflow at every wheel or pinch event.
const labelScale = $derived(
	Math.max(
		0.6,
		Math.min(
			1.85,
			Math.round((plotWidth / (width || 760) / zoom) * (width < 800 ? 9 : 10)) /
				10,
		),
	),
);
const framing = $derived.by(() => {
	const points = [...(settled ?? seed).values()];
	if (!points.length) return { x: 0, y: 0, k: 1 };
	const left = Math.min(...points.map((p) => p.x - p.labelWidth / 2 - 22));
	const right = Math.max(...points.map((p) => p.x + p.labelWidth / 2 + 22));
	const top = Math.min(...points.map((p) => p.y - p.ringRadius - 26));
	const bottom = Math.max(
		...points.map((p) => p.y + p.ringRadius + 26 + p.lines.length * 19),
	);
	const k = Math.max(
		minZoom,
		Math.min(1, plotWidth / (right - left), plotHeight / (bottom - top)),
	);
	return { x: (left + right) / 2, y: (top + bottom) / 2, k };
});
const labelField = $derived.by(() => {
	const w = plotWidth / framing.k - 20;
	const h = plotHeight / framing.k - 20;
	return { x: framing.x - w / 2, y: framing.y - h / 2, w, h };
});
// Keep labels out of the way even during the simulation. A hovered
// node without a safe slot still exposes its full name in the toolbar.
const restingPlan = $derived(
	planGraph(settled ?? seed, connections, labelField, labelScale, metrics),
);
const plan = $derived(
	!settled || positions === settled
		? restingPlan
		: planGraph(
				positions,
				connections,
				labelField,
				labelScale,
				metrics,
				restingPlan,
			),
);
const clusters = $derived(
	visible.map(([name]) => {
		const items = [...positions.values()].filter((n) => n.group === name);
		if (items.length < 2) return null;
		const cx = items.reduce((x, n) => x + n.x, 0) / items.length;
		const cy = items.reduce((y, n) => y + n.y, 0) / items.length;
		return { name, cx, cy, radius: 96 + Math.sqrt(items.length) * 57 };
	}),
);
const lines = $derived.by(() =>
	connections.flatMap((edge) => {
		const from = positions.get(edge.source);
		const to = positions.get(edge.target);
		return from && to
			? [
					{
						...edge,
						group: from.group,
						ink: colors.get(from.group),
						path: edgePath(from, to, edge.kind, plan.bends.get(edge)),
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

// SVG getBBox gives local text bounds including the actual serif font's
// ascenders and line breaks. Re-measure after font swaps and filter changes.
$effect(() => {
	const svg = drawing;
	if (!svg) return;
	const members = seed;
	function measure() {
		if (!svg?.isConnected) return;
		const next = new Map<string, TextBounds>();
		for (const text of svg.querySelectorAll<SVGTextElement>(".node text")) {
			const id = text.closest("[data-node]")?.getAttribute("data-node");
			if (!id || !members.has(id)) continue;
			const box = text.getBBox();
			if (box.width && box.height) next.set(id, box);
		}
		metrics = next;
	}
	measure();
	document.fonts.addEventListener("loadingdone", measure);
	return () => document.fonts.removeEventListener("loadingdone", measure);
});

onMount(() => {
	const id = new URL(location.href).searchParams.get("focus");
	if (id && nodes.some((n) => n.kind === "post" && n.id === id)) pinned = id;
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
				simulation?.alpha(0.4).tick(150);
				paintPositions();
				settled = live;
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
	// Fit a stable graph before first paint. Only animate physics after a drag.
	engine.tick(150);
	paintPositions();
	settled = untrack(() => live);
	if (!quiet)
		engine.on("tick", paintPositions).on("end", () => {
			settled = live;
		});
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
	hovered = "";
	if (pinned && positions.get(pinned)?.group === name) clearPin();
	highlightedGroup = "";
	hidden = hidden.includes(name)
		? hidden.filter((key) => key !== name)
		: [...hidden, name];
}
function resetView() {
	if (!positions.size) return;
	gestures?.frame(
		zoomIdentity
			.translate(plotWidth / 2, plotHeight / 2)
			.scale(framing.k)
			.translate(-framing.x, -framing.y),
	);
}
function keydown(event: KeyboardEvent) {
	if (event.ctrlKey || event.metaKey || event.altKey) return;
	switch (event.key) {
		case "Escape":
			if (!pinned || expanded) return;
			clearPin();
			break;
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
		<h1><Icon icon="material-symbols:hub-outline-rounded" />{i18n(I18nKey.graphTitle)}</h1>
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
				<button type="button" class="group m3-state-layer" disabled={!ready} aria-pressed={!hidden.includes(name)} style:--ink={colors.get(name)}
					onpointerenter={(event) => { if (event.pointerType === "mouse" && !hidden.includes(name)) highlightedGroup = name; }}
					onpointerleave={() => highlightedGroup = ""}
					onclick={() => toggle(name)}>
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
							{#each groups as [name], index (name)}
								<radialGradient id={`graph-haze-${index}`} style:--ink={colors.get(name)}>
									<stop stop-color="var(--ink)" stop-opacity=".09" />
									<stop offset="1" stop-color="var(--ink)" stop-opacity="0" />
								</radialGradient>
								<marker id={`graph-arrow-${index}`} viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto">
									<path d="M1 1 7 4 1 7" fill="none" stroke={colors.get(name)} stroke-width="1.4" stroke-linecap="round" />
								</marker>
							{/each}
						</defs>
						<g class="camera" transform={camera.toString()}>
							{#each clusters as cluster}
								{#if cluster}
									<circle pointer-events="none" cx={cluster.cx} cy={cluster.cy} r={cluster.radius}
										fill={`url(#graph-haze-${groupIndex.get(cluster.name)})`} />
								{/if}
							{/each}
							<g class="links">
								{#each lines as edge}
									{@const linked = active === edge.source || active === edge.target}
									{@const faded = active ? !linked : highlightedGroup && highlightedGroup !== edge.group}
									<path class="edge" class:membership={edge.kind === "membership"} class:linked class:muted={faded} style:--ink={edge.ink}
										d={edge.path} marker-end={edge.kind === "reference" ? `url(#graph-arrow-${groupIndex.get(edge.group)})` : undefined} aria-hidden="true" />
									{#if linked && !reduced && edge.kind === "reference" && edge.path}
										<circle pointer-events="none" fill={edge.ink} r="2.25" aria-hidden="true">
											<animateMotion path={edge.path} dur="1.65s" repeatCount="indefinite" />
											<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.8;1" dur="1.65s" repeatCount="indefinite" />
										</circle>
									{/if}
								{/each}
							</g>
							{#each positions.values() as node (node.id)}
								{@const label = plan.labels.get(node.id)}
								{@const bounds = metrics?.get(node.id)}
								{@const current = active === node.id}
								{@const hub = node.kind === "series"}
								{@const muted = active ? !related.has(node.id) : highlightedGroup && highlightedGroup !== node.group}
								<a class="node" data-node={node.id} class:current class:hub class:adjacent={active && related.has(node.id)}
									class:muted href={node.url} aria-label={node.title}
									onpointerenter={() => hovered = node.id} onpointerleave={() => hovered = ""}
									onfocus={() => hovered = node.id} onblur={() => hovered = ""} style:--ink={colors.get(node.group)}>
									<g transform={`translate(${node.x} ${node.y})`}>
										<circle class="hit" r="24" />
										<circle class="halo" r={node.ringRadius * 2.6} fill={`url(#graph-haze-${groupIndex.get(node.group)})`} />
										<circle class="ring" r={node.ringRadius} />
										{#if hub}
											<path class="diamond" d={`M0 ${-node.radius} ${node.radius} 0 0 ${node.radius} ${-node.radius} 0Z`} />
											<path class="facet" d={`M0 ${-node.radius} ${node.radius} 0 0 ${node.radius}Z`} />
										{:else}
											<circle class="dot" r={node.radius * .8} />
										{/if}
										<text text-anchor="middle" aria-hidden="true" visibility={label?.visible ? "visible" : "hidden"}
											transform={`translate(${label?.x ?? 0} ${label?.y ?? 0}) scale(${labelScale}) translate(${bounds ? -bounds.x-bounds.width/2 : 0} ${bounds ? -bounds.y : 0})`}>
											{#each node.lines as line, index}
												<tspan x="0" y={14 + index * 19}>{line}</tspan>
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
				{#if focused}
					<p class="gesture-hint focus-detail" style:--ink={colors.get(focused.group)}>
						<span class="swatch"></span><strong>{focused.title}</strong>
						<span>{i18n(I18nKey.graphConnections)} {focused.degree}</span>
						{#if pinned}
							<button type="button" class="unpin m3-state-layer" aria-label={i18n(I18nKey.clear)} onclick={clearPin}><Icon icon="material-symbols:close-rounded" /></button>
						{/if}
					</p>
				{:else}
					<p class="gesture-hint"><Icon icon="material-symbols:drag-pan-rounded" />{i18n(I18nKey.graphGestures)}</p>
				{/if}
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
	--edge-ink: var(--on-surface-variant);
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
header { grid-area: headline; display: flex; align-items: center; gap: .4rem 1rem; flex-wrap: wrap; }
h1 {
	display: flex; align-items: center; gap: .65rem; margin: 0;
	font: var(--m3e-type-headline-medium); font-weight: 700;
}
h1 :global(svg) { color: var(--primary); width: 1em; height: 1em; }
.counts { padding-top: .25rem; }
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
	gap: .45rem;
	margin: 1.2rem 0 1.05rem;
}
button, summary, a { -webkit-tap-highlight-color: transparent; }
button, summary { cursor: pointer; }
.group {
	gap: .45rem; min-height: 36px;
	padding: .4rem .68rem;
	border: 1px solid color-mix(in oklab, var(--ink) 21%, transparent);
	background: color-mix(in oklab, var(--ink) 6%, transparent);
	border-radius: var(--shape-corner-m);
	font: var(--m3e-type-label-large);
	color: var(--on-surface);
}
.swatch {
	flex: none; width: .5rem; height: .5rem;
	border: 1.5px solid var(--ink); border-radius: 50%; background: var(--ink);
}
.group .count { color: var(--ink); }
.group[aria-pressed=false] {
	color: var(--on-surface-variant); background: transparent; border-color: var(--rule);
}
.group[aria-pressed=false] .count { color: inherit; }
.group[aria-pressed=false] .swatch { background: transparent; }
.group:hover, .group:focus-visible { color: var(--ink); border-color: var(--ink); }
.stage {
	grid-area: stage; min-width: 0; overflow: hidden; background: var(--field);
	border-radius: var(--shape-corner-m); border: 1px solid var(--rule);
}
.stage:fullscreen { display: flex; flex-direction: column; border: none; border-radius: 0; }
.stage:fullscreen .map { flex: 1; min-height: 0; }
.map {
	height: clamp(560px, 71cqi, 690px); overflow: hidden;
	background-image: radial-gradient(color-mix(in oklab, var(--primary) 7%, transparent) .7px, transparent .95px);
	background-position: center; background-size: 28px 28px;
}
.viewport { overflow: hidden; height: 100%; }
.drawing { display: block; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
.drawing:active, .drawing:active .node { cursor: grabbing; }
.edge {
	fill: none; stroke: color-mix(in oklab, var(--ink) 65%, var(--edge-ink));
	stroke-width: 1.15; opacity: .48; pointer-events: none;
}
.edge.membership { stroke-dasharray: 2 5; stroke-linecap: round; stroke: var(--ink); opacity: .56; }
.edge.muted { opacity: .065; }
.edge.linked { stroke: var(--ink); stroke-width: 1.7; opacity: .94; }
.node { cursor: pointer; }
.hit { fill: transparent; }
.halo { opacity: 0; pointer-events: none; }
.node.hub .halo { opacity: .9; }
.dot, .diamond { fill: var(--ink); }
.facet { fill: var(--field); opacity: .3; }
.ring {
	fill: color-mix(in oklab, var(--ink) 9%, var(--field));
	stroke: color-mix(in oklab, var(--ink) 52%, transparent);
	stroke-width: 1; transform-origin: center; transform-box: fill-box;
}
.hub .ring { stroke-width: 1.2; stroke: var(--ink); }
.node text {
	fill: color-mix(in oklab, var(--on-surface) 88%, var(--field));
	font: var(--m3e-type-body-medium); font-size: 14px;
}
.hub text, .node.current text { fill: var(--ink); }
.node.hub text { font-size: 16px; font-weight: 700; }
.node.muted { opacity: .22; }
.node.adjacent .ring { stroke: var(--ink); stroke-width: 1.5; }
.node.current .ring, .node:focus-visible .ring {
	stroke: var(--ink); stroke-width: 1.8;
	transform: scale(1.2);
}
.node.current .halo { opacity: 1; }
.node:focus-visible text { text-decoration: underline; text-underline-offset: .2em; }
.tools {
	min-height: 50px; padding: .2rem .5rem .2rem 1rem; gap: .5rem;
	justify-content: space-between; border-top: 1px solid var(--rule);
	background: var(--surface-container-low);
}
.gesture-hint { min-width: 0; margin: 0; gap: .55rem; }
.unpin { flex: none; display: grid; place-items: center; width: 2.6rem; height: 2.6rem; color: var(--primary); border-radius: var(--shape-corner-full); }
.focus-detail { max-width: 100%; }
.focus-detail strong { color: var(--ink); overflow-wrap: anywhere; }
.focus-detail span { flex: none; }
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
	.ring { transition: transform var(--m3e-duration-short) var(--m3e-easing-standard); }
	.group { transition: color var(--m3e-duration-short), border-color var(--m3e-duration-short); }
	.node, .edge, .halo { transition: opacity var(--m3e-duration-short) var(--m3e-easing-standard); }
	summary :global(svg:last-child) { transition: transform var(--m3e-duration-short) var(--m3e-easing-standard); }
}
@media (pointer: coarse) {
	.zoom button, .group { min-width: 48px; min-height: 48px; }
}
@media (max-width: 700px), (min-width: 1024px) and (max-width: 1100px) {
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
	.filters { gap: .35rem; }
	.group { font: var(--m3e-type-label-medium); padding-inline: .4rem; gap: .38rem; }
}
@container (max-width: 600px) {
	h1 { font: var(--m3e-type-headline-small); font-weight: 700; }
	.filters { margin-block: .85rem; gap: .35rem; }
	.map { height: clamp(480px, 74svh, 620px); }
	.tools { padding-inline: .45rem; }
	.group { font: var(--m3e-type-label-medium); gap: .35rem; }
	.directory-row { grid-template-columns: 1fr; }
}
@container (max-width: 285px) {
	.edge-key { gap: .55rem; }
	.group { gap: .3rem; }
}
@container (max-width: 440px) {
	.tools { flex-direction: column-reverse; gap: 0; padding: 0 .5rem .7rem; }
	.gesture-hint { text-align: center; min-height: 1.35rem; }
	.group { padding-inline: .43rem; }
}
</style>
