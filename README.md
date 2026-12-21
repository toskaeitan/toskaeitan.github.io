# Eitan

个人博客：https://eitan.chronoresearch.org/

基于 [Shirone](https://github.com/LyraVoid/Shirone)，使用 Astro、Svelte 与 Tailwind CSS。

- 文章：`src/content/posts/`
- 系列：`src/content/series/`
- 关于：`src/content/spec/about.md`
- 站点配置：`src/config/`

环境：Node.js 26.13.0 或更高、pnpm 11.28.2。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm check
pnpm build
```

推送到 main 后，GitHub Actions 自动构建并部署到 GitHub Pages。

## 友站动态

在 `/friends/?view=feed` 查看友站新文章。按博主分组，最近发文的站点排在前面。每站展示最近 90 天内的最新 3 篇文章，不足 3 篇时按实际篇数展示，按发布时间倒序排列。每次同步都会重新判断，友链列表不受影响。首次启动或构建时自动生成 `public/friend-feed.json`。本地运行 `pnpm friends:sync` 可刷新数据，运行 `node --test scripts/friends/feed.test.mjs` 可离线验证聚合逻辑。

在 `src/data/friends.ts` 添加站点时，使用未占用的固定数字 ID。默认自动发现 RSS 或 Atom，可用 `feed` 指定订阅地址或设为 `false` 跳过该站。保留失效域名的订阅源可设置 `legacyFeedHost`，仅修正匹配域名的文章链接。将 `src/config/friendsConfig.ts` 中的 `feed` 设为 `false` 可关闭整个功能。

部署工作流每天北京时间 07:07 左右检查一次。定时检查只在内容变化时重新构建。线上从上次发布的 JSON 读取历史数据，本地使用已有文件。单个站点抓取失败时沿用该站上次的数据。
