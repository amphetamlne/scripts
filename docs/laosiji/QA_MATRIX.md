# 浏览闭环验收

测试只用合成条目和本地 Chromium 拦截，不接用户账号，不请求真实媒体。结果按脚本版本记录；“离线通过”不是实站命中率或线路速度承诺。

| 场景 | 从入口走到结果 | 回归依据 |
| --- | --- | --- |
| 首页、搜索与快捷工具 | 普通／推荐卡显示操作槽；点工具不误开卡片。搜索里跳进驾驶舱后返回原卡、筛选和滚动位置不变 | `laosiji-popup.browser.cjs` |
| 类别偏好 | 普通卡、推荐卡、详情弹窗、驾驶舱读写一致；同一标签可正向、负向、取消、撤销；单部不感兴趣不自动连带其他类别 | `laosiji-new-recommendations.test.cjs` + 浏览器 |
| 推荐连续浏览 | 先本机候选，再实际下一页；保留原筛选；按键连发不跳多部；关闭时不落入迟到的候选；待看或已反馈不回流 | `laosiji-new-recommendations.test.cjs` + 浏览器 |
| 三源预览 | 没有交互的列表无预热；首页退出后给驾驶舱让槽；快翻取消旧图、返回复用；无地址或无法缓冲可看站内剧照；重试不被本机空结果挡住，也不绕开来源暂停 | `laosiji-preview-warmup.test.cjs` + 浏览器 |
| 待看和返回 | 标记已看影响当前队列，撤销恢复；重新打开仍回到有效的待看作品；从站内工具退回原画面，键盘重新可用 | 推荐单测 + 浏览器 |
| 播放兼容 | 播放版本偏好、已有本机字幕匹配／换片清理、网页全屏进度条 | `laosiji-playback.browser.cjs` |
| 资源库发现入口 | 关闭时不构建收藏和演员队列；展开时共享同一次本机快照；关闭后修改收藏再打开，计数刷新；离开驾驶舱焦点返回入口 | 浏览器 |
| 本机数据 | 重置推荐保留待看和已看，备份读写有回归；仅保留需要的数据，不加遥测 | Node 测试集 |

```sh
node scripts/build-laosiji.cjs --check
node --check laosiji-new.js
node --test tests/*.test.cjs
CHROMIUM_PATH=/path/to/chromium node tests/laosiji-popup.browser.cjs
CHROMIUM_PATH=/path/to/chromium node tests/laosiji-playback.browser.cjs
```

实站验收先分别试：同一来源冷开后停在一部、连翻五部再回退、来源拒绝时查看站内图。只有能分别量到查址等待和图片就绪，才有依据调整并发；保持服务端等待约束。未实测外部播放线路、扩展的跨域环境和本机同步设置。115 不在本轮改动范围。
