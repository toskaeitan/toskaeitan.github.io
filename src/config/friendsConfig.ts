import type { FriendsConfig } from "../types/friendsConfig.ts";
import { withUserConfig } from "../utils/config-overlay.ts";

export const friendsConfig: FriendsConfig = withUserConfig("friends", {
	enable: true,
	feed: true,
	title: "$t:friends",
	description: "记录值得常去的网站与朋友。",
});
