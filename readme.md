# Skywindfox.github.io · Skywind Fox 的小小空间

个人主页与资源站 —— 由 [@SkywindFox](https://github.com/SkywindFox) 维护，托管于 GitHub Pages。

> "让自己的想法变成现实！"

## 📄 站点内容

| 路径 | 说明 |
| --- | --- |
| `index.html` | 主页：关于我、作品、链接汇总 |
| `downloads.html` | 资源下载页 |
| `docs.html` | 个人文档索引页：分为「教程文档」与「杂谈文档」，支持关键词搜索，杂谈标注发布日期 |
| `File/file_Linux_basic.html` | 教程文档：Linux 基础教程 |
| `File/file_Ros_basic.html` | 教程文档：ROS 2 快速上手（基于 ROS 2 Humble） |
| `File/file_ai_flood.html` | 杂谈：Ai泛滥的最终路线就是同化互联网的一切（Markdown 源文件：`File/file_ai_flood.md`） |
| `OuterLink/Calculator.html` | 友情外链：抽卡计算器（原版） |
| `OuterLink/Calculator_fixed.html` | 友情外链：抽卡计算器（本站移植版，独立样式） |
| `CSS/styles.css` / `CSS/decor.css` / `CSS/external.css` / `CSS/header.css` / `CSS/docs.css` | 主站基础样式 / 全站装饰样式 / 外链卡片样式 / 页头样式 / 文档索引页样式 |
| `decor.js` | 页面装饰脚本（滚动渐入、光标跟随、点击特效等） |

## 🛠 技术栈

- 纯静态 HTML / CSS / JavaScript，无构建步骤
- [Font Awesome 6](https://fontawesome.com/) 图标
- [Google Fonts](https://fonts.google.com/)：Quicksand / Nunito

## 💻 本地预览

```bash
# 任意静态服务器即可，例如：
python -m http.server 8080
# 然后访问 http://localhost:8080
```

## 📝 更新记录

- **2026-12-29**：新增个人文档索引页 `docs.html`，分为「教程文档」与「杂谈文档」两块并支持关键词搜索，杂谈卡片标注发布日期；主页、英文页文档区改为索引入口，导航与文档页链接同步；新增 `CSS/docs.css`
- **2026-12-25**：新增杂谈页面 `File/file_ai_flood.html`（Markdown 源文件 `File/file_ai_flood.md`），使用现有文档样式；主页与英文页文档区加入入口；新增 `.nojekyll` 以按原样发布 Markdown 源文件
- **2026-08-07**：主页装饰大改版（光标跟随、点击特效、粒子背景、滚动渐入、进度条、回到顶部）；文档页与下载页同步装饰；抽卡计算器 UI 重制并拆分独立样式；文件整理重命名（ROS 教程合并为 `file_Ros_basic.html`）
- **2026-08-07**：下载页适配主页最新版——更新页面日期（2026.8.7）、页脚同步（© 2026 / 链接组 / 爪印分隔线）、修复 `<p>` 套 `<h3>/<h2>` 非法嵌套
