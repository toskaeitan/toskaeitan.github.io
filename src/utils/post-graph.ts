import type { CollectionEntry } from "astro:content";
import type { Link, LinkReference } from "mdast";
import remarkDirective from "remark-directive";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { seriesConfig } from "../config/seriesConfig.ts";
import type I18nKey from "../i18n/i18nKey.ts";
import { i18n } from "../i18n/translation.ts";
import { isEncryptedPost } from "./post-encryption.ts";
import { normaliseSeriesSlug, type SeriesEntity } from "./series-utils.ts";
import {
	getPostUrl,
	getPostUrlByAlias,
	getPostUrlBySlug,
	getSeriesUrl,
} from "./url-utils.ts";

export interface GraphNode {
	id: string;
	title: string;
	url: string;
	kind: "post" | "series";
	group: string;
}

export interface GraphEdge {
	source: string;
	target: string;
	kind: "reference" | "membership";
}

export interface PostGraph {
	nodes: GraphNode[];
	edges: GraphEdge[];
}

const parser = unified().use(remarkParse).use(remarkMath).use(remarkDirective);

function publicLinks(markdown: string): string[] {
	const definitions = new Map<string, string>();
	const links: (Link | LinkReference)[] = [];
	visit(parser.parse(markdown), (node) => {
		if (node.type === "containerDirective" && node.name === "encrypt") {
			return SKIP;
		}
		if (node.type === "definition" && !definitions.has(node.identifier)) {
			definitions.set(node.identifier, node.url);
		}
		if (node.type === "link" || node.type === "linkReference") links.push(node);
	});

	const hrefs: string[] = [];
	for (const link of links) {
		const href =
			link.type === "link" ? link.url : definitions.get(link.identifier);
		if (href) hrefs.push(href);
	}
	return hrefs;
}

function postPath(href: string, base: URL): string | undefined {
	try {
		const target = new URL(href, base);
		if (target.origin !== base.origin || target.protocol !== base.protocol)
			return;
		return decodeURI(target.pathname).replace(/\/$/, "");
	} catch {
		return;
	}
}

export function buildPostGraph(
	entries: readonly CollectionEntry<"posts">[],
	catalog: ReadonlyMap<string, SeriesEntity>,
	site: URL,
): PostGraph {
	const posts = entries.filter((post) => !post.data.draft);
	const graph: PostGraph = { nodes: [], edges: [] };
	const routes = new Map<string, string>();
	const seriesNodes = new Set<string>();
	const bodies: { id: string; url: URL; body: string }[] = [];
	const uncategorized = i18n("uncategorized" as I18nKey);

	for (const post of posts) {
		const id = `post:${post.id}`;
		const canonicalUrl = getPostUrl(post);
		const encrypted = isEncryptedPost(post.data);
		const hideMetadata = encrypted && post.data.hideHomeContent;
		const seriesSlug = normaliseSeriesSlug(post.data.series);
		const series = hideMetadata ? undefined : catalog.get(seriesSlug);
		const category = hideMetadata ? "" : post.data.category?.trim();

		graph.nodes.push({
			id,
			title: post.data.title,
			url: canonicalUrl,
			kind: "post",
			group: series?.data.title || category || uncategorized,
		});
		if (series) {
			const target = `series:${seriesSlug}`;
			if (!seriesNodes.has(target)) {
				seriesNodes.add(target);
				graph.nodes.push({
					id: target,
					title: series.data.title,
					url: getSeriesUrl(seriesSlug),
					kind: "series",
					group: series.data.title,
				});
			}
			graph.edges.push({ source: id, target, kind: "membership" });
		}

		// The post route also emits the original slug and any configured alias.
		const urls = [canonicalUrl, getPostUrlBySlug(post.id)];
		if (post.data.alias) urls.push(getPostUrlByAlias(post.data.alias));
		for (const route of urls) {
			const path = postPath(route, site);
			if (path !== undefined) routes.set(path, id);
		}
		if (!encrypted && post.body) {
			bodies.push({ id, url: new URL(canonicalUrl, site), body: post.body });
		}
	}

	for (const { id, url, body } of bodies) {
		const linked = new Set<string>();
		for (const href of publicLinks(body)) {
			const path = postPath(href, url);
			const target = path === undefined ? undefined : routes.get(path);
			if (target && target !== id) linked.add(target);
		}
		for (const target of linked) {
			graph.edges.push({ source: id, target, kind: "reference" });
		}
	}
	return graph;
}

async function loadPublishedPostGraph(site: URL): Promise<PostGraph> {
	const { getSortedPosts, getSeriesCatalog } = await import(
		"./content-utils.ts"
	);
	const [posts, catalog] = await Promise.all([
		getSortedPosts(),
		seriesConfig.enable ? getSeriesCatalog() : new Map<string, SeriesEntity>(),
	]);
	return buildPostGraph(posts, catalog, site);
}

// Every article and the graph page share one parse during a static build.
// Dev requests always see the current collection after an edit.
const builds = new Map<string, Promise<PostGraph>>();

export function getPublishedPostGraph(site: URL): Promise<PostGraph> {
	if (!import.meta.env.PROD) return loadPublishedPostGraph(site);
	const cached = builds.get(site.origin);
	if (cached) return cached;
	const pending = loadPublishedPostGraph(site);
	builds.set(site.origin, pending);
	return pending;
}
