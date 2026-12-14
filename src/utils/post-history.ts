import { execFileSync } from "node:child_process";
import {
	formatCalendarDate,
	formatInstantDateInSiteTimeZone,
	type PublicationMetadata,
} from "./content-date";

/** Build-time only. Keep the editorial calendar date even for imported articles. */
export function postHistory(data: PublicationMetadata, filePath?: string) {
	let first: Date | undefined;
	let last: Date | undefined;
	if (filePath) {
		try {
			const log = execFileSync(
				"git",
				["log", "--no-renames", "--format=%cI", "--", filePath],
				{ encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
			).trim();
			if (log) {
				const times = log.split("\n");
				first = new Date(times[times.length - 1]);
				if (times.length > 1) last = new Date(times[0]);
			}
		} catch {
			// Exported sites can build without a Git checkout.
		}
	}
	const publishedAt =
		data.publishedAt ??
		(first &&
		formatInstantDateInSiteTimeZone(first) ===
			formatCalendarDate(data.published)
			? first
			: undefined);
	const published = publishedAt ?? data.published;
	const updatedAt =
		data.updatedAt ??
		(last &&
		last >= published &&
		(!data.updated ||
			formatInstantDateInSiteTimeZone(last) >= formatCalendarDate(data.updated))
			? last
			: undefined);
	return {
		publishedAt,
		updatedAt: updatedAt ?? (data.updated ? undefined : publishedAt),
		published,
		updated: updatedAt ?? data.updated ?? published,
	};
}
