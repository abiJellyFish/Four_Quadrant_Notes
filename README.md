# 四象限笔记 (Four-Quadrant Notes)

基于艾森豪威尔矩阵（Eisenhower Matrix）的离线桌面任务管理应用。将任务按「重要性」和「紧急性」两个维度分入四个象限，实现优先级可视化管理。

数据完全本地化存储（SQLite），无需网络、无需注册、无需云端同步。

## 技术栈

| 层面 | 选型 |
|------|------|
| 桌面框架 | Electron 28 |
| 前端框架 | React 18 + TypeScript |
| 样式方案 | Tailwind CSS 3 |
| 构建工具 | Vite 5 + electron-vite |
| 数据存储 | SQLite（better-sqlite3） |
| 图标库 | Lucide React |

## 功能特性

### 四象限任务管理
- 2×2 四象限网格布局，四个象限独立滚动
- 象限颜色区分：红色（重要紧急）、蓝色（重要不紧急）、橙色（紧急不重要）、灰色（不重要不紧急）
- 任务包含标题、描述、步骤清单、经验笔记、截止日期
- 下拉选择器切换任务所属象限
- 任务完成状态标记与收藏功能

### 左侧导航
- **收藏夹** — 展示所有已收藏任务列表，支持取消收藏
- **历史记录** — 日历视图选择日期，查看历史快照（只读），应用启动时自动生成每日快照
- **存档管理** — 手动创建命名存档、查看和删除存档

### 右侧详情面板
- 任务标题编辑
- 描述文本编辑
- 步骤清单（添加、删除、勾选完成）
- 经验笔记编辑
- 截止日期选择器
- 完成状态切换
- 收藏切换
- 象限切换

### 数据持久化
- SQLite 数据库存储在系统用户数据目录
- 通过 IPC 安全通信，渲染进程不直接访问 Node.js
- 关闭重开后所有数据完整恢复

## 项目结构

```
├── src/
│   ├── main/                    # Electron 主进程
│   │   ├── index.ts             # 应用入口，窗口创建
│   │   ├── db/                  # 数据库层
│   │   │   ├── connection.ts    # SQLite 连接管理
│   │   │   ├── migrations.ts    # 数据库迁移
│   │   │   ├── task.repo.ts     # 任务数据仓库
│   │   │   ├── step.repo.ts     # 步骤数据仓库
│   │   │   ├── snapshot.repo.ts # 快照数据仓库
│   │   │   └── archive.repo.ts  # 存档数据仓库
│   │   └── ipc/                 # IPC 通信处理器
│   │       ├── index.ts         # 注册所有 IPC 处理器
│   │       ├── task.ipc.ts
│   │       ├── step.ipc.ts
│   │       ├── snapshot.ipc.ts
│   │       └── archive.ipc.ts
│   ├── preload/
│   │   └── index.ts             # contextBridge 安全 API 暴露
│   ├── renderer/                # React 渲染进程
│   │   ├── App.tsx              # 应用根组件
│   │   ├── main.tsx             # React 挂载入口
│   │   ├── index.html           # HTML 模板
│   │   ├── components/
│   │   │   ├── layout/          # 布局组件（MainLayout、LeftSidebar、RightPanel）
│   │   │   ├── quadrant/        # 象限组件（QuadrantGrid、QuadrantColumn、TaskCard）
│   │   │   ├── task/            # 任务组件（TaskEditor、StepList、StepItem、QuadrantSelect）
│   │   │   ├── favorites/       # 收藏组件（FavoriteList）
│   │   │   ├── history/         # 历史组件（CalendarView、SnapshotView）
│   │   │   ├── archive/         # 存档组件（ArchiveList、ArchiveView）
│   │   │   └── common/          # 通用组件（ToastContainer）
│   │   ├── store/               # 状态管理（React Context）
│   │   │   ├── index.tsx        # AppProviders 组合
│   │   │   ├── TaskContext.tsx   # 任务状态管理
│   │   │   └── UIStore.tsx      # UI 状态管理
│   │   └── styles/
│   │       └── index.css        # Tailwind 入口
│   └── shared/
│       ├── types.ts             # 共享类型定义
│       └── global.d.ts          # 全局类型声明
├── resources/                   # 应用图标等资源
├── electron.vite.config.ts      # electron-vite 配置
├── tailwind.config.js           # Tailwind 配置
├── tsconfig.json                # TypeScript 配置
└── package.json
```

## 快速开始

### 环境要求

- **Node.js** ≥ 18
- **npm** ≥ 9
- **Windows 10 (21H2+)**（主要开发平台，macOS / Linux 理论上可运行）

### 安装与启动

```bash
# 1. 安装依赖（首次运行需要编译 native 模块 better-sqlite3）
npm install

# 2. 启动开发模式（热重载）
npm run dev

# 3. 构建生产版本
npm run build

# 4. 预览生产构建
npm run preview
```

> **注意**：`npm install` 会自动执行 `electron-rebuild` 为当前 Electron 版本编译 `better-sqlite3`。如果遇到编译错误，请确保系统已安装 C++ 编译工具链（Windows 上安装 [windows-build-tools](https://www.npmjs.com/package/windows-build-tools) 或 Visual Studio Build Tools）。

### 开发说明

- 开发模式下，Electron 窗口会自动打开并支持热模块替换（HMR）
- 数据存储在 `Electron app.getPath('userData')` 目录下的 `four-quadrant-notes.db` 文件中
- 修改主进程或 preload 代码后会自动重启 Electron 窗口

## 应用打包

使用 `electron-builder` 打包为可执行文件或安装包。

### 打包命令

```bash
# 1. 安装依赖 + 编译原生模块
npm install

# 2. 构建 + 打包（Windows）
npm run package:win
```

| 命令 | 产物 |
|------|------|
| `npm run package:win` | NSIS 安装包 + 便携版 |
| `npm run package:win:portable` | 仅便携版（免安装，单文件 .exe） |
| `npm run package:mac` | DMG 安装包 |
| `npm run package:linux` | AppImage |

产物输出到 `release/` 目录。

### 图标

需要两个图标文件放在 `resources/` 下：

| 文件 | 用途 | 格式 | 建议尺寸 |
|------|------|------|----------|
| `icon.png` | 应用图标、macOS / Linux 安装包 | PNG (RGBA) | 512×512 |
| `icon.ico` | Windows 安装程序图标 | ICO | 256×256 |

当前图标为四象限配色的田字格占位图，替换为正式图标后重新打包即可。

### 原生模块打包注意事项

本项目使用 `better-sqlite3` 原生模块，打包时需注意：

1. **`build.files` 必须包含运行时依赖。** `electron-vite` 的 `externalizeDepsPlugin()` 不会将 `node_modules` 打包进 `out/`，需要在 `build.files` 中显式声明：

```json
"files": [
  "out/**/*",
  "node_modules/better-sqlite3/**",
  "node_modules/bindings/**",
  "node_modules/file-uri-to-path/**",
  "node_modules/uuid/**"
]
```

> 不要写 `"!node_modules/**/*"` — 这会排除所有依赖，导致运行时 `ERR_MODULE_NOT_FOUND`。

2. **`.node` 二进制必须从 asar 解包：**

```json
"asarUnpack": ["node_modules/better-sqlite3/**"]
```

3. **打包后验证：**

```bash
# 检查 asar 中是否包含依赖
npx asar list release/win-unpacked/resources/app.asar | grep "better-sqlite3"

# 检查 .node 文件是否已解包
ls release/win-unpacked/resources/app.asar.unpacked/node_modules/better-sqlite3/build/Release/
```

4. **打包前确保没有残留的 Electron 进程**（上次崩溃可能留下僵尸进程，导致 exe 文件被锁定无法覆盖）：

```bash
# 查找并终止残留进程
powershell -Command "Get-Process -Name '*四象限*' | Stop-Process -Force"
```

## 数据安全

- 纯离线运行，不发起任何网络请求
- 数据存储在用户本地，不会上传到任何服务器
- 渲染进程隔离：前端代码通过 `contextBridge` 安全桥接与主进程通信，不直接访问 Node.js API
- 数据库操作使用参数化查询，防止 SQL 注入

## 后续计划

- 跨象限拖拽移动任务（dnd-kit）。象限矩形位置可拖拽。左侧模块栏位置可拖拽。
- 右侧任务详情栏可以拖动增大和缩小大小
- 系统原生通知提醒
- 开机自启 + 托盘常驻
- Markdown 渲染（经验笔记）
- 删除任务的回收站，保存10天
- 数据导出（Markdown / JSON / CSV）
- 可以自定义象限矩形框大小
- 三套主题颜色模板（浅色：light；深色：dark；solarized light）

## License

MIT
