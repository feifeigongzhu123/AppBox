# AppBox · 个人程序盒子

> 作者：安得半日闲

一个可以免费挂在 **GitHub Pages** 上的个人「应用商店」：程序在线打开或下载，
每个都带介绍和使用方法。

纯静态站点，**没有任何上传或写入入口**——站点本身不持有写入权限，添加程序靠编辑
`data/apps.json` 再推送。

## 上线三步

1. **建公开仓库**：在 GitHub 新建仓库（建议叫 `AppBox`），把整个项目推上去。
   免费账号的 Pages 只能发布公开仓库。
2. **打开 Pages**：仓库 Settings → Pages → Source 选 `Deploy from a branch`，
   分支 `main`，目录 `/(root)`，保存。
3. 站点地址是 `https://用户名.github.io/仓库名/`。

## 添加或修改程序

编辑 `data/apps.json`，数组顺序就是首页卡片顺序。

```json
{
  "id": "wuli",
  "name": "物理动画课",
  "tagline": "公式抽象、实验做不了？3 步动画把过程讲透",
  "icon": "assets/icons/physics.svg",
  "accent": "#6d5efc",
  "category": "初高中通用",
  "tags": ["物理", "初中", "高中"],
  "kind": "web",
  "url": "https://feifeigongzhu123.github.io/physics-course/",
  "versionUrl": "https://feifeigongzhu123.github.io/physics-course/VERSION",
  "embed": true,
  "free": true,
  "featured": false,
  "description": "详细介绍，空一行分段。",
  "usage": [{ "title": "第一步", "text": "做什么。" }],
  "tips": ["一条提示"],
  "version": "1.0.0",
  "updated": "2026-11-27"
}
```

关键字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 唯一标识，小写字母/数字/短横线，决定链接 `#/app/xxx` |
| `kind` | `web` 站内打开、`link` 新窗口、`download` 下载文件 |
| `url` | 程序地址，可以是完整网址或仓库内相对路径 |
| `embed` | `kind: web` 时是否允许站内 iframe 打开 |
| `versionUrl` | 可选，读取纯文本版本号自动更新详情页 |
| `free` / `featured` | 卡片显示「全免费」/「推荐」徽章 |

改完提交推送，Pages 约 1 分钟后更新。

> 站内打开要求对方站点允许被嵌入（不能有 `X-Frame-Options: DENY` 或
> `CSP frame-ancestors 'none'`）。不允许的用 `kind: "link"`。

## 目前挂上的程序

分类共六个：**学习成长**（志愿宝、我的大学、错题本）、**初中**（初中物理、初中化学、初中英语）、**高中**（高中物理、高中化学、高中英语）、**创作与生活**（许愿池、电子日记、电子贺卡、表情工坊、视频剪辑）、**现场互动**（多屏跑马灯、灯墙）、**其他**（越词通）。筛选按钮按程序列表里首次出现的顺序排列。

| 程序 | 分类 | 地址 | 打开方式 |
| --- | --- | --- | --- |
| 志愿宝 1.2.15 | 学习成长 | https://feifeigongzhu123.github.io/zhiyuanbao/ | 站内嵌入 / 新窗口 |
| 我的大学 2026.11 | 学习成长 | https://feifeigongzhu123.github.io/universities/ | 站内嵌入 / 新窗口 |
| 错题本 0.2.0 | 学习成长 | https://feifeigongzhu123.github.io/wrong-notebook/ | 站内嵌入 / 新窗口 |
| 初中物理动画课 1.2.0 | 初中 | https://feifeigongzhu123.github.io/physics-junior-course/ | 站内嵌入 / 新窗口 |
| 初中化学动画课 1.4.0 | 初中 | https://feifeigongzhu123.github.io/chemistry-junior-course/ | 站内嵌入 / 新窗口 |
| 初中英语背单词 2.1.0 | 初中 | https://feifeigongzhu123.github.io/english-daily/junior/ | 站内嵌入 / 新窗口 |
| 高中物理动画课 1.2.0 | 高中 | https://feifeigongzhu123.github.io/physics-senior-course/ | 站内嵌入 / 新窗口 |
| 高中化学动画课 1.4.0 | 高中 | https://feifeigongzhu123.github.io/chemistry-senior-course/ | 站内嵌入 / 新窗口 |
| 高中英语背单词 2.1.0 | 高中 | https://feifeigongzhu123.github.io/english-daily/senior/ | 站内嵌入 / 新窗口 |
| 许愿池 | 创作与生活 | https://feifeigongzhu123.pythonanywhere.com/ | 新窗口（对方禁止嵌入） |
| 电子日记 1.3.0 | 创作与生活 | https://feifeigongzhu123.github.io/dianzi-riji/ | 站内嵌入 / 新窗口 |
| 电子贺卡 1.1.0 | 创作与生活 | https://feifeigongzhu123.github.io/lumicard/ | 站内嵌入 / 新窗口 |
| 表情工坊 1.11.0 | 创作与生活 | https://feifeigongzhu123.github.io/emoji-studio/ | 站内嵌入 / 新窗口 |
| 视频剪辑 | 创作与生活 | https://feifeigongzhu123.github.io/haomiao-jianji/ | 站内嵌入 / 新窗口 |
| 多屏跑马灯 1.1.0 | 现场互动 | https://feifeigongzhu123.github.io/led-scroller/ | 站内嵌入 / 新窗口 |
| 灯墙 1.0.0 | 现场互动 | https://feifeigongzhu123.github.io/light-wall/ | 站内嵌入 / 新窗口 |
| 越词通 1.3.0 | 其他 | https://feifeigongzhu123.github.io/viet-daily/ | 站内嵌入 / 新窗口 |

详情页会读取各站点的 `VERSION` 文件，自动更新显示的版本号。应用内容本身是直接嵌入原网址，
升级部署后打开就是新版；浏览器或 Service Worker 可能缓存旧资源，站内窗口右上角有「刷新」按钮。

## 使用统计

统计用 **百度统计**，国内可访问、免费、访客不需要 VPN。

1. 在 https://tongji.baidu.com 添加站点，域名填 `feifeigongzhu123.github.io`
2. 把 `hm.js?` 后面那串 ID 填到 `assets/config.js` 的 `baiduId`

之后每次打开某个程序详情页，会上报事件：分类 `应用`、动作 `打开详情`、标签为程序 id。

在百度统计后台「事件分析」里按标签分组，就能看到每个程序被打开多少次、多少访客。
数字只在统计后台查看，页面卡片上不显示。

## 首次打开较慢

网页程序第一次打开要下载页面、脚本和音频，站内窗口会显示「正在加载…」，并且延迟 200ms
才出现，避免快应用闪一下。之后浏览器和应用自己的缓存会保留资源；支持离线的应用断网也能用。

如果应用希望在「真正准备好」时再关闭加载提示，可以在页面里通知 AppBox：

```js
if (window.parent !== window) {
  window.parent.postMessage({ type: 'appbox-ready', app: 'wuli' }, '*');
}
```

`app` 用 `data/apps.json` 里的 `id`。没有这个信号时，回退到 iframe 的 load 事件。

## 目录结构

```
AppBox/
├─ index.html              商店首页 + 详情页 + 使用指南
├─ .nojekyll               告诉 GitHub Pages 不要用 Jekyll 处理
├─ assets/
│  ├─ config.js            站点信息、百度统计 ID
│  ├─ app.js               页面逻辑
│  ├─ style.css
│  └─ icons/               各程序的 SVG 图标
├─ data/
│  └─ apps.json            ★ 程序列表
├─ apps/                   可放仓库内的网页程序（当前为空）
├─ files/                  可下载文件
├─ server.py               本地预览（只读）
├─ start.bat               本地启动
└─ README.md
```

## 本地预览

双击 `start.bat`，访问 http://localhost:8080 。`server.py` 是只读静态服务器，
没有任何上传接口，和生产环境行为一致。

## 免费额度（GitHub）

- Pages 站点：不超过 **1 GB**，带宽约 **100 GB/月**（软限制）
- 仓库单文件：**100 MB** 上限，超过 50 MB 会警告
- 更大的安装包请放到 **GitHub Releases**（单文件小于 2 GiB），再在商店里用「外部网址」链接过去

## 备份

所有内容都在仓库里：`data/apps.json`、`assets/`、`apps/`、`files/`。
备份就是 `git clone`。

## 安全说明

- 站点没有任何上传、写入或删除接口，也没有保存任何令牌。
- 仓库公开可见；不要往仓库里放密码、令牌或私人数据。
- 站内嵌入的第三方页面与 AppBox 同源运行，只添加你信任的站点。

## 免责声明

本站为个人学习作品展示，所有程序免费提供，仅供学习交流，不作商业用途。
程序中的教材、词表、图片、音频等版权归原出版社或权利人所有；如有侵权，请通过
[GitHub Issues](https://github.com/feifeigongzhu123/AppBox/issues) 联系删除。
站内嵌入的第三方页面由其各自站点负责，本站不对其内容、可用性或使用后果承担责任。
