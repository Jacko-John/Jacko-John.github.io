# Jacko-John.github.io

个人博客与专题调研门户，按独立子目录组织不同栏目，通过 GitHub Pages 直接托管静态文件（根目录保留 `.nojekyll` 以跳过 Jekyll 处理）。

## 目录结构

```text
.
├── .nojekyll          # 禁用 Jekyll，确保子目录中的 _assets/ 正常提供服务
├── index.html         # 博客总首页与栏目导航
├── 404.html           # 统一 404 页面
├── assets/home.css    # 总首页样式（与阅读页共用明暗主题键）
├── courses/           # [自动同步] 课程讲义与核心推导栏目（请勿手工编辑）
└── research/          # [自动同步] 论文调研与精读栏目（请勿手工编辑）
```

## 维护约定

- `research/` 与 `courses/` 分别由私有论文调研源库和课程讲义源库通过 `workspace.py export` 自动同步，不含任何原始 PDF 文件；**请勿在此仓库直接修改这两个目录下的文件**。
- 新增其他分类栏目时，在根目录新增独立子目录（如 `notes/`、`projects/`），并在 `index.html` 中添加对应入口卡片即可。
