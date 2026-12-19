# YIXING · 紫砂产品交互与茶香视觉系统

中英文产品展示，包含真实 GLB 模型、爆炸装配、Material Lab、六茶生成视觉、品牌故事，以及呼吸相位驱动的可触摸粒子场。

## 公网展示

GitHub Pages 使用 `.github/workflows/pages.yml` 自动构建。先在仓库 **Settings → Pages → Source** 选择 **GitHub Actions**，然后在 Actions 中运行 **Publish Yixing website**。

预期网址：https://yufangyuri.github.io/Yixing-Clay/

这只是目标地址；只有 Pages workflow 部署成功后才可访问。公网版只展示作品，不提供编辑或上传接口。

## 本地编辑

Node.js 22+，Git LFS。克隆后执行：

```sh
git lfs install
git lfs pull
npm ci
npm run build
npm start
```

产品：http://127.0.0.1:4173/

编辑：http://127.0.0.1:4173/admin

后台保存于 `.local/backend`，不提交 Git。

## 模型与构建

GLB、字体和 GIF 由 Git LFS 保存。Actions checkout 显式下载 LFS 真文件，然后构建并上传静态产物，页面不从 LFS 指针地址加载模型。

`npm run build:pages` 将已发布的初始配置嵌入静态入口，并将模型地址改为相对路径，支持 `/Yixing-Clay/` 子目录。不会发布后台私有数据。

模型、设计与素材的权利归其原作者。字体和依赖保留各自许可；本仓库的公开可见性不授予模型或字体的另行使用许可。
