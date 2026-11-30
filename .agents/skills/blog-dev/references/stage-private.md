# 投递看板

公开模板的 `NUXT_PUBLIC_APPLICATION_BOARD` 默认关闭。开启后，后台录入的记录按可见性决定是否进入 `/api/stage`，公司默认匿名，私有字段仅经后台接口提供。生产展示前要检查公开 API、SSR 和页面载荷。

## 选用私密查看

私密查看用独立口令授予只读会话。真实详情通过管理员 API 保存到 `application_private_details`，AES-256-GCM 加密并绑定记录 ID。可使用 `scripts/setup-stage-private.mjs` 生成新的私有配置，脚本输出文件位置。已有配置的密钥轮换需要先备份并重新加密旧资料。

在确认入口和目标后，用 `docker-compose.private.yml` 添加独立回环入口，通过 SSH 隧道连接远端。普通 Caddy 入口清理客户端提供的私密网关请求头。网关凭据和加密密钥属于服务端配置。确需导入详情时可先用 `scripts/sync-stage-private.mjs` 预览，输入只含该脚本校验的通用字段，写入后由脚本回读。

验证公开与私密会话权限分离、口令重试、退出后的会话撤销，并确认私人字段没有出现在文章、页面载荷或 RSS。使用虚构记录和独立环境检查写入。
