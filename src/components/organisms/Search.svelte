<script lang="ts">
import Icon from "@components/atoms/display/Icon.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { lockPageScroll } from "@utils/scroll-lock";
import { url } from "@utils/url-utils";
import { onMount, tick } from "svelte";
import type { SearchResult } from "@/global";

let panel: HTMLDialogElement;
let input: HTMLInputElement;
let unlock: (() => void) | undefined;
let query = $state("");
let category = $state("");
let tag = $state("");
let status = $state<"idle" | "searching" | "done" | "failed">("idle");
let hits = $state.raw<SearchResult[]>([]);
let generation = 0;
let attempts = 0;
let timer: ReturnType<typeof setTimeout>;
const tags = (hit: SearchResult) =>
	hit.meta.tags?.split(" · ").filter(Boolean) ?? [];
const categories = $derived([
	...new Set(hits.map((h) => h.meta.category).filter(Boolean)),
]);
const byCategory = $derived(
	hits.filter((h) => !category || h.meta.category === category),
);
const options = $derived(
	[...new Set(byCategory.flatMap(tags))].sort((a, b) => a.localeCompare(b)),
);
const results = $derived(
	byCategory.filter((h) => !tag || tags(h).includes(tag)),
);

async function run(term: string, id: number) {
	try {
		if (!window.pagefind) {
			// A failed dynamic import is cached for the rest of the page lifetime.
			const path =
				url("/pagefind/pagefind.js") + (attempts++ ? `?retry=${attempts}` : "");
			const index = await import(/* @vite-ignore */ path);
			await index.options({ excerptLength: 26 });
			window.pagefind = index;
		}
		if (id !== generation) return;
		if (!window.pagefind) throw new Error("Pagefind unavailable");
		const response = await window.pagefind.search(term);
		if (id !== generation) return;
		const data = await Promise.all(response.results.map((hit) => hit.data()));
		if (id !== generation) return;
		hits = data;
		status = "done";
	} catch {
		if (id === generation) status = "failed";
	}
}
function search(value: string) {
	query = value;
	clearTimeout(timer);
	const id = ++generation;
	hits = [];
	category = tag = "";
	const term = value.trim();
	status = term ? "searching" : "idle";
	if (term) timer = setTimeout(() => run(term, id), 130);
}
function open() {
	if (panel.open) return;
	panel.showModal();
	unlock = lockPageScroll();
	input.focus({ preventScroll: true });
}
function close() {
	unlock?.();
	unlock = undefined;
	if (panel.open) panel.close();
	search("");
}
onMount(() => {
	// The top bar is hidden in immersive mode. Keep keyboard search reachable.
	document.body.append(panel);
	const shortcut = (event: KeyboardEvent) => {
		if (
			!(event.ctrlKey || event.metaKey) ||
			event.key.toLowerCase() !== "k" ||
			event.isComposing
		)
			return;
		if (document.querySelector("dialog[open]") && !panel.open) return;
		event.preventDefault();
		open();
		input.select();
	};
	document.addEventListener("keydown", shortcut);
	document.addEventListener("swup:visit:start", close);
	return () => {
		document.removeEventListener("keydown", shortcut);
		document.removeEventListener("swup:visit:start", close);
		clearTimeout(timer);
		generation++;
		unlock?.();
		panel.remove();
	};
});
async function clearQuery() {
	search("");
	await tick();
	input.focus();
}
function titleParts(title: string) {
	const term = query.trim();
	const start = term ? title.toLowerCase().indexOf(term.toLowerCase()) : -1;
	return start < 0
		? [title, "", ""]
		: [
				title.slice(0, start),
				title.slice(start, start + term.length),
				title.slice(start + term.length),
			];
}
</script>

<button id="search-switch" type="button" class="m3-state-layer" aria-haspopup="dialog" aria-label={i18n(I18nKey.searchPanel)} title={i18n(I18nKey.search) + "  ⌘ / Ctrl K"} onclick={open}>
	<Icon icon="material-symbols:search-rounded" />
</button>
<dialog id="search-panel" bind:this={panel} aria-label={i18n(I18nKey.searchPanel)}
	oncancel={(e)=>{e.preventDefault();close()}} onclick={(e)=>{if(e.target === panel) close()}}>
	<div class="surface">
		<div class="query">
			<Icon icon="material-symbols:search-rounded" />
			<input type="search" bind:this={input} placeholder={i18n(I18nKey.searchArticles)}
				aria-label={i18n(I18nKey.search)} autocomplete="off" enterkeyhint="search"
				value={query} oninput={() => search(input.value)}
				onkeydown={(event) => {
					if (event.key === "Escape" && !event.isComposing) {
						event.preventDefault();
						close();
					}
				}} />
			{#if query}<button type="button" class="clear m3-state-layer" onclick={clearQuery}>{i18n(I18nKey.clear)}</button>{/if}
			<button type="button" class="dismiss m3-state-layer" aria-label={i18n(I18nKey.close)} onclick={close}>
				<Icon icon="material-symbols:close-rounded" />
			</button>
		</div>
		{#if hits.length}
			<div class="filters">
				{#if categories.length}
					<select aria-label={i18n(I18nKey.categories)} bind:value={category} onchange={() => tag=""}>
						<option value="">{i18n(I18nKey.categories)}</option>
						{#each categories as name}<option value={name}>{name}</option>{/each}
					</select>
				{/if}
				{#if options.length}
					<select aria-label={i18n(I18nKey.tags)} bind:value={tag}>
						<option value="">{i18n(I18nKey.tags)}</option>
						{#each options as name}<option value={name}>{name}</option>{/each}
					</select>
				{/if}
				<span role="status">{i18n(I18nKey.searchMatches).replace("{count}",String(results.length))}</span>
			</div>
		{/if}
		{#if status !== "done" || !results.length}
			<div class="state" role="status">
				{#if status === "failed"}
					{i18n(I18nKey.searchFailure)}
					<button type="button" class="clear m3-state-layer" onclick={()=>search(query)}>{i18n(I18nKey.retry)}</button>
				{:else if status === "searching"}
					{i18n(I18nKey.searchWorking)}
				{:else if status === "done"}
					{i18n(I18nKey.searchEmpty)}
				{/if}
			</div>
		{:else}
			{#key category + "/" + tag}
				<ul>
					{#each results as hit (hit.url)}
						{@const title = titleParts(hit.meta.title.trim().replace(/\.$/,""))}
						{@const section = hit.sub_results?.find(part => part.url.includes("#") && part.title)}
						<li>
							<a href={hit.url} class="result" onclick={close}>
								<strong>{title[0]}{#if title[1]}<mark>{title[1]}</mark>{/if}{title[2]}</strong>
								{#if hit.meta.series || hit.meta.category}<small>{hit.meta.series || hit.meta.category}</small>{/if}
								<span class="excerpt">{#each (section?.excerpt || hit.excerpt).replaceAll("</mark><mark>","").split(/<\/?mark>/) as part,i}{#if i%2}<mark>{part}</mark>{:else}{part}{/if}{/each}</span>
							</a>
							{#if section}
								<a href={section.url} class="chapter" onclick={close}>
									<Icon icon="material-symbols:subdirectory-arrow-right-rounded" />{section.title}
								</a>
							{/if}
						</li>
					{/each}
				</ul>
			{/key}
		{/if}
	</div>
</dialog>

<style>
	button {border:0;color:inherit;cursor:pointer;display:inline-grid;place-items:center;border-radius:var(--shape-corner-full);background:transparent}
	button:not(.clear) {width:44px;height:44px;flex:none;font-size:1.35rem}
	button:hover{background:var(--surface-container-highest)}
	#search-panel {position:fixed;inset:0;margin:clamp(32px,11dvh,8rem) auto auto;border:1px solid var(--outline-variant);border-radius:var(--shape-corner-xl);width:min(42rem,94vw);padding:0;color:var(--on-surface);background:var(--surface-container);box-shadow:var(--m3e-elevation-3);overflow:hidden;max-height:none}
	dialog::backdrop {background:color-mix(in oklab,var(--mc-scrim,var(--mc-shadow)) 55%,transparent)}
	.surface {display:flex;flex-direction:column;max-height:76dvh}
	.query,.filters {display:flex;align-items:center;gap:var(--m3e-space-2);padding:var(--m3e-space-3) var(--m3e-space-4);flex:none}
	.query {color:var(--primary);font-size:1.4rem}
	.query :global(svg){flex:none}
	input {outline:0;border:0;flex:1;min-width:0;color:var(--on-surface);font:var(--m3e-type-body-large);font-size:16px;caret-color:var(--primary);background:transparent}
	input::-webkit-search-cancel-button{display:none}
	input::placeholder,.dismiss,.state,.filters {color:var(--on-surface-variant)}
	.clear {font:var(--m3e-type-label-large);color:var(--primary);padding:var(--m3e-space-2)}
	.filters {border-block:1px solid var(--outline-variant);font:var(--m3e-type-body-small)}
	select {background:var(--surface-container-highest);color:var(--on-surface);border-radius:var(--shape-corner-m);max-width:34%;padding:var(--m3e-space-2);cursor:pointer}
	select:has(option:checked:not([value=""])) {color:var(--primary)}
	.filters span {margin-left:auto}
	.state:not(:empty){padding:var(--m3e-space-6);text-align:center;font:var(--m3e-type-body-medium)}
	ul {overflow-y:auto;overscroll-behavior:contain;list-style:none;margin:0;padding:0 var(--m3e-space-3) var(--m3e-space-3);scrollbar-width:thin}
	li {padding:var(--m3e-space-3);overflow-wrap:anywhere}
	li+li {border-top:1px solid var(--outline-variant)}
	li:hover {background:var(--surface-container-high);border-radius:var(--shape-corner-m)}
	a {color:inherit;text-decoration:none}
	.result {display:flex;align-items:baseline;gap:var(--m3e-space-1) var(--m3e-space-3);flex-wrap:wrap}
	strong {font:var(--m3e-type-title-medium);font-weight:700}
	small {font:var(--m3e-type-label-medium);color:var(--primary)}
	.excerpt {flex-basis:100%;font:var(--m3e-type-body-medium);color:var(--on-surface-variant);line-height:1.65}
	mark {background:color-mix(in oklab,var(--primary) 16%,transparent);color:var(--primary);border-radius:var(--shape-corner-xs)}
	.chapter {display:inline-flex;align-items:center;gap:var(--m3e-space-1);padding-block:var(--m3e-space-1);font:var(--m3e-type-label-large);color:var(--primary)}
	.chapter :global(svg){flex:none}
	.chapter:hover,strong:hover{text-decoration:underline;text-underline-offset:.2em}
	@media(max-width: 48rem){
		#search-panel{width:100%;max-width:none;height:100dvh;margin:0;border:none;border-radius:0}
		.surface{height:100%;max-height:none;padding-block:env(safe-area-inset-top) env(safe-area-inset-bottom)}
		.query{padding-right:var(--m3e-space-2)}
		.filters{border-top:0}
		ul{padding-inline:var(--m3e-space-1)}
		.chapter{min-height:44px}
		select{min-height:44px}
	}
</style>
