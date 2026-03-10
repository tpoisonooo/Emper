# 建筑系统定义

> 明约游戏中的科技建筑与研发机制。

---

## 设计思路

### 核心原则

1. **主所-分所制**：每个科技领域只有一个研发中心（主所），其余为生产基地（分所）
2. **研发集中，生产分散**：主所负责突破技术，分所负责量产装备
3. **保护核心**：主所是战略要地，被攻破则科技停滞
4. **维护成本**：建筑需要持续投入银两，量力而行

### 为什么用主所制？

**真实角度**：
- 明末资源有限，不可能每个城都搞研发
- 军器监、兵仗局都是集中制
- 技术扩散靠人员流动，不是自动同步

**游戏角度**：
- 简化管理，玩家只需关注"主所在哪"
- 战略纵深：保护主所成为重要决策
- 风险权衡：主所放前线（升级快但危险）vs 放后方（安全但滞后）

---

## 建筑类型

| 建筑 | 领域 | 主所功能 | 分所功能 | 典型产出 |
|------|------|----------|----------|----------|
| **军械所** | 火器、冶金 | 研发新武器 | 生产装备 | 燧发枪、大炮、刀剑 |
| **农事院** | 农业 | 试验新技术 | 推广种植 | 番薯种子、良种、肥料 |
| **医馆** | 防疫 | 研发防疫法 | 治疗伤病 | 牛痘接种、药物、军医 |
| **工务局** | 工程 | 设计新建筑 | 施工建设 | 棱堡图纸、水泥、工程队 |
| **讲武堂** | 组织 | 研究新战法 | 训练士兵 | 新战术、训练手册、军官 |

> 注：航海相关（船厂）暂不纳入，游戏局限在明朝大陆地图。

---

## 主所与分所

### 核心区别

| 特性 | 主所 | 分所 |
|------|------|------|
| **数量限制** | 每领域只能有 1 个 | 不限数量 |
| **研发能力** | ✅ 可研发新科技 | ❌ 只能生产已有技术 |
| **等级上限** | Lv5 | Lv3 |
| **维护费用** | 高（基础 × 1.5^等级） | 中（基础 × 1.3^等级） |
| **建设成本** | 极高 | 中 |
| **战略价值** | 极高，需重点保护 | 可牺牲，可重建 |

### 技术流转机制

```
主所研发完成 ──→ 技术同步到所有分所 ──→ 分所开始生产

同步延迟：
- 同地区：0 回合（即时）
- 相邻地区：1 回合
- 远距离：2-3 回合（取决于交通）
```

### 主所沦陷的后果

```python
def on_main_building_lost(building):
    """主所被攻破或放弃"""
    
    # 1. 该领域研发立即停止
    building.current_project.status = 'suspended'
    
    # 2. 分所只能生产已有技术
    for branch in building.branches:
        branch.max_production_tech = building.completed_techs[-1]
        # 无法生产更高级的装备
    
    # 3. 技术进度保留（夺回来可继续）
    # 但敌人可能获得部分技术
    if enemy_has_skilled_craftsmen:
        leak_tech_to_enemy(building.completed_techs, amount=0.3)
    
    # 4. 需要新建主所才能恢复研发
    # 新主所从 Lv1 开始，需重新积累
```

---

## 建筑等级

### 等级与能力

| 等级 | 名称 | 主所能力 | 分所能力 |
|------|------|----------|----------|
| Lv1 | 初创 | 研发基础技术 | 生产基础产品 |
| Lv2 | 发展 | 研发中级技术 | 生产效率+20% |
| Lv3 | 成熟 | 研发高级技术 | 生产效率+50%，可升级产品 |
| Lv4 | 领先 | 研发尖端技术 | -（分所最高Lv3） |
| Lv5 | 卓越 | 研发超前技术（风险高） | - |

### 科技解锁示例（军械所）

| 科技 | 需要主所等级 | 说明 |
|------|--------------|------|
| 火绳枪改进 | Lv1 | 现有技术优化 |
| 燧发枪 | Lv2 | 革命性突破 |
| 定装弹 | Lv3 | 射速大幅提升 |
| 标准化生产 | Lv4 | 量产成本暴跌 |
| 后膛枪（超前） | Lv5 | 历史提前50年，高风险 |

---

## 建设与维护

### 建设成本

```python
BUILDING_COSTS = {
    "军械所": {
        "主所": {"silver": 10000, "iron": 500, "labor": 1000},
        "分所": {"silver": 3000, "iron": 100, "labor": 300},
    },
    "农事院": {
        "主所": {"silver": 5000, "grain": 1000, "labor": 500},
        "分所": {"silver": 1500, "grain": 200, "labor": 150},
    },
    "医馆": {
        "主所": {"silver": 4000, "herbs": 500, "labor": 400},
        "分所": {"silver": 1200, "herbs": 100, "labor": 120},
    },
    "工务局": {
        "主所": {"silver": 6000, "wood": 1000, "labor": 800},
        "分所": {"silver": 2000, "wood": 200, "labor": 200},
    },
    "讲武堂": {
        "主所": {"silver": 8000, "land": 1, "labor": 600},
        "分所": {"silver": 2500, "land": 1, "labor": 200},
    },
}
```

### 维护费用（每回合）

```python
def get_maintenance_cost(building):
    """计算建筑每回合维护费用"""
    
    base = {
        "军械所": 100,
        "农事院": 50,
        "医馆": 40,
        "工务局": 60,
        "讲武堂": 80,
    }
    
    if building.is_main:
        # 主所：指数增长
        multiplier = 1.5 ** (building.level - 1)
    else:
        # 分所：线性增长
        multiplier = 1 + 0.3 * (building.level - 1)
    
    # 地区修正
    if building.city.region_type == "九边":
        multiplier *= 0.9  # 边防有补贴
    
    return int(base[building.type] * multiplier)
```

### 维护不足的后果

| 状态 | 维护率 | 效果 |
|------|--------|------|
| 正常 | 100% | 正常运作 |
| 紧张 | 50-99% | 效率下降，研发/生产速度-50% |
| 短缺 | 1-49% | 效率暴跌，有事故风险 |
| 废弃 | 0% | 等级下降，L1以下则建筑报废 |

---

## 升级机制

### 升级条件

```python
def can_upgrade(building):
    """检查是否可以升级"""
    
    # 1. 当前等级已满？
    if building.is_main and building.level >= 5:
        return False, "主所已满级"
    if not building.is_main and building.level >= 3:
        return False, "分所已满级"
    
    # 2. 是否有足够资源？
    cost = get_upgrade_cost(building)
    if not has_resources(building.city, cost):
        return False, "资源不足"
    
    # 3. 是否有足够专家？
    required_experts = building.level + 1
    if count_experts(building) < required_experts:
        return False, "专家不足"
    
    # 4. 分所升级需要主所等级支持
    if not building.is_main:
        main = get_main_building(building.type)
        if main.level < building.level + 1:
            return False, "主所等级不足，无法同步高级技术"
    
    return True, "可以升级"
```

### 升级成本

约为建设成本的 50-80%，随等级递增。

---

## 迁移与重建

### 主所迁移

```python
def migrate_main_building(old_main, new_city):
    """
    将主所迁移到新城市
    需要大量资源和时间
    """
    
    # 1. 旧主所降级为分所（保留等级）
    old_main.is_main = False
    
    # 2. 新主所建设（从 Lv1 开始，可加速）
    new_main = create_building(
        city=new_city,
        type=old_main.type,
        is_main=True,
        level=1
    )
    
    # 3. 人员设备迁移（损失 30-50%）
    transfer_experts(old_main, new_main, retention=0.6)
    
    # 4. 研发暂停 3-6 回合
    suspend_research(old_main.current_project, turns=random(3, 6))
    
    return new_main
```

### 战略考量

| 情境 | 决策 |
|------|------|
| 主所在前线，敌军逼近 | 提前迁移（有损失）vs 坚守（风险大但无损失） |
| 后方更安全但偏远 | 研发速度-20%（通讯延迟） |
| 多城争夺主所资格 | 看城市等级、交通、安全性 |

---

## 数据库设计

### 建筑表

```sql
CREATE TABLE buildings (
    id INTEGER PRIMARY KEY,
    name TEXT,                       -- 建筑名称（可自定义）
    type TEXT NOT NULL,              -- 类型：军械所/农事院/医馆/工务局/讲武堂
    
    city_id INTEGER NOT NULL,        -- 所在城市
    is_main BOOLEAN DEFAULT 0,       -- 是否主所
    level INTEGER DEFAULT 1,         -- 等级
    
    -- 状态
    status TEXT DEFAULT 'active',    -- active/under_maintainance/damaged/abandoned
    maintenance_rate REAL DEFAULT 1.0,  -- 维护率 0.0~1.0
    
    -- 研发（仅主所）
    current_project_id INTEGER,      -- 当前研发项目
    research_progress REAL DEFAULT 0,   -- 研发进度
    
    -- 生产
    production_queue TEXT,           -- JSON：生产队列
    
    created_at INTEGER,              -- 建设回合
    upgraded_at INTEGER,             -- 最后升级回合
    
    FOREIGN KEY (city_id) REFERENCES cities(id),
    FOREIGN KEY (current_project_id) REFERENCES tech_projects(id),
    
    -- 约束：每类型只能有一个主所
    UNIQUE(type, is_main) WHERE is_main = 1
);
```

### 建筑产出记录

```sql
CREATE TABLE building_production (
    id INTEGER PRIMARY KEY,
    building_id INTEGER,
    product_type TEXT,               -- 产出类型
    product_name TEXT,               -- 具体产品
    quantity INTEGER,                -- 数量
    quality INTEGER,                 -- 品质
    produced_at INTEGER,             -- 生产回合
    
    FOREIGN KEY (building_id) REFERENCES buildings(id)
);
```

---

## 设计原则

1. **少即是多**：只有5种建筑，不做复杂网络
2. **主所是核心**：保护主所 = 保护科技命脉
3. **资源约束**：维护费迫使玩家做选择，不能全都要
4. **战略纵深**：前线主所升级快但危险，后方安全但滞后
5. **真实感**：技术扩散有延迟，主所沦陷有后果

---

## 玩家决策示例

> 你是宣大总督，军械所主所设在宣府（前线）：
> 
> - 好处：靠近实战，工匠知道需要什么，升级快
> - 风险：后金打来，主所危险
> 
> 现在后金集结兵力，可能进攻宣府。你：
> 
> A. **坚守宣府** - 主所不迁，赌能守住，研发不中断  
> B. **提前南迁** - 迁到太原，损失30%进度，但安全  
> C. **分所转正** - 让大同分所升级为主所，宣府降为分所（最快，但大同分所只有Lv2）
> 
> 没有完美答案，这就是明末。
