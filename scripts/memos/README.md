# 公开随记同步

iPhone 里选择「访客可见」并保存。只有 eitan 的正常公开随记进入博客。排除回复、空间随记、归档和位置数据。改为「仅自己可见」或删除后，下一次成功发布会撤下随记和关联图片，已经被他人保存的内容无法收回。

## 发布

GitHub Pages 工作流在每小时第 12、27、42、57 分钟检查公开内容版本。定时任务可能排队。版本不变时跳过构建，原有的每日友站动态检查单独保留。需要提前同步时，可以手动运行 Deploy to GitHub Pages。

同步命令为 `pnpm memos:sync`，需单独提供服务端环境变量 `MEMOS_FEED_KEY`，完成后再运行 `pnpm build`。生成的内容、图片与版本标记均忽略提交。不要把手写文件放进 `src/content/moments/memos/` 或 `public/images/moments/memos/`。随记编号只取决于 Memos 的原始标识，修改内容不会更换 Waline 讨论地址。

## 东京服务器

`eitan-memos-feed.service` 以只读方式挂载 Memos 26.11 的 SQLite 数据和图片。Caddy 仅将 `/_blog-sync/*` 转发到本机 5231 端口。服务只回答版本、公开随记快照和对应图片的请求。源程序安装在 `/opt/eitan-memos/feed.py`，密钥校验值由 `/etc/eitan-memos-feed.env` 提供。同步专用凭据与手机令牌、网页密码相互独立。

升级 Memos 后先核对数据库结构、图片存储路径和访问范围，再检查定时任务。同步失败会保留上一次已发布的页面。若有需要撤下的内容，故障修复后应手动运行部署并核对线上随记页。
