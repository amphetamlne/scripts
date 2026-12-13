# Laosiji 用户脚本架构

## 发布物与修改位置

浏览器只安装仓库根目录的 `laosiji-new.js`。它由 `src/laosiji/` 的源片段按固定顺序离线拼接，不在运行时下载模块。改源文件，不在产物里做手工修补。版本头在 `bootstrap.js`，内部版本在 `legacy.js`；构建会校验二者一致。

```sh
node scripts/build-laosiji.cjs
node scripts/build-laosiji.cjs --check
node --check laosiji-new.js
node --test tests/*.test.cjs
```

已装 Playwright 和本地 Chromium 时，可离线验证卡片、弹窗、驾驶舱和剧照的组合路径：`CHROMIUM_PATH=/path/to/chromium node tests/laosiji-popup.browser.cjs`。不调用实站或真实账号。

## 阅读地图

| 源片段 | 职责 |
| --- | --- |
| `bootstrap.js` | 元数据、共用设置、三源缓存/请求队列和可见区预热 |
| `recommendation-model.js` | 候选、作品元数据、反馈与标签偏好、推荐排序 |
| `javdb-context.js` | 从原生页面识别入口、搜索词和当前范围 |
| `javdb-discovery.js` | 普通卡和推荐卡操作、原生列表适配、详情弹窗同步 |
| `javdb-metadata.js` | 卡片类别、演员、可展开详情与就地偏好 |
| `javdb-card-media.js` | 明确点开才取详情与原站剧照，缓存、串行、取消 |
| `recommendation-cockpit.js` | 同一作品的卡片、三源预览、站内工具；有限候选导航 |
| `legacy.js` | 尚未迁移的站点、快捷工具、原生详情容器与启动入口 |

## 数据与运行边界

原生列表、缓存或用户主动读取详情提供作品数据；验证详情编号后，完整分类覆盖卡片上的部分分类。待看、作品反馈和标签偏好是不同记录，普通卡、推荐卡和驾驶舱共享同一份状态。演员资料须有与当前作品一致的演员 ID；未知则不猜。原生筛选未自动写入偏好。

驾驶舱没有另一套账号/文件操作：常用反馈在工作区直接做，站内工具复用同源原生详情，用户打开才加载，不离开当前视图。浏览范围、原生导航和已有权限不被替换。

三源预热只处理当前可见卡片，驾驶舱可追加当前及后五部；同一页共用两条查询槽和按作品去重的缓存。自动查询不携带第三方账号凭据，限制来源/次数，遇限制暂停。站内剧照是另一条按需串行路径，只读明确标示的原图，逐张查看，不将缩略图冒充原图。正式核对流量先看请求次数、并发和失败路径，再看速度。
