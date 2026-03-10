# 地图系统定义

> 明约游戏中的双层地图——大地图（战略）+ 小地图（操作），为手机优化。

---

## 设计原则

- **两层分工明确**：大地图只看全局，小地图只做操作
- **手机优先**：大按钮、大字体、少层级
- **点击即切换**：大地图点击城镇 → 进入小地图
- **固定路线**：城镇和道路预定义，不随机

---

## 两层分工

```
┌─────────────────────────────────────────┐
│           大地图（战略层）                 │
│                                          │
│   ◎ 宣府 ──── ◎ 大同                     │
│     │           │                        │
│   ◎ 北京 ──── ◎ 保定                     │
│     │                                    │
│   ◎ 山海关 ── ◎ 宁远 ── ◎ 广宁           │
│                                          │
│  功能：看全局、选目标、规划路线            │
│  交互：点击城镇 → 进入小地图              │
│  显示：城镇、道路、军队位置、势力颜色      │
└─────────────────────────────────────────┘
                    ↓ 点击城镇
┌─────────────────────────────────────────┐
│           小地图（操作层）                 │
│                                          │
│        ┌─────────┐                       │
│        │  主城   │  ← 大按钮操作         │
│        └────┬────┘                       │
│      ┌──────┼──────┐                    │
│   [村落] [军营] [市集]  ← 大图标         │
│      └──────┼──────┘                    │
│        [流民营]  ← 动态出现              │
│                                          │
│  功能：内政操作、军事操作、事件处理        │
│  交互：大按钮、滑动、点击                 │
│  显示：建筑、资源点、动态事件             │
└─────────────────────────────────────────┘
```

---

## 大地图（战略层）

### 功能

| 功能 | 说明 |
|------|------|
| **看全局** | 所有城镇、道路、军队位置 |
| **选目标** | 点击城镇选中 |
| **规划路线** | 显示行军路径和天数 |
| **看势力** | 不同颜色区分势力控制 |

### 显示元素

| 元素 | 说明 | 大小 |
|------|------|------|
| 城镇 | 圆点/图标 | 手机：最小 24x24px |
| 道路 | 连线 | 2-3px宽 |
| 军队 | 小旗帜 | 16x16px |
| 势力颜色 | 城镇边框/底色 | 明显区分 |

### 交互

| 操作 | 效果 |
|------|------|
| **点击城镇** | 进入该城镇小地图 |
| **点击军队** | 选中军队，显示可移动范围 |
| **拖拽军队到城镇** | 下达移动命令 |
| **双指缩放** | 缩放地图 |
| **单指拖拽** | 平移视角 |

### 不显示的内容

- 不显示资源数字（在小地图看）
- 不显示详细事件（在小地图处理）
- 不显示建筑（在小地图操作）

---

## 小地图（操作层）

### 功能

| 功能 | 说明 |
|------|------|
| **内政操作** | 税收、建筑、科技 |
| **军事操作** | 征兵、训练、出征 |
| **事件处理** | 流民、强盗、瘟疫 |
| **查看详情** | 资源、人口、士气 |

### 布局（手机竖屏）

```
┌─────────────────────────────┐
│  [←返回]  宣府城    [?帮助]  │  顶部导航
├─────────────────────────────┤
│                             │
│      ┌─────────┐            │
│      │  主城   │            │  中心区域
│      │  (大图) │            │  点击打开建筑
│      └────┬────┘            │
│    ┌──────┼──────┐          │
│ [村落]  [军营]  [市集]      │  周边元素
│    └──────┼──────┘          │  大图标按钮
│      [流民营]               │  动态出现
│                             │
├─────────────────────────────┤
│  [内政] [军事] [事件] [情报] │  底部标签栏
├─────────────────────────────┤
│                             │
│  当前标签内容区域：           │
│  - 内政：税收、建筑、科技     │
│  - 军事：征兵、训练、出征     │
│  - 事件：流民、强盗等         │
│  - 情报：周边敌情             │
│                             │
├─────────────────────────────┤
│  [快速操作按钮]               │
│  [征税] [征兵] [出征] [返回]  │
└─────────────────────────────┘
```

### 元素大小（手机适配）

| 元素 | 大小 | 说明 |
|------|------|------|
| 主城图标 | 80x80px | 中心大按钮 |
| 周边元素 | 48x48px | 村落、军营等 |
| 底部标签 | 44px高 | 易点击 |
| 操作按钮 | 最小 44x44px | 符合人机工程 |
| 文字 | 最小 14px | 清晰可读 |

### 动态元素

| 元素 | 出现条件 | 操作 |
|------|----------|------|
| **流民营** | 安定度<30 | 招募/镇压/赈济 |
| **强盗寨** | 治安<50 | 清剿/招安/无视 |
| **市集** | 商贾>60 | 交易/平抑物价 |
| **军营** | 驻军>1000 | 训练/调遣 |
| **乱葬岗** | 瘟疫/大战后 | 处理尸体 |

---

## 1626年开局地图数据

### 大地图节点

```sql
CREATE TABLE map_nodes (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,           -- city/fort/pass/outpost
    x REAL NOT NULL,     -- 坐标 0-1000
    y REAL NOT NULL,     -- 坐标 0-800
    region TEXT,         -- 所属地区
    faction TEXT,        -- 控制势力
    
    -- 小地图关联
    has_local_map BOOLEAN DEFAULT 1,  -- 是否可进入小地图
    
    -- 显示属性
    display_size INTEGER DEFAULT 24,  -- 显示大小（像素）
    display_color TEXT                -- 显示颜色
);

-- 核心城镇（简化版，约20个）
INSERT INTO map_nodes (id, name, type, x, y, region, faction) VALUES
-- 辽东前线
(1, '沈阳', 'city', 820, 150, '辽东', '后金'),
(2, '辽阳', 'city', 800, 180, '辽东', '后金'),
(3, '广宁', 'fort', 750, 200, '辽东', '大明'),
(4, '宁远', 'fort', 720, 240, '辽东', '大明'),
(5, '山海关', 'pass', 680, 280, '蓟镇', '大明'),

-- 宣大重镇
(6, '宣府', 'city', 520, 220, '宣大', '大明'),
(7, '大同', 'city', 480, 260, '宣大', '大明'),
(8, '张家口', 'pass', 500, 240, '宣大', '大明'),

-- 中原核心
(9, '北京', 'city', 620, 300, '北直隶', '大明'),
(10, '天津', 'city', 660, 320, '北直隶', '大明'),
(11, '保定', 'city', 600, 340, '北直隶', '大明'),

-- 山西
(12, '太原', 'city', 450, 340, '山西', '大明'),
(13, '雁门关', 'pass', 460, 300, '山西', '大明'),

-- 陕西
(14, '西安', 'city', 320, 420, '陕西', '大明'),
(15, '榆林', 'fort', 400, 300, '陕西', '大明'),

-- 河南
(16, '开封', 'city', 540, 440, '河南', '大明'),
(17, '洛阳', 'city', 480, 420, '河南', '大明'),

-- 山东
(18, '济南', 'city', 640, 400, '山东', '大明'),

-- 关键关隘
(19, '居庸关', 'pass', 580, 260, '蓟镇', '大明'),
(20, '真定', 'city', 560, 380, '北直隶', '大明');
```

### 道路连接

```sql
CREATE TABLE map_connections (
    id INTEGER PRIMARY KEY,
    from_node INTEGER NOT NULL,
    to_node INTEGER NOT NULL,
    distance INTEGER,        -- 行军天数
    terrain TEXT,            -- 地形
    status TEXT DEFAULT 'open',
    
    FOREIGN KEY (from_node) REFERENCES map_nodes(id),
    FOREIGN KEY (to_node) REFERENCES map_nodes(id)
);

-- 核心道路（简化）
INSERT INTO map_connections (from_node, to_node, distance, terrain) VALUES
-- 辽西走廊
(5, 4, 2, 'plain'),
(4, 3, 2, 'plain'),
(3, 2, 3, 'plain'),
(2, 1, 2, 'plain'),

-- 北京-山海关
(9, 5, 5, 'plain'),

-- 北京-宣大
(9, 19, 3, 'mountain'),
(19, 6, 2, 'mountain'),
(6, 8, 1, 'plain'),
(6, 7, 3, 'plain'),
(7, 13, 2, 'mountain'),
(13, 12, 3, 'mountain'),

-- 北京周边
(9, 11, 2, 'plain'),
(9, 10, 1, 'plain'),
(11, 20, 2, 'plain'),
(20, 16, 2, 'plain'),
(16, 17, 2, 'plain'),
(17, 14, 3, 'mountain'),
(14, 15, 3, 'plain'),
(15, 7, 4, 'mountain'),

-- 山东
(10, 18, 3, 'waterway'),
(18, 16, 3, 'plain');
```

---

## 小地图数据

### 元素类型

```sql
CREATE TABLE local_map_templates (
    id INTEGER PRIMARY KEY,
    city_type TEXT,        -- 城市类型：city/fort/pass
    element_type TEXT,     -- 元素类型
    name_template TEXT,    -- 名称模板
    x REAL,                -- 相对坐标 0-100
    y REAL,
    is_dynamic BOOLEAN DEFAULT 0,
    spawn_condition TEXT   -- JSON条件
);

-- 默认布局模板
INSERT INTO local_map_templates (city_type, element_type, name_template, x, y) VALUES
-- 所有城市都有
('city', 'main', '主城', 50, 50),
('city', 'village', '东村', 75, 50),
('city', 'village', '西村', 25, 50),
('city', 'village', '南村', 50, 25),
('city', 'wood', '北山', 50, 80),
('city', 'farm', '农田', 75, 75),

-- 军堡简化
('fort', 'main', '军堡', 50, 50),
('fort', 'village', '军屯', 50, 30),
('fort', 'wood', '山', 50, 80),

-- 关隘简化
('pass', 'main', '关城', 50, 50),
('pass', 'village', '驿站', 50, 30);
```

### 动态元素

```sql
CREATE TABLE local_dynamic_elements (
    id INTEGER PRIMARY KEY,
    element_type TEXT,     -- refugee/bandit/market/camp/grave
    name TEXT,
    icon TEXT,             -- 图标
    
    -- 出现条件
    condition_type TEXT,   -- morale/security/commerce/garrison
    condition_op TEXT,     -- < > ==
    condition_value INTEGER,
    
    -- 操作选项
    actions TEXT           -- JSON: ["招募", "镇压", "赈济"]
);

INSERT INTO local_dynamic_elements (element_type, name, icon, condition_type, condition_op, condition_value, actions) VALUES
('refugee', '流民营', '👥', 'morale', '<', 30, '["招募", "镇压", "赈济"]'),
('bandit', '强盗寨', '⚔️', 'security', '<', 50, '["清剿", "招安", "无视"]'),
('market', '市集', '🏪', 'commerce', '>', 60, '["交易", "平抑物价"]'),
('camp', '军营', '⛺', 'garrison', '>', 1000, '["训练", "调遣"]'),
('grave', '乱葬岗', '⚰️', 'plague', '==', 1, '["火化", "掩埋"]');
```

---

## 切换逻辑

```python
class MapManager:
    """地图管理器"""
    
    def __init__(self):
        self.current_layer = 'global'  # 'global' 或 'local'
        self.selected_city = None
        self.global_map = GlobalMap()
        self.local_map = None
    
    def on_city_click(self, city_id):
        """点击城镇 - 进入小地图"""
        self.selected_city = city_id
        self.local_map = LocalMap(city_id)
        self.current_layer = 'local'
        
        # 加载该城市的小地图数据
        self.local_map.load_from_template()
        self.local_map.update_dynamic_elements()
        
        return self.local_map
    
    def on_back_click(self):
        """返回按钮 - 回到大地图"""
        self.current_layer = 'global'
        self.local_map = None
        return self.global_map
    
    def get_current_view(self):
        """获取当前视图"""
        if self.current_layer == 'local':
            return {
                'type': 'local',
                'city_id': self.selected_city,
                'data': self.local_map
            }
        else:
            return {
                'type': 'global',
                'data': self.global_map
            }
```

---

## 手机适配要点

### 触摸优化

| 元素 | 最小尺寸 | 说明 |
|------|----------|------|
| 可点击区域 | 44x44px | 符合苹果人机工程指南 |
| 城镇图标 | 24x24px（大地图）| 最小可见 |
| 主城图标 | 80x80px（小地图）| 易点击 |
| 按钮间距 | 8px | 防止误触 |

### 性能优化

- 大地图只渲染可见区域
- 小地图元素数量限制（最多10个）
- 动态元素按需加载
- 图片资源预加载

### 交互简化

- 大地图：点击 → 进入小地图（无长按、无右键）
- 小地图：大按钮、滑动切换标签
- 所有操作最多3步完成

---

## 设计原则

1. **两层清晰分工**：大地图看全局，小地图做操作
2. **手机优先**：大按钮、大字体、少层级
3. **一键切换**：点击即进入，返回即退出
4. **固定内容**：城镇和道路不随机，降低复杂度
5. **动态事件**：流民、强盗等在小地图动态出现
