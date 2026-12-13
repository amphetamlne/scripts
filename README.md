
自用脚本

有问题去issues提

## 本地构建 `laosiji-new.js`

运行 `node scripts/build-laosiji.cjs` 生成可直接安装的单文件脚本。发布前运行 `node scripts/build-laosiji.cjs --check` 和 `node --test tests/*.test.cjs`。构建无需安装依赖。

日常在 `src/laosiji/` 修改源文件，再生成仓库根目录的脚本。推荐排序、驾驶舱、JavDB 页面分类及渲染分开存放。构建按原有注入顺序合并源文件，旧代码保留在 `legacy.js`，版本号随 `bootstrap.js` 的脚本头和 `legacy.js` 的内部常量同步更新。

开发这个用户脚本前先看 [架构与构建](docs/laosiji/ARCHITECTURE.md) 和 [产品决策与需求演进](docs/laosiji/PRODUCT_DECISIONS.md)。
