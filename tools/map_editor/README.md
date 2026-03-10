# 明末地图编辑器

为 Emper 游戏设计的可视化地图编辑工具。

## 快速开始

### 方式一：Python HTTP 服务器（推荐，无需 npm）

```bash
# 进入目录
cd tools/map_editor

# 启动服务器
python3 simple_server.py

# 浏览器会自动打开 http://localhost:8080
```

### 方式二：Node.js + Vite（需要 npm）

```bash
# 进入目录
cd tools/map_editor

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 浏览器会自动打开 http://localhost:5173
```

### 方式三：直接打开（功能受限）

直接用浏览器打开 `index.html` 文件（部分功能可能受限）。

## 功能

- 🖱️ **可视化编辑**：拖拽放置城镇，点击连接道路
- 🎨 **势力颜色**：大明(红)、后金(绿)、义军(黄)、蒙古(蓝)
- 📐 **多种类型**：省城、军堡、关隘、据点
- 🔗 **道路连接**：自动计算距离，支持多种地形
- 💾 **导入导出**：JSON 格式，可与游戏引擎共享
- 📱 **响应式**：支持鼠标和触摸操作

## 工具说明

| 工具 | 功能 |
|------|------|
| 🖱️ 选择/移动 | 选择节点、拖拽移动、查看属性 |
| 🏛️ 添加城市 | 点击画布添加省城 |
| ⛺ 添加军堡 | 点击画布添加军堡 |
| 🏔️ 添加关隘 | 点击画布添加关隘 |
| 🔗 连接道路 | 依次点击两个节点创建道路 |
| 🗑️ 删除 | 点击节点删除 |

## 操作

- **左键点击**：选择/放置/连接
- **左键拖拽**：移动节点
- **Alt+拖拽** 或 **中键拖拽**：平移视图
- **滚轮**：缩放视图
- **Delete键**：删除选中节点

## 文件格式

导出/导入的 JSON 格式：

```json
{
  "nodes": [
    {
      "id": 1,
      "name": "宣府",
      "type": "city",
      "x": 520,
      "y": 220,
      "region": "宣大",
      "faction": "大明"
    }
  ],
  "connections": [
    {
      "id": 1,
      "from": 1,
      "to": 2,
      "distance": 3,
      "terrain": "plain",
      "roadType": "highway"
    }
  ]
}
```

## 默认地图

点击"加载默认1626年地图"可加载预设的明末地图数据。

## 项目结构

```
tools/map_editor/
├── index.html          # 主页面
├── simple_server.py    # Python HTTP 服务器
├── package.json        # npm 配置（可选）
├── README.md           # 本文件
└── src/
    ├── main.js         # 入口
    ├── editor.js       # 编辑器核心
    └── renderer.js     # 画布渲染
```
