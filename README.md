# Jacko-John.github.io

个人博客与专题调研门户，按独立子目录组织不同栏目，通过 GitHub Pages 直接托管静态文件（根目录保留 `.nojekyll` 以跳过 Jekyll 处理）。

## 目录结构

```text
.
├── .nojekyll          # 禁用 Jekyll，确保子目录中的 _assets/ 正常提供服务
├── index.html         # 博客总首页与栏目导航
├── 404.html           # 统一 404 页面
├── assets/            # 首页、共享导航、主题、图标与 Canvas 风景
├── scripts/sync-ui.sh # 同步共享界面源文件到相邻工作区
├── courses/           # [自动同步] 课程讲义与核心推导栏目（请勿手工编辑）
└── research/          # [自动同步] 论文调研与精读栏目（请勿手工编辑）
```

## 维护约定

- `research/` 与 `courses/` 分别由私有论文调研源库和课程讲义源库通过 `workspace.py export` 自动同步，不含任何原始 PDF 文件；**请勿在此仓库直接修改这两个目录下的文件**。
- 首页读取两个栏目导出的 `manifest.json`。`recent` 用于最近更新，`search` 用于检索已发布的讲义、小节和实验。某个栏目暂时不可用时，其他入口仍可访问。

## 界面维护

首页与 404 页使用 `assets/home.css`。三个入口共用 `assets/base.css`、`site.js`、`mark.svg` 和 `scenes.js`。风景按当前视口与明暗模式实时绘制，山体、建筑和运动层分别渲染。系统开启减少动态效果时，插画默认暂停。

从博客根目录运行 `sh scripts/sync-ui.sh`，把这四个文件复制到同级的 Courses 和 Papers 工作区。运行 `sh scripts/sync-ui.sh --check` 可以逐个比对。离线副本随源仓库一起版本管理，发布时由各自的导出流程携带。同步脚本不会写入公开的课程和论文目录。
