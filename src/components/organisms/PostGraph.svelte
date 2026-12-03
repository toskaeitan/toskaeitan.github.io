<script lang="ts">
import Icon from "@components/atoms/display/Icon.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { onMount, tick } from "svelte";
import { edgePath, positionGraph } from "./post-graph-layout";
import type { GraphNode, GraphEdge } from "@utils/post-graph";

let { nodes, edges, colorHues = {} }: {
	nodes: GraphNode[];
	edges: GraphEdge[];
	colorHues?: Record<string, number>;
} = $props();
let hidden = $state<string[]>([]);
let zoom = $state(1);
let width = $state(760);
let ready = $state(false);
let viewport = $state<HTMLDivElement>();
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
const plotWidth = $derived(Math.max(260, width || 760));
const plot = $derived(positionGraph(visible.map(([, list]) => list), plotWidth));
const lines = $derived.by(() => edges.flatMap((edge) => {
	const from = plot.positions.get(edge.source);
	const to = plot.positions.get(edge.target);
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

onMount(() => { ready = true; });
function toggle(name: string) {
	active = "";
	hidden = hidden.includes(name) ? hidden.filter((key) => key !== name) : [...hidden, name];
}
async function setZoom(next: number) {
	const area = viewport;
	if (!area) return;
	const old = zoom;
	zoom = Math.max(0.75, Math.min(2, next));
	const x = area.scrollLeft + area.clientWidth / 2;
	const y = area.scrollTop + area.clientHeight / 2;
	await tick();
	area.scrollTo(x * zoom / old - area.clientWidth / 2, y * zoom / old - area.clientHeight / 2);
}
function resetView() {
	zoom = 1;
	viewport?.scrollTo(0, 0);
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
		{#if plot.positions.size}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (The map scrolls horizontally and vertically using the keyboard.) -->
			<div class="viewport" bind:this={viewport} role="region" aria-label={i18n(I18nKey.graphView)} tabindex="0">
				<svg class="drawing" width={plotWidth * zoom} height={plot.height * zoom} viewBox={`0 0 ${plotWidth} ${plot.height}`} role="group" aria-label={i18n(I18nKey.graphTitle)}>
					<defs>
						<marker id="graph-reference-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
							<path d="M0 0 8 4 0 8Z" fill="var(--edge-ink)" />
						</marker>
					</defs>
					{#each lines as edge}
						<path class="edge" class:membership={edge.kind === "membership"} class:muted={active && active !== edge.source && active !== edge.target} d={edge.path} marker-end={edge.kind === "reference" ? "url(#graph-reference-arrow)" : undefined} aria-hidden="true" />
					{/each}
					{#each plot.positions.values() as node (node.id)}
						<a class="node" class:adjacent={active && related.has(node.id)} href={node.url} aria-label={node.title} onpointerenter={() => active = node.id} onpointerleave={() => active = ""} onfocus={() => active = node.id} onblur={() => active = ""} style:--ink={colors.get(node.group)}>
							<title>{node.title}</title>
							<g transform={`translate(${node.x} ${node.y})`}>
								<circle class="hit" r="20" />
								<circle class="ring" r={node.kind === "series" ? 15 : 11} />
								{#if node.kind === "series"}
									<path class="dot" d="M0 -10 10 0 0 10 -10 0Z" />
								{:else}
									<circle class="dot" r="6.5" />
								{/if}
								<text class:series={node.kind === "series"} text-anchor="middle" aria-hidden="true">
									{#each node.lines as line, index}
										<tspan x="0" y={29 + index * 19}>{line}</tspan>
									{/each}
								</text>
							</g>
						</a>
					{/each}
				</svg>
			</div>
		{:else}
			<p class="empty" role="status">{i18n(I18nKey.graphEmpty)}</p>
		{/if}
	</div>
	<div class="tools">
		<div class="edge-key">
			<span><i class="line-key reference-key"></i>{i18n(I18nKey.graphReferences)}</span>
			<span><i class="line-key membership-key"></i>{i18n(I18nKey.graphMembership)}</span>
		</div>
		{#if ready && plot.positions.size}
			<div class="zoom">
				<button type="button" disabled={zoom <= 0.75} aria-label={i18n(I18nKey.graphZoomOut)} title={i18n(I18nKey.graphZoomOut)} onclick={() => setZoom(zoom - 0.25)}><Icon icon="material-symbols:zoom-out-rounded" /></button>
				<button type="button" class="scale" title={i18n(I18nKey.graphReset)} aria-label={`${Math.round(zoom * 100)}% · ${i18n(I18nKey.graphReset)}`} onclick={resetView}>{Math.round(zoom * 100)}%</button>
				<button type="button" disabled={zoom >= 2} aria-label={i18n(I18nKey.graphZoomIn)} title={i18n(I18nKey.graphZoomIn)} onclick={() => setZoom(zoom + 0.25)}><Icon icon="material-symbols:zoom-in-rounded" /></button>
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
.viewport { overflow: auto; max-height: min(73svh, 48rem); scrollbar-width: thin; }
.drawing { display: block; margin-inline: auto; max-width: none; }
.edge { fill: none; stroke: var(--edge-ink); stroke-width: 1.45; pointer-events: none; }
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
