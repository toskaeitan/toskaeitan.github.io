<script lang="ts">
import Button from "@components/atoms/action/Button.svelte";
import Avatar from "@components/atoms/display/Avatar.svelte";
import Icon from "@components/atoms/display/Icon.svelte";
import LoadingIndicator from "@components/atoms/feedback/LoadingIndicator.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { url } from "@utils/url-utils";
import { onMount } from "svelte";
import { siteConfig } from "@/config/siteConfig";
import type { FriendItem } from "../../data/friends";

type Post = { friend: number; title: string; date: string; url: string };
let { friends }: { friends: FriendItem[] } = $props();
const timeZone = siteConfig.timeZone;
const day = new Intl.DateTimeFormat("sv-SE", {
	timeZone,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});
const year = day.format(Date.now()).slice(0, 4);
function shortDate(date: string) {
	const iso = day.format(Date.parse(date));
	return iso.startsWith(year) ? iso.slice(5) : iso;
}
function domain(friend: FriendItem) {
	return new URL(friend.siteurl).hostname.replace(/^www\./, "");
}
let posts = $state.raw<Post[]>([]);
let status = $state<"loading" | "ready" | "error">("loading");
const groups = $derived(
	friends
		.map((friend) => ({
			friend,
			entries: posts.filter(
				(p) => p.friend === friend.id && friend.feed !== false,
			),
		}))
		.sort((a, b) =>
			(b.entries[0]?.date ?? "").localeCompare(a.entries[0]?.date ?? ""),
		),
);
const active = $derived(groups.filter((g) => g.entries.length));

const controller = new AbortController();
async function load() {
	status = "loading";
	try {
		const response = await fetch(url("/friend-feed.json"), {
			signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
		});
		if (!response.ok) throw new Error(String(response.status));
		const entries: Post[] = await response.json();
		posts = entries.filter(
			(p) => /^https?:\/\//i.test(p.url) && Number.isFinite(Date.parse(p.date)),
		);
		status = "ready";
	} catch {
		if (!controller.signal.aborted) status = "error";
	}
}

onMount(() => {
	void load();
	return () => controller.abort();
});
</script>

{#snippet arrow()}
	<span class="arrow" aria-hidden="true"><Icon icon="material-symbols:arrow-outward-rounded" /></span>
{/snippet}

{#snippet heading(friend:FriendItem)}
	<a class="author" href={friend.siteurl} target="_blank" rel="noopener noreferrer">
		<Avatar src={url(friend.imgurl)} size={42} alt="" fallback={friend.title[0]} />
		<span class="identity"><strong>{friend.title}</strong><span class="host">{domain(friend)}</span></span>
		{@render arrow()}
	</a>
{/snippet}

{#snippet links(entries:Post[])}
	{#each entries as post (post.url)}
		<a class="article m3-state-layer" href={post.url} target="_blank" rel="noopener noreferrer">
			<span class="name">{post.title}</span>
			<time datetime={post.date}>{shortDate(post.date)}</time>
		</a>
	{/each}
{/snippet}

<div class="feed" data-pagefind-ignore role="region" aria-label={i18n(I18nKey.friendFeed)}>
	{#if status === "loading"}
		<LoadingIndicator contained size={40} />
	{:else if status === "error"}
		<div class="feedback" role="alert">
			{i18n(I18nKey.feedError)}
			<Button variant="text" label={i18n(I18nKey.retry)} onclick={load} />
		</div>
	{:else}
		{#each active as { friend, entries } (friend.id)}
			<section class="group">
				<h2>{@render heading(friend)}</h2>
				<div class="articles">{@render links(entries)}</div>
			</section>
		{:else}
			<p class="feedback">{i18n(I18nKey.feedEmpty)}</p>
		{/each}
	{/if}
</div>

<style>
	.feed {
		--rule: color-mix(in oklab,var(--outline-variant) 68%,transparent);
		--quiet: var(--on-surface-variant);
		--m3e-state-color: var(--primary);
		color: var(--on-surface);
		min-width: 0;
	}
	.feedback,.author,.identity,.article,.arrow { display: flex; align-items: center; }
	.feedback { gap: .5rem; justify-content: center; margin-block: 1.5rem; color: var(--quiet); font: var(--m3e-type-body-medium); }
	a { text-decoration: none; color: inherit; }
	h2,p { margin: 0; }
	a:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
	.arrow { color: var(--quiet); justify-content: center; }
	.arrow :global(svg) { width: 1.125rem; height: 1.125rem; }
	.name { display: block; font: var(--m3e-type-body-large); font-weight: 500; line-height: 1.6; text-wrap: pretty; overflow-wrap: anywhere; }
	time,.host { font: var(--m3e-type-body-small); color: var(--quiet); font-variant-numeric: tabular-nums; }
	time { white-space: nowrap; letter-spacing: .04em; }
	a:is(:hover,:focus-visible) :is(.name,.arrow,strong) { color: var(--primary); }
	.author { gap: .875rem; width: fit-content; max-width: 100%; border-radius: var(--shape-corner-m); }
	.identity { min-width: 0; gap: .875rem; flex-wrap: wrap; }
	.identity strong { font: var(--m3e-type-title-medium); font-weight: 650; overflow-wrap: anywhere; }
	.author .arrow :global(svg) { width: 1rem; height: 1rem; }
	.group { padding: 1.25rem 0 1rem; border-top: 1px solid var(--rule); }
	.group:last-child { padding-bottom: 0; }
	.group .articles { margin-left: 3.5rem; margin-top: .125rem; }
	.article { position: relative; gap: 1rem; padding: .625rem .65rem; min-height: 2.85rem; margin-inline: -.65rem; border-radius: var(--shape-corner-m); }
	.article .name { flex: 1; }
	.group .article time { font: var(--m3e-type-body-medium); font-variant-numeric: tabular-nums; }
	@media (prefers-reduced-motion: no-preference) {
		.arrow,.name { transition: color var(--m3e-duration-short) var(--m3e-easing-standard); }
	}
	@container (max-width: 750px) {
		.identity { flex-direction: column; gap: .125rem; align-items: start; }
		.group .articles { margin: .625rem 0 0; }
		.group .article { gap: .675rem; }
	}
	@container (max-width: 545px) {
		.group { padding: 1rem 0 .75rem; }
		.group .article { align-items: baseline; }
		.group .article time { font: var(--m3e-type-body-small); }
		.name { font: var(--m3e-type-body-medium); line-height: 1.7; }
	}
</style>
