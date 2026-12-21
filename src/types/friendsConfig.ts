import type { PageMeta } from "./pageMeta.ts";

export interface FriendsConfig extends PageMeta {
	/** 在友链页展示由 friends:sync 生成的友站动态，默认关闭。 */
	feed?: boolean;
}
