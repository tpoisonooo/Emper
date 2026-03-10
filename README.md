# Architect.md

**明约**，一款以“明末边军一小兵”小说为背景的策略游戏。故事的主人公是一位中学历史老师，意外穿越到了明朝保安州舜乡堡，一名守城兵身上。时处公元 1626 年，明末外有女真努尔哈赤入侵；内有饥民义军四起..

游戏玩法以《皇帝养成计划》《三国志》《维多利亚》风格为基调，引入特点：

- 创造分配制度。流民四起根因在土地分配，玩家能否持续创新，以平衡各方矛盾？
- 具身 Agent。你的队友不再是规则式的任务 NPC；对手都具备 NOI 金牌（数学）水准。

## 项目概述

- **目标**: 轻量级 Web 游戏，支持手机浏览器
- **开源协议**: GPL-3.0
- **技术栈**: Python (FastAPI) + 纯前端 (HTML/CSS/JS)
- **部署**: 单文件可执行或简单 Docker 部署

---

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **后端** | Python 3.10+ | FastAPI 框架 |
| **数据库** | SQLite | 零配置，单文件存储 |
| **前端** | 原生 HTML5 + CSS3 + ES6 | 无构建工具，直接运行 |
| **UI 框架** | 可选 Pico.css / Tailwind CDN | 轻量级 CSS 框架 |
| **图标** | emoji / 纯 CSS 图标 | 无需图标字体文件 |

---

## 架构设计

### 整体结构

```
┌─────────────────────────────────────────┐
│           前端 (Browser)                 │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │  页面路由 │ │ UI 组件 │ │ 状态管理 │   │
│  └────┬────┘ └─────────┘ └────┬────┘   │
│       └─────────────────────────┘       │
│                   │                     │
│              HTTP API                   │
│                   │                     │
└───────────────────┼─────────────────────┘
                    │
┌───────────────────▼─────────────────────┐
│           后端 (FastAPI)                 │
│  ┌─────────────────────────────────┐    │
│  │         API Routes               │    │
│  │   /api/game/*  /api/auth/*       │    │
│  └─────────────────┬───────────────┘    │
│                    │                    │
│  ┌─────────────────▼───────────────┐    │
│  │      Services (游戏逻辑)         │    │
│  │   - GameEngine                 │    │
│  │   - EventEngine                │    │
│  │   - BattleEngine               │    │
│  └─────────────────┬───────────────┘    │
│                    │                    │
│  ┌─────────────────▼───────────────┐    │
│  │      Repositories (数据)         │    │
│  │   - SQLite 读写                 │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

### 目录结构

```
Emper/
├── main.py                 # 应用入口
├── requirements.txt        # Python 依赖
├── README.md              # 项目说明
│
├── backend/               # 后端代码
│   ├── __init__.py
│   ├── app.py             # FastAPI 应用实例
│   ├── config.py          # 配置文件
│   │
│   ├── api/               # API 路由
│   │   ├── __init__.py
│   │   ├── game.py        # 游戏相关接口
│   │   ├── auth.py        # 用户认证
│   │   └── save.py        # 存档管理
│   │
│   ├── engine/            # 游戏引擎（核心逻辑）
│   │   ├── __init__.py
│   │   ├── game_engine.py     # 主游戏循环
│   │   ├── event_engine.py    # 事件系统
│   │   ├── battle_engine.py   # 战斗系统
│   │   ├── character.py       # 角色属性
│   │   └── nation.py          # 领土管理
│   │
│   ├── models/            # 数据模型 (Pydantic)
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── game_state.py
│   │   └── events.py
│   │
│   └── db/                # 数据库
│       ├── __init__.py
│       ├── database.py    # 连接管理
│       └── schema.sql     # 表结构
│
├── frontend/              # 前端代码（纯静态文件）
│   ├── index.html         # 入口页面
│   ├── login.html         # 登录页
│   │
│   ├── css/
│   │   ├── style.css      # 主样式
│   │   ├── mobile.css     # 移动端适配
│   │   └── theme.css      # 主题变量
│   │
│   ├── js/
│   │   ├── app.js         # 主应用逻辑
│   │   ├── api.js         # API 封装
│   │   ├── router.js      # 简单路由
│   │   ├── state.js       # 状态管理
│   │   └── components/    # UI 组件
│   │       ├── palace.js
│   │       ├── court.js
│   │       ├── harem.js
│   │       └── battle.js
│   │
│   └── assets/            # 静态资源
│       └── images/        # 图片（尽量少用）
│
└── docs/                  # 文档
    ├── architect.md       # 本文件
    ├── api.md             # API 文档
    └── design.md          # 游戏设计文档
```

---

## 核心模块说明

### 1. 游戏引擎 (backend/engine/)

纯 Python 实现，不依赖任何 Web 框架，可独立测试。

```python
# 核心类设计
class GameEngine:
    """主游戏引擎"""
    def process_turn(self, action: Action) -> TurnResult:
        """处理一个回合"""
        pass

class EventEngine:
    """事件生成引擎"""
    def generate_random_event(self, state: GameState) -> Event:
        """根据游戏状态生成随机事件"""
        pass

class Character:
    """角色（皇帝、妃子、大臣等）"""
    pass

class Nation:
    """国家状态（国库、民心、军事等）"""
    pass
```

### 2. API 设计 (backend/api/)

RESTful API，JSON 通信。

```
POST   /api/auth/login          # 登录/注册
GET    /api/game/state          # 获取当前游戏状态
POST   /api/game/action         # 执行动作（上朝、宠幸等）
GET    /api/game/events         # 获取待处理事件
POST   /api/game/save           # 存档
GET    /api/game/load/{id}      # 读档
```

### 3. 前端架构 (frontend/)

无框架依赖，原生 JavaScript。

```javascript
// 核心模块
- api.js      # 封装 fetch，处理请求
- state.js    # 全局状态管理（类似 Redux 但极简）
- router.js   # 根据 URL hash 切换页面

// 页面组件（每个对应一个游戏场景）
- palace/     # 后宫
- court/      # 上朝
- harem/      # 御花园/妃子
- battle/     # 征战
- storage/    # 国库
```

---

## 手机浏览器适配

### 响应式断点

```css
/* mobile.css */
/* 手机竖屏 */
@media (max-width: 480px) {
    /* 单列布局，大按钮 */
}

/* 手机横屏/小平板 */
@media (min-width: 481px) and (max-width: 768px) {
    /* 双列布局 */
}

/* 平板/桌面 */
@media (min-width: 769px) {
    /* 多列布局 */
}
```

### 触摸优化

- 按钮最小 44x44px
- 支持滑动手势切换页面
- 虚拟键盘适配
- 禁止页面缩放（可选）

---

## 数据流

```
用户操作 → 前端 state.js → api.js → FastAPI → GameEngine → SQLite
                ↑                                        │
                └──────── JSON 响应 ←────────────────────┘
```

---

## 部署方案

### 方案 1：Python 直接运行（开发/测试）

```bash
pip install -r requirements.txt
python main.py
# 访问 http://localhost:8000
```

### 方案 2：Docker（生产）

```bash
docker build -t emper .
docker run -p 8000:8000 emper
```

### 方案 3：单文件可执行（PyInstaller）

```bash
pyinstaller --onefile main.py
# 生成独立可执行文件
```

---

## 开发计划

| 阶段 | 内容 | 时间 |
|------|------|------|
| 1 | 基础架构 | 1周 |
| 2 | 核心引擎（回合制基础） | 1周 |
| 3 | 幕府系统 + 国库 | 1周 |
| 5 | 征战系统 | 1周 |
| 6 | 事件系统 + 随机事件 | 1周 |
| 7 | 手机适配优化 | 1周 |

---

## 常用命令

```bash
# 开发
python main.py              # 启动开发服务器

# 依赖
pip install -r requirements.txt

# 数据库（SQLite 零配置，自动创建）
# 如需重置：删除 data/game.db

# 构建 Docker
docker build -t emper .
```

---

## 关键设计原则

1. **简单优先**: 能用原生不用框架，能写简单不写复杂
2. **手机优先**: 设计时先考虑手机体验，再适配桌面
3. **引擎独立**: game engine 不依赖 Web 层，可单元测试
4. **单文件部署**: 最终可打包为单个可执行文件
