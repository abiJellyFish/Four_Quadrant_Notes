# API 接口文档

## 说明

本应用为 Electron 桌面应用，接口基于 **IPC（Inter-Process Communication）** 协议，而非 HTTP。设计上借鉴 RESTful 风格：

- **通道命名**遵循 `{资源}:{操作}` 模式，资源名用单数名词
- **请求-响应**模式使用 `ipcMain.handle` / `ipcRenderer.invoke`（异步 Promise）
- **推送事件**使用 `webContents.send`（对应 Web 的 SSE，服务端主动推送）
- **统一响应结构** `{ success, data, error }` 贯穿全部接口

所有接口由渲染进程通过 `window.api` 调用，底层经 `contextBridge` 桥接到主进程。

---

## 一、统一响应结构

### 1.1 成功响应

```json
{
  "success": true,
  "data": { ... }
}
```

### 1.2 失败响应

```json
{
  "success": false,
  "error": "错误描述"
}
```

### 1.3 错误码表

| 错误码 | HTTP 类比 | 含义 | 触发场景 |
|--------|-----------|------|----------|
| `INVALID_INPUT` | 400 | 请求参数不合法 | 标题为空、日期格式错误、象限值不在枚举范围内 |
| `NOT_FOUND` | 404 | 资源不存在 | 任务/步骤/快照/存档 ID 查不到 |
| `CONSTRAINT_VIOLATION` | 409 | 数据约束冲突 | 同一日期重复创建快照（唯一索引冲突，已改为幂等则不会触发） |
| `DB_ERROR` | 500 | 数据库操作失败 | SQLite 写入异常、磁盘满、文件权限问题 |
| `UNKNOWN` | 500 | 未知错误 | 未预期的异常，主进程 catch 兜底 |

---

## 二、任务接口

### 2.1 创建任务

```
通道: task:create
说明: 在指定象限中创建一条新任务，自动生成 UUID 和时间戳
```

**请求：**

```json
{
  "title": "完成季度报告",
  "quadrant": "urgent-important",
  "description": "汇总 Q3 各模块数据，输出 PPT",
  "due_date": "2026-07-25"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 是 | 任务标题，不能为空 |
| quadrant | string | 是 | `urgent-important` / `not-urgent-important` / `urgent-not-important` / `not-urgent-not-important` |
| description | string | 否 | 任务描述，默认空字符串 |
| due_date | string | 否 | 截止日期，格式 `YYYY-MM-DD`，默认 null |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "title": "完成季度报告",
    "description": "汇总 Q3 各模块数据，输出 PPT",
    "experience": "",
    "quadrant": "urgent-important",
    "status": "todo",
    "due_date": "2026-07-25",
    "is_favorited": false,
    "sort_order": 0,
    "created_at": "2026-07-20 14:30:00",
    "updated_at": "2026-07-20 14:30:00",
    "completed_at": null
  }
}
```

**响应（失败）：**

```json
{
  "success": false,
  "error": "标题不能为空"
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | title 为空或仅含空白字符 |
| `INVALID_INPUT` | quadrant 不在枚举范围内 |
| `INVALID_INPUT` | due_date 格式不符合 `YYYY-MM-DD` |
| `DB_ERROR` | SQLite 插入失败 |

---

### 2.2 更新任务

```
通道: task:update
说明: 部分更新任务字段，只更新传入的非 undefined 字段，自动更新 updated_at
```

**请求：**

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "title": "完成季度报告（修订版）",
  "description": "补充海外市场数据",
  "experience": "上次遗漏了欧洲区数据，这次提前和欧洲负责人对齐",
  "due_date": "2026-07-28"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 任务 ID |
| title | string | 否 | 新标题 |
| description | string | 否 | 新描述 |
| experience | string | 否 | 新经验笔记 |
| due_date | string\|null | 否 | 新截止日期，传 null 清除截止日期 |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "title": "完成季度报告（修订版）",
    "description": "补充海外市场数据",
    "experience": "上次遗漏了欧洲区数据，这次提前和欧洲负责人对齐",
    "quadrant": "urgent-important",
    "status": "todo",
    "due_date": "2026-07-28",
    "is_favorited": false,
    "sort_order": 0,
    "created_at": "2026-07-20 14:30:00",
    "updated_at": "2026-07-20 15:00:00",
    "completed_at": null
  }
}
```

**响应（失败）：**

```json
{
  "success": false,
  "error": "任务不存在"
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `INVALID_INPUT` | title 传了但为空字符串 |
| `INVALID_INPUT` | due_date 格式不符合 `YYYY-MM-DD` |
| `NOT_FOUND` | id 对应的任务不存在 |
| `DB_ERROR` | SQLite 更新失败 |

---

### 2.3 删除任务

```
通道: task:delete
说明: 删除任务及其关联的全部步骤（CASCADE）
```

**请求：**

```json
"a1b2c3d4-e5f6-7890-abcd-ef1234567890"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 任务 ID |

**响应（成功）：**

```json
{
  "success": true
}
```

**响应（失败）：**

```json
{
  "success": false,
  "error": "任务不存在"
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的任务不存在 |
| `DB_ERROR` | SQLite 删除失败 |

---

### 2.4 获取全部任务

```
通道: task:getAll
说明: 获取所有任务及其步骤，按象限分组、sort_order 排序
```

**请求：**

```json
null
```

无需参数。

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "urgent-important": [
      {
        "id": "a1b2c3d4-...",
        "title": "完成季度报告",
        "description": "汇总 Q3 各模块数据",
        "experience": "",
        "quadrant": "urgent-important",
        "status": "todo",
        "due_date": "2026-07-25",
        "is_favorited": true,
        "sort_order": 0,
        "created_at": "2026-07-20 14:30:00",
        "updated_at": "2026-07-20 14:30:00",
        "completed_at": null,
        "steps": [
          {
            "id": "s1-...",
            "task_id": "a1b2c3d4-...",
            "content": "收集各模块数据",
            "is_checked": true,
            "sort_order": 0,
            "created_at": "2026-07-20 14:31:00"
          },
          {
            "id": "s2-...",
            "task_id": "a1b2c3d4-...",
            "content": "制作 PPT",
            "is_checked": false,
            "sort_order": 1,
            "created_at": "2026-07-20 14:31:00"
          }
        ]
      }
    ],
    "not-urgent-important": [ ... ],
    "urgent-not-important": [ ... ],
    "not-urgent-not-important": [ ... ]
  }
}
```

**响应（失败）：**

```json
{
  "success": false,
  "error": "数据库读取失败"
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `DB_ERROR` | SQLite 查询失败 |

---

### 2.5 获取单个任务

```
通道: task:getById
说明: 根据 ID 获取任务详情及其步骤
```

**请求：**

```json
"a1b2c3d4-e5f6-7890-abcd-ef1234567890"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 任务 ID |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "title": "完成季度报告",
    "description": "汇总 Q3 各模块数据",
    "experience": "",
    "quadrant": "urgent-important",
    "status": "todo",
    "due_date": "2026-07-25",
    "is_favorited": true,
    "sort_order": 0,
    "created_at": "2026-07-20 14:30:00",
    "updated_at": "2026-07-20 14:30:00",
    "completed_at": null,
    "steps": [
      {
        "id": "s1-...",
        "task_id": "a1b2c3d4-...",
        "content": "收集各模块数据",
        "is_checked": true,
        "sort_order": 0,
        "created_at": "2026-07-20 14:31:00"
      }
    ]
  }
}
```

**响应（失败）：**

```json
{
  "success": false,
  "error": "任务不存在"
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的任务不存在 |

---

### 2.6 按象限获取任务

```
通道: task:getByQuadrant
说明: 获取指定象限下所有任务及其步骤，按 sort_order 排序
```

**请求：**

```json
"urgent-important"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 象限标识 |

**响应（成功）：**

```json
{
  "success": true,
  "data": [
    {
      "id": "a1b2c3d4-...",
      "title": "完成季度报告",
      "description": "...",
      "experience": "",
      "quadrant": "urgent-important",
      "status": "todo",
      "due_date": "2026-07-25",
      "is_favorited": false,
      "sort_order": 0,
      "created_at": "2026-07-20 14:30:00",
      "updated_at": "2026-07-20 14:30:00",
      "completed_at": null,
      "steps": [ ... ]
    }
  ]
}
```

**响应（失败）：**

```json
{
  "success": false,
  "error": "无效的象限标识"
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | quadrant 不在枚举范围内 |

---

### 2.7 获取收藏任务

```
通道: task:getFavorites
说明: 获取所有已收藏任务（is_favorited=1），不含步骤
```

**请求：**

```json
null
```

**响应（成功）：**

```json
{
  "success": true,
  "data": [
    {
      "id": "a1b2c3d4-...",
      "title": "完成季度报告",
      "description": "...",
      "experience": "",
      "quadrant": "urgent-important",
      "status": "todo",
      "due_date": "2026-07-25",
      "is_favorited": true,
      "sort_order": 0,
      "created_at": "2026-07-20 14:30:00",
      "updated_at": "2026-07-20 14:30:00",
      "completed_at": null
    }
  ]
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `DB_ERROR` | SQLite 查询失败 |

---

### 2.8 切换收藏状态

```
通道: task:toggleFavorite
说明: 翻转任务的 is_favorited 字段，收藏↔取消收藏
```

**请求：**

```json
"a1b2c3d4-e5f6-7890-abcd-ef1234567890"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 任务 ID |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "is_favorited": true
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的任务不存在 |

---

### 2.9 切换完成状态

```
通道: task:toggleStatus
说明: 翻转任务完成状态，todo→done 时自动写入 completed_at，done→todo 时清空 completed_at
```

**请求：**

```json
"a1b2c3d4-e5f6-7890-abcd-ef1234567890"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 任务 ID |

**响应（成功 — 标记完成）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "status": "done",
    "completed_at": "2026-07-20 16:00:00"
  }
}
```

**响应（成功 — 重开任务）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "status": "todo",
    "completed_at": null
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的任务不存在 |

---

### 2.10 切换象限

```
通道: task:changeQuadrant
说明: 将任务移动到目标象限，自动更新 updated_at
```

**请求：**

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "quadrant": "not-urgent-important"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 任务 ID |
| quadrant | string | 是 | 目标象限 |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "title": "完成季度报告",
    "quadrant": "not-urgent-important",
    "status": "todo",
    "due_date": "2026-07-25",
    "is_favorited": false,
    "sort_order": 0,
    "updated_at": "2026-07-20 16:10:00"
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `INVALID_INPUT` | quadrant 不在枚举范围内 |
| `NOT_FOUND` | id 对应的任务不存在 |

---

### 2.11 任务排序

```
通道: task:reorder
说明: 调整任务在同象限内的排序位置，自动重排涉及的任务 sort_order
```

**请求：**

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "targetIndex": 2,
  "quadrant": "urgent-important"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 要移动的任务 ID |
| targetIndex | number | 是 | 目标位置（从 0 开始） |
| quadrant | string | 是 | 目标象限（同象限内排序） |

**响应（成功）：**

```json
{
  "success": true
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `INVALID_INPUT` | targetIndex 为负数 |
| `INVALID_INPUT` | quadrant 不在枚举范围内 |
| `NOT_FOUND` | id 对应的任务不存在 |

---

## 三、步骤接口

### 3.1 创建步骤

```
通道: step:create
说明: 在指定任务下创建一条子步骤
```

**请求：**

```json
{
  "task_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "content": "收集各模块数据"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| task_id | string | 是 | 所属任务 ID |
| content | string | 是 | 步骤内容，不能为空 |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "s1e5f6-7890-abcd-ef12-34567890abcd",
    "task_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "content": "收集各模块数据",
    "is_checked": false,
    "sort_order": 0,
    "created_at": "2026-07-20 14:31:00"
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | task_id 为空 |
| `INVALID_INPUT` | content 为空或仅含空白字符 |
| `NOT_FOUND` | task_id 对应的任务不存在 |
| `DB_ERROR` | SQLite 插入失败 |

---

### 3.2 更新步骤

```
通道: step:update
说明: 更新步骤内容
```

**请求：**

```json
{
  "id": "s1e5f6-7890-abcd-ef12-34567890abcd",
  "content": "收集各模块数据并整理成表格"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 步骤 ID |
| content | string | 是 | 新内容，不能为空 |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "s1e5f6-7890-abcd-ef12-34567890abcd",
    "task_id": "a1b2c3d4-...",
    "content": "收集各模块数据并整理成表格",
    "is_checked": false,
    "sort_order": 0,
    "created_at": "2026-07-20 14:31:00"
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `INVALID_INPUT` | content 为空或仅含空白字符 |
| `NOT_FOUND` | id 对应的步骤不存在 |

---

### 3.3 删除步骤

```
通道: step:delete
说明: 删除一条步骤
```

**请求：**

```json
"s1e5f6-7890-abcd-ef12-34567890abcd"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 步骤 ID |

**响应（成功）：**

```json
{
  "success": true
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的步骤不存在 |

---

### 3.4 切换步骤完成状态

```
通道: step:toggle
说明: 翻转步骤的勾选状态
```

**请求：**

```json
"s1e5f6-7890-abcd-ef12-34567890abcd"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 步骤 ID |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "s1e5f6-7890-abcd-ef12-34567890abcd",
    "is_checked": true
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的步骤不存在 |

---

### 3.5 步骤排序

```
通道: step:reorder
说明: 调整步骤在所属任务中的排序位置
```

**请求：**

```json
{
  "id": "s1e5f6-7890-abcd-ef12-34567890abcd",
  "targetIndex": 1
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 步骤 ID |
| targetIndex | number | 是 | 目标位置（从 0 开始） |

**响应（成功）：**

```json
{
  "success": true
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `INVALID_INPUT` | targetIndex 为负数 |
| `NOT_FOUND` | id 对应的步骤不存在 |

---

### 3.6 获取任务的所有步骤

```
通道: step:getByTaskId
说明: 获取指定任务下的全部步骤，按 sort_order 排序
```

**请求：**

```json
"a1b2c3d4-e5f6-7890-abcd-ef1234567890"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 任务 ID |

**响应（成功）：**

```json
{
  "success": true,
  "data": [
    {
      "id": "s1-...",
      "task_id": "a1b2c3d4-...",
      "content": "收集各模块数据",
      "is_checked": true,
      "sort_order": 0,
      "created_at": "2026-07-20 14:31:00"
    },
    {
      "id": "s2-...",
      "task_id": "a1b2c3d4-...",
      "content": "制作 PPT",
      "is_checked": false,
      "sort_order": 1,
      "created_at": "2026-07-20 14:31:00"
    }
  ]
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | task_id 为空 |
| `DB_ERROR` | SQLite 查询失败 |

---

## 四、每日快照接口

### 4.1 创建每日快照

```
通道: snapshot:createDaily
说明: 生成指定日期的任务状态快照。若该日期已有快照则覆盖（幂等）。
      应用启动时自动调用（日期 = 昨天），用户也可通过日历手动触发。
```

**请求：**

```json
"2026-07-19"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 日期，格式 `YYYY-MM-DD` |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "snap-1234-abcd-...",
    "date": "2026-07-19",
    "snapshot_data": "{\"version\":1,\"tasks\":[...]}",
    "created_at": "2026-07-20 09:00:01"
  }
}
```

`snapshot_data` 内 JSON 结构（反序列化后）：

```json
{
  "version": 1,
  "tasks": [
    {
      "id": "a1b2c3d4-...",
      "title": "完成季度报告",
      "description": "汇总 Q3 各模块数据",
      "experience": "欧洲数据需要提前对齐",
      "quadrant": "urgent-important",
      "status": "done",
      "due_date": "2026-07-25",
      "is_favorited": true,
      "steps": [
        { "content": "收集数据", "is_checked": true },
        { "content": "制作 PPT", "is_checked": true }
      ],
      "created_at": "2026-07-15 10:00:00",
      "completed_at": "2026-07-19 18:00:00",
      "updated_at": "2026-07-19 18:00:00"
    }
  ]
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | date 格式不符合 `YYYY-MM-DD` |
| `DB_ERROR` | SQLite 写入失败 |

---

### 4.2 按日期获取快照

```
通道: snapshot:getByDate
说明: 获取指定日期的快照，不存在时返回 null
```

**请求：**

```json
"2026-07-19"
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 日期，格式 `YYYY-MM-DD` |

**响应（成功 — 有快照）：**

```json
{
  "success": true,
  "data": {
    "id": "snap-1234-abcd-...",
    "date": "2026-07-19",
    "snapshot_data": "{\"version\":1,\"tasks\":[...]}",
    "created_at": "2026-07-20 09:00:01"
  }
}
```

**响应（成功 — 无快照）：**

```json
{
  "success": true,
  "data": null
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | date 格式不符合 `YYYY-MM-DD` |

---

### 4.3 获取全部快照日期

```
通道: snapshot:getDates
说明: 获取所有已有快照的日期列表，供日历视图标记有数据的日期
```

**请求：**

```json
null
```

**响应（成功）：**

```json
{
  "success": true,
  "data": [
    "2026-07-15",
    "2026-07-16",
    "2026-07-17",
    "2026-07-18",
    "2026-07-19"
  ]
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `DB_ERROR` | SQLite 查询失败 |

---

## 五、存档接口

### 5.1 创建存档

```
通道: archive:create
说明: 将当前全部任务状态序列化为 JSON 并存入存档表，用户自定义名称和描述
```

**请求：**

```json
{
  "name": "Q3 复盘存档",
  "description": "季度结束时的完整任务状态"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 存档名称，不能为空 |
| description | string | 否 | 存档描述，默认空字符串 |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "arch-5678-efgh-...",
    "name": "Q3 复盘存档",
    "description": "季度结束时的完整任务状态",
    "snapshot_data": "{\"version\":1,\"tasks\":[...]}",
    "created_at": "2026-07-20 17:00:00"
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | name 为空或仅含空白字符 |
| `DB_ERROR` | SQLite 写入失败 |

---

### 5.2 获取存档列表

```
通道: archive:getAll
说明: 获取所有存档的元数据（不含 snapshot_data），按创建时间倒序排列
```

**请求：**

```json
null
```

**响应（成功）：**

```json
{
  "success": true,
  "data": [
    {
      "id": "arch-5678-efgh-...",
      "name": "Q3 复盘存档",
      "description": "季度结束时的完整任务状态",
      "created_at": "2026-07-20 17:00:00"
    },
    {
      "id": "arch-1234-abcd-...",
      "name": "项目启动前",
      "description": "",
      "created_at": "2026-07-01 09:00:00"
    }
  ]
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `DB_ERROR` | SQLite 查询失败 |

---

### 5.3 获取单个存档

```
通道: archive:getById
说明: 获取存档完整数据（含 snapshot_data），供存档详情查看
```

**请求：**

```json
"arch-5678-efgh-..."
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 存档 ID |

**响应（成功）：**

```json
{
  "success": true,
  "data": {
    "id": "arch-5678-efgh-...",
    "name": "Q3 复盘存档",
    "description": "季度结束时的完整任务状态",
    "snapshot_data": "{\"version\":1,\"tasks\":[...]}",
    "created_at": "2026-07-20 17:00:00"
  }
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的存档不存在 |

---

### 5.4 删除存档

```
通道: archive:delete
说明: 删除指定存档
```

**请求：**

```json
"arch-5678-efgh-..."
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| (payload) | string | 是 | 存档 ID |

**响应（成功）：**

```json
{
  "success": true
}
```

| 错误码 | 触发条件 |
|--------|----------|
| `INVALID_INPUT` | id 为空 |
| `NOT_FOUND` | id 对应的存档不存在 |
| `DB_ERROR` | SQLite 删除失败 |

---

## 六、推送事件（SSE 等价机制）

Electron 主进程通过 `webContents.send` 主动向渲染进程推送事件。渲染进程通过 `ipcRenderer.on` 监听。对应 Web 的 SSE（Server-Sent Events）。

### 6.1 事件：task:changed

```
触发时机: 任务创建、更新、删除、切换象限、切换状态、切换收藏、排序后
方向: 主进程 → 渲染进程
```

**事件数据格式：**

```json
{
  "action": "created",
  "taskId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "quadrant": "urgent-important",
  "timestamp": "2026-07-20 14:30:00"
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| action | string | `created` / `updated` / `deleted` / `quadrantChanged` / `statusToggled` / `favoriteToggled` / `reordered` |
| taskId | string | 受影响的 taskId |
| quadrant | string | 任务当前所在象限 |
| timestamp | string | 事件发生时间 |

**action 枚举说明：**

| action | 触发接口 | 前端响应建议 |
|--------|----------|-------------|
| `created` | task:create | 在对应象限列表追加新任务 |
| `updated` | task:update | 更新列表中对应任务的显示 |
| `deleted` | task:delete | 从列表中移除该任务 |
| `quadrantChanged` | task:changeQuadrant | 从旧象限移除，在新象限插入 |
| `statusToggled` | task:toggleStatus | 更新完成状态样式 |
| `favoriteToggled` | task:toggleFavorite | 若当前在收藏面板中则更新列表 |
| `reordered` | task:reorder | 重排列表顺序 |

### 6.2 事件：snapshot:created

```
触发时机: 每日快照自动生成或手动触发后
方向: 主进程 → 渲染进程
```

**事件数据格式：**

```json
{
  "date": "2026-07-19",
  "snapshotId": "snap-1234-abcd-...",
  "timestamp": "2026-07-20 09:00:01"
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| date | string | 快照日期 `YYYY-MM-DD` |
| snapshotId | string | 快照 ID |
| timestamp | string | 快照生成时间 |

### 6.3 渲染进程监听示例

```typescript
// 在 React 组件初始化时注册监听
useEffect(() => {
  const onTaskChanged = (_event: IpcRendererEvent, data: TaskChangedEvent) => {
    // 根据 action 类型更新本地状态
    switch (data.action) {
      case 'created':
        // 重新请求该象限任务列表
        break;
      case 'deleted':
        // 从本地状态中移除
        break;
      // ...
    }
  };

  const onSnapshotCreated = (_event: IpcRendererEvent, data: SnapshotCreatedEvent) => {
    // 更新日历视图的标记
  };

  window.electron.on('task:changed', onTaskChanged);
  window.electron.on('snapshot:created', onSnapshotCreated);

  return () => {
    window.electron.off('task:changed', onTaskChanged);
    window.electron.off('snapshot:created', onSnapshotCreated);
  };
}, []);
```

### 6.4 事件注册（Preload）

```typescript
// preload/index.ts 中额外暴露事件监听方法
contextBridge.exposeInMainWorld('electron', {
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    const validChannels = ['task:changed', 'snapshot:created'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args));
    }
  },
  off: (channel: string, callback: (...args: unknown[]) => void) => {
    const validChannels = ['task:changed', 'snapshot:created'];
    if (validChannels.includes(channel)) {
      ipcRenderer.removeListener(channel, callback);
    }
  },
});
```

---

## 七、TypeScript 类型汇总

```typescript
// === 枚举 ===

type Quadrant =
  | 'urgent-important'
  | 'not-urgent-important'
  | 'urgent-not-important'
  | 'not-urgent-not-important';

type TaskStatus = 'todo' | 'done';

type TaskChangeAction =
  | 'created'
  | 'updated'
  | 'deleted'
  | 'quadrantChanged'
  | 'statusToggled'
  | 'favoriteToggled'
  | 'reordered';

// === 实体 ===

interface Task {
  id: string;
  title: string;
  description: string;
  experience: string;
  quadrant: Quadrant;
  status: TaskStatus;
  due_date: string | null;
  is_favorited: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

interface TaskWithSteps extends Task {
  steps: TaskStep[];
}

interface TaskStep {
  id: string;
  task_id: string;
  content: string;
  is_checked: boolean;
  sort_order: number;
  created_at: string;
}

interface DailySnapshot {
  id: string;
  date: string;
  snapshot_data: string;
  created_at: string;
}

interface Archive {
  id: string;
  name: string;
  description: string;
  snapshot_data: string;
  created_at: string;
}

interface ArchiveSummary {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

// === 快照内嵌结构 ===

interface SnapshotPayload {
  version: number;
  tasks: SnapshotTask[];
}

interface SnapshotTask {
  id: string;
  title: string;
  description: string;
  experience: string;
  quadrant: Quadrant;
  status: TaskStatus;
  due_date: string | null;
  is_favorited: boolean;
  steps: SnapshotStep[];
  created_at: string;
  completed_at: string | null;
  updated_at: string;
}

interface SnapshotStep {
  content: string;
  is_checked: boolean;
}

// === API ===

interface ApiResult<T> {
  success: true;
  data: T;
}

interface ApiError {
  success: false;
  error: string;
}

type ApiResponse<T> = ApiResult<T> | ApiError;

// === 请求输入 ===

interface CreateTaskInput {
  title: string;
  quadrant: Quadrant;
  description?: string;
  due_date?: string;
}

interface UpdateTaskInput {
  id: string;
  title?: string;
  description?: string;
  experience?: string;
  due_date?: string | null;
}

interface ChangeQuadrantInput {
  id: string;
  quadrant: Quadrant;
}

interface ReorderInput {
  id: string;
  targetIndex: number;
  quadrant: Quadrant;
}

interface CreateStepInput {
  task_id: string;
  content: string;
}

interface UpdateStepInput {
  id: string;
  content: string;
}

interface CreateArchiveInput {
  name: string;
  description?: string;
}

// === 推送事件 ===

interface TaskChangedEvent {
  action: TaskChangeAction;
  taskId: string;
  quadrant: Quadrant;
  timestamp: string;
}

interface SnapshotCreatedEvent {
  date: string;
  snapshotId: string;
  timestamp: string;
}
```

---

## 八、接口索引

| # | 通道 | 方向 | 说明 |
|---|------|------|------|
| 1 | `task:create` | 渲染→主 | 创建任务 |
| 2 | `task:update` | 渲染→主 | 更新任务 |
| 3 | `task:delete` | 渲染→主 | 删除任务 |
| 4 | `task:getAll` | 渲染→主 | 获取全部任务 |
| 5 | `task:getById` | 渲染→主 | 获取单个任务 |
| 6 | `task:getByQuadrant` | 渲染→主 | 按象限获取任务 |
| 7 | `task:getFavorites` | 渲染→主 | 获取收藏任务 |
| 8 | `task:toggleFavorite` | 渲染→主 | 切换收藏 |
| 9 | `task:toggleStatus` | 渲染→主 | 切换完成状态 |
| 10 | `task:changeQuadrant` | 渲染→主 | 切换象限 |
| 11 | `task:reorder` | 渲染→主 | 任务排序 |
| 12 | `step:create` | 渲染→主 | 创建步骤 |
| 13 | `step:update` | 渲染→主 | 更新步骤 |
| 14 | `step:delete` | 渲染→主 | 删除步骤 |
| 15 | `step:toggle` | 渲染→主 | 切换步骤勾选 |
| 16 | `step:reorder` | 渲染→主 | 步骤排序 |
| 17 | `step:getByTaskId` | 渲染→主 | 获取任务的步骤 |
| 18 | `snapshot:createDaily` | 渲染→主 | 创建每日快照 |
| 19 | `snapshot:getByDate` | 渲染→主 | 按日期获取快照 |
| 20 | `snapshot:getDates` | 渲染→主 | 获取全部快照日期 |
| 21 | `archive:create` | 渲染→主 | 创建存档 |
| 22 | `archive:getAll` | 渲染→主 | 获取存档列表 |
| 23 | `archive:getById` | 渲染→主 | 获取单个存档 |
| 24 | `archive:delete` | 渲染→主 | 删除存档 |
| E1 | `task:changed` | 主→渲染 | 任务变更推送 |
| E2 | `snapshot:created` | 主→渲染 | 快照生成推送 |
