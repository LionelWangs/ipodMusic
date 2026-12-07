# Lionel Music

<img src="build/icon.png" width="96" alt="Lionel Music 图标" align="right">

一台悬浮在桌面上的 iPod 风格音乐播放器。保留点击轮、菜单、屏幕和机身材质的触觉体验，同时接入网易云音乐的扫码登录、歌单与播放链路。

[下载 macOS DMG](https://github.com/LionelWangs/ipodMusic/releases/latest/download/Lionel-Music-0.1.0-arm64.dmg) · [体验网址](https://lionelwangs.github.io/ipodMusic/) · [GitHub 仓库](https://github.com/LionelWangs/ipodMusic)

## 界面预览

三套皮肤共用同一份播放状态和导航状态，切换时不会重载当前歌曲。

<table>
  <tr>
    <td><img src="docs/screenshots/classic.png" width="240" alt="经典银皮肤"></td>
    <td><img src="docs/screenshots/midnight.png" width="240" alt="午夜玻璃皮肤"></td>
    <td><img src="docs/screenshots/clear.png" width="240" alt="透明收藏版皮肤"></td>
  </tr>
  <tr>
    <td align="center">经典银 Classic Silver</td>
    <td align="center">午夜玻璃 Midnight Glass</td>
    <td align="center">透明收藏版 Clear Collector</td>
  </tr>
</table>

右键 iPod 可打开桌宠菜单，切换皮肤、调整缩放与不透明度，以及设置窗口置顶。

![右键桌宠菜单](docs/screenshots/context-menu.png)

桌面版右键菜单可直接打开网易云扫码登录：

![扫码登录](docs/screenshots/login.png)

## 当前功能

- 三套完整皮肤：经典银、午夜玻璃、透明收藏版，支持即时切换与本地持久化。
- 点击轮：支持鼠标/触控板拖动、方向键、确认与返回，旋转跨角度边界时保持短路径步进。
- 桌宠窗口：透明无边框、顶部拖动区、右键菜单、30% 到 125% 缩放和 35% 到 100% 不透明度。
- 播放状态：播放/暂停、上一首/下一首、队列、进度与音量；右键菜单和点击轮都可控制，切换皮肤不中断播放。
- 默认队列为空，不使用演示歌曲；未选择歌曲时显示真实空状态。
- 网易云：二维码登录、账号状态、歌单列表、歌单曲目和合法音源播放；歌单和曲目可直接点击打开与播放。
- 歌曲：进入“音乐 → 歌曲”会自动读取“我喜欢的音乐”，支持搜索歌曲并直接播放结果。
- 完整页面：发现、我喜欢的、专辑、歌手、最近播放和设置均已接入真实数据或本地状态，不再显示占位内容。
- 中文界面：菜单、状态、账号、歌单和曲目均使用中文显示。
- 机身视角：右键菜单一键切换正面/背面，不再依赖拖拽翻转。
- 可访问性：按钮具备中文名称与键盘入口，支持 `prefers-reduced-motion`。

网页预览用于体验界面和点击轮；扫码登录、窗口置顶和退出播放器需要桌面版。受版权保护的歌曲播放仍取决于网易云接口在当前账号下合法提供的音源。

## 本地运行

需要 Node.js 22+ 与 npm。

```bash
npm install
npm run dev
```

构建生产版本并用 Electron 启动：

```bash
npm run build
npx electron .
```

### macOS DMG 打包

先安装依赖，然后执行：

```bash
npm run dist:mac
```

产物位于：

```text
dist/Lionel-Music-0.1.0-arm64.dmg
```

打包配置写在 `package.json` 的 `build` 字段中：应用 ID 为 `com.lionel.music`，图标使用 `build/icon.icns`，目标架构为 macOS arm64，输出目录为 `dist`。`electronDist` 指向本地已安装的 Electron，避免打包时重复下载运行时。

DMG 使用 ad-hoc 签名，不包含 Apple Developer ID 签名和公证。首次打开下载的应用时，macOS 可能提示未验证开发者；可在“系统设置 → 隐私与安全性”中选择仍要打开，或执行：

```bash
xattr -d com.apple.quarantine dist/Lionel-Music-0.1.0-arm64.dmg
```

已发布的 DMG 可从 README 顶部的“下载 macOS DMG”链接获取。

## 操作方式

- 在点击轮上按住并旋转：移动菜单选中项。
- 方向键：与点击轮共用同一套菜单导航。
- 中央按钮：确认当前项；在主菜单直接进入“正在播放”。
- `MENU`：返回上一级。
- `⌘/Ctrl + 1`、`2`、`3`：切换三套皮肤。
- 右键播放器：打开外观与系统菜单。
- 右键菜单顶部：直接播放/暂停、上一首、下一首。
- 右键播放器 → 账号登录：直接打开网易云扫码登录页。
- 右键播放器 → 我的歌单：查看已同步的网易云歌单。
- 点击“账号”摘要或歌单列表中的歌单可打开曲目，点击曲目直接播放。
- 右键播放器 → 查看背面/返回正面：切换机身视角。

## 验证

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

`test:e2e` 会启动真实 Electron 窗口，验证 30% 缩放、三套皮肤与空状态，并将截图写入 `test-results/skins/`。

## 项目结构

```text
src/main/       Electron 主进程、窗口、IPC 与网易云服务
src/preload/    类型化、最小化的渲染进程桥接
src/renderer/   React 界面、皮肤、点击轮、屏幕与桌宠菜单
src/shared/     跨进程共享的领域类型与 IPC 契约
blender/        机身视角预渲染脚本
docs/           设计文档、截图与静态体验页
tests/          单元测试与 Electron 冒烟测试
```

## 说明

本项目使用原创机身与 `LIONEL` 标识，借用 iPod 的点击轮交互语言，不包含 Apple 商标或官方素材。网易云能力仅用于用户拥有合法访问权限的场景，不绕过会员、地区、版权或 DRM 限制。
