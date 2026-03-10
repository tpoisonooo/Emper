# 城镇事件系统

> 明约游戏中城镇层面的动态事件与人口变化机制。

---

## 人口变化机制（定时任务）

### 设计原则

明末乱世，人口变化的核心驱动力：**流民流动、战乱死亡、瘟疫饥荒**，而非自然出生。

> 出生率在乱世可以忽略不计。玩家需要关心的是：存粮够不够、治安好不好、人口是流入还是逃荒。

### 人口变化计算逻辑

```python
def update_population(city):
    """
    每回合执行一次，计算城镇人口变化
    返回：人口变化量（可正可负）
    """
    changes = []
    
    # ========== 1. 流民流动（最大变量）==========
    
    # 1.1 人口外逃（恐慌性逃亡）
    if city.morale < -50 or city.grain_storage < 10:
        # 民心崩溃 或 存粮见底 → 大规模逃荒
        flee_percent = 0.15  # 15% 人口逃跑
        changes.append(-int(city.population * flee_percent))
    
    elif city.morale < -30 and city.grain_storage < 30:
        # 民心低 + 缺粮 → 部分外逃
        flee_percent = 0.05  # 5% 人口逃跑
        changes.append(-int(city.population * flee_percent))
    
    # 1.2 流民涌入（吸引力）
    attract_score = 0
    
    if city.grain_storage > 100:
        attract_score += 30  # 粮多
    if city.commerce > 60:
        attract_score += 20  # 商业繁荣
    if city.security > 70:
        attract_score += 20  # 治安好
    if city.morale > 50:
        attract_score += 15  # 民心安定
    if not city.is_under_siege and not city.is_occupied:
        attract_score += 15  # 无战乱
    
    # 根据吸引力计算流入人口
    if attract_score >= 80:
        influx = random.randint(200, 800)
        changes.append(+influx)
    elif attract_score >= 50:
        influx = random.randint(50, 300)
        changes.append(+influx)
    
    # ========== 2. 战乱死亡 ==========
    
    if city.is_under_siege:
        # 围城消耗：战斗死亡 + 饥饿 + 疾病
        siege_death = city.population * 0.03  # 3% 每回合
        changes.append(-int(siege_death))
    
    if city.was_attacked_this_turn:
        # 被攻破/劫掠
        raid_death = city.population * 0.10  # 10% 死亡
        changes.append(-int(raid_death))
    
    # ========== 3. 瘟疫（随机事件触发）==========
    
    if has_active_plague(city):
        # 瘟疫蔓延
        plague_death = city.population * 0.05  # 5% 每回合
        changes.append(-int(plague_death))
    
    # ========== 4. 劳役征发（玩家政策）==========
    
    if city.forced_labor_this_turn:
        # 强征劳役（修城墙、挖壕沟）
        labor_death = city.forced_labor_count * 0.02  # 2% 死亡率
        changes.append(-int(labor_death))
    
    # ========== 5. 自然出生（象征性）==========
    
    # 乱世中忽略不计，或极小规模
    if city.morale > 30 and city.grain_storage > 50:
        birth = int(city.population * 0.001)  # 0.1% 出生率
        changes.append(+birth)
    
    # 返回总变化
    total_change = sum(changes)
    return total_change
```

### 人口变化阈值警示

| 变化幅度 | 等级 | 提示信息 |
|----------|------|----------|
| > +500 | 🟢 大量流入 | "流民听闻此地粮足，纷纷来投" |
| +100 ~ +500 | 🟡 少量流入 | "有流民陆续迁入" |
| -100 ~ +100 | ⚪ 基本持平 | "人口变化不大" |
| -500 ~ -100 | 🟠 人口流失 | "百姓不堪重赋，陆续外逃" |
| < -500 | 🔴 大规模逃亡 | "民不聊生，十室九空，百姓大规模逃荒" |

---

## 缺粮叛乱事件

### 触发条件

```python
def check_rebellion_trigger(city):
    """
    每回合检查是否触发叛乱事件
    """
    rebellion_score = 0
    
    # 核心条件：存粮不足
    grain_per_capita = city.grain_storage / max(city.population, 1)
    
    if grain_per_capita < 0.01:  # 人均不到 0.01 石（约1斤）
        rebellion_score += 50  # 极度缺粮
    elif grain_per_capita < 0.05:  # 人均不到 0.05 石
        rebellion_score += 30  # 严重缺粮
    elif grain_per_capita < 0.1:  # 人均不到 0.1 石
        rebellion_score += 15  # 缺粮
    
    # 叠加因素
    if city.morale < -50:
        rebellion_score += 20  # 民心崩溃
    if city.morale < -30:
        rebellion_score += 10  # 民心低落
    
    if city.security < 30:
        rebellion_score += 15  # 治安极差
    elif city.security < 50:
        rebellion_score += 5   # 治安不佳
    
    if city.garrison_count < city.population * 0.01:
        rebellion_score += 15  # 驻军不足（不到人口1%）
    
    if city.is_under_siege:
        rebellion_score += 10  # 被围困，绝望
    
    # 随机因素（不可预测性）
    rebellion_score += random.randint(-10, 10)
    
    # 触发阈值
    return rebellion_score >= 60
```

### 叛乱等级

| 等级 | 触发分 | 名称 | 影响 |
|------|--------|------|------|
| 1 | 60-75 | 民变 | 局部骚乱，可镇压 |
| 2 | 75-90 | 暴动 | 大规模冲突，消耗驻军 |
| 3 | 90+ | 起义 | 失控，可能失去城镇控制 |

### 叛乱事件处理

```python
class RebellionEvent:
    """缺粮叛乱事件"""
    
    def __init__(self, city, level):
        self.city = city
        self.level = level
        self.title = self._get_title()
        self.description = self._get_description()
    
    def _get_title(self):
        titles = {
            1: "饥民骚乱",
            2: "百姓暴动", 
            3: "民变起义"
        }
        return titles.get(self.level, "民变")
    
    def _get_description(self):
        templates = {
            1: "{city}城内粮尽，百姓聚众抢粮，衙役难以弹压。",
            2: "{city}饥民揭竿而起，冲击官仓，与守军发生冲突，死伤数十人。",
            3: "{city}百姓不堪饥饿，聚众万人，杀官吏、占城墙，声称'要活命，先杀官'！"
        }
        return templates.get(self.level, "").format(city=self.city.name)
    
    def execute(self):
        """执行叛乱后果"""
        if self.level == 1:
            # 一级：可镇压
            self.city.security -= 20
            self.city.morale -= 10
            self.city.garrison_count -= 50  # 镇压消耗
            return {
                "result": "suppressed",
                "message": "叛乱被镇压，但人心惶惶。"
            }
        
        elif self.level == 2:
            # 二级：严重损失
            self.city.security -= 40
            self.city.morale -= 30
            self.city.garrison_count -= 200
            self.city.grain_storage *= 0.5  # 粮仓被抢一半
            self.city.commerce -= 20
            return {
                "result": "costly_suppressed",
                "message": "暴动平息，但元气大伤，官仓被劫，商铺被焚。"
            }
        
        elif self.level == 3:
            # 三级：失控
            self.city.security = 0
            self.city.morale = -80
            self.city.is_occupied = True
            self.city.occupier_id = "REBELS"  # 被义军占领
            self.city.garrison_count = 0
            return {
                "result": "lost_control",
                "message": "城镇失控！义军占领城池，官员或死或逃。"
            }
```

### 玩家应对选项

当叛乱事件触发时，玩家可选择：

| 选项 | 条件 | 效果 |
|------|------|------|
| **开仓放粮** | 存粮 > 20 | 消耗存粮，平息民愤，民心+20 |
| **强力镇压** | 驻军 > 500 | 消耗兵力，可能升级冲突 |
| **招安安抚** | 统御 > 70 | 需有魅力的将领，成功率取决于愿力 |
| **放任不管** | - | 叛乱升级，或自行平息（小概率） |
| **带头抢粮** | 玩家是边军 | 与民同抢，短期得粮，长期恶名 |

---

## 其他城镇事件

### 瘟疫事件

```python
def plague_event(city):
    """瘟疫爆发"""
    if city.physique_avg < 50 and city.f facilities < 40:
        # 体魄低 + 没医馆 → 易爆发瘟疫
        trigger_chance = 0.05  # 5% 每回合
        
    # 效果：人口死亡、商贾停滞、邻城恐慌
```

### 商路断绝

```python
def trade_route_cut(city):
    """商路被截断（战乱/盗匪）"""
    if city.traffic > 70 and (neighbor_at_war or city.security < 30):
        # 交通要道 + 不安全 → 商人不敢来
        city.commerce -= 30
        # 物资供应下降，物价上涨
```

### 丰收/灾荒

```python
def harvest_event(city):
    """季节性收成事件"""
    if season == "秋":
        yield = city.farmland * random(0.8, 1.5)  # 看天吃饭
        city.grain_storage += yield
        
        if yield > city.farmland * 1.2:
            trigger_event("丰收", city)  # 民心+，粮价-
        elif yield < city.farmland * 0.5:
            trigger_event("歉收", city)  # 民心-，粮价+
```

---

## 数据库设计

### 事件表

```sql
CREATE TABLE city_events (
    id INTEGER PRIMARY KEY,
    city_id INTEGER NOT NULL,
    event_type TEXT NOT NULL,        -- 事件类型：叛乱/瘟疫/丰收/商路断绝...
    level INTEGER DEFAULT 1,         -- 事件等级
    
    title TEXT,                      -- 事件标题
    description TEXT,                -- 事件描述
    
    status TEXT DEFAULT 'active',    -- 状态：active/resolved/expired
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    
    -- 事件影响记录
    population_change INTEGER DEFAULT 0,
    grain_change REAL DEFAULT 0,
    morale_change INTEGER DEFAULT 0,
    security_change INTEGER DEFAULT 0,
    
    FOREIGN KEY (city_id) REFERENCES cities(id)
);

-- 事件处理记录（玩家选择）
CREATE TABLE event_resolutions (
    id INTEGER PRIMARY KEY,
    event_id INTEGER,
    resolution_type TEXT,            -- 处理方式：开仓/镇压/招安...
    chosen_by INTEGER,               -- 玩家/AI ID
    success BOOLEAN,                 -- 是否成功
    outcome TEXT,                    -- 结果描述
    resolved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (event_id) REFERENCES city_events(id)
);
```

---

## 设计原则

1. **存粮是核心**：没粮 → 民心跌 → 治安差 → 叛乱 → 失去城镇
2. **连锁反应**：一个事件可能触发一连串后果
3. **玩家有选择**：不是被动接受，可以主动应对
4. **乱世感**：负面事件多于正面，生存不易
5. **信息重要**：提前知道哪个城要出事，可以提前调粮或派兵
