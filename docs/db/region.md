# 地区系统定义

> 明约游戏中的地理区域模型，用于划分不同地理、气候、特产、文化特征的区域。

---

## 设计思路

明末中国地域差异极大，不同地区有独特的：
- **资源特产**（马场、盐井、铁矿、棉田...）
- **气候农业**（北方麦、南方稻、西北干旱）
- **人群文化**（边军、士绅、流民、鞑官）
- **战略地位**（九边重镇、漕运枢纽、腹地农耕区）

地区作为独立实体，下辖多个城市，统一影响其属性。

---

## Region 表

### 核心属性

| 字段 | 含义 | 说明 |
|------|------|------|
| id | 地区ID | 主键 |
| name | 地区名称 | 如"辽东"、"宣大"、"江南" |
| type | 地区类型 | 见下方类型定义 |
| climate | 气候类型 | 影响农业产出、灾害概率 |
| description | 地区描述 | 背景介绍 |

### 地区类型

| 类型 | 特点 | 典型代表 | 游戏影响 |
|------|------|----------|----------|
| **九边** | 边防重镇，军户多，战事频繁 | 辽东、宣府、大同、榆林 | 驻军多、粮少、马匹多、战乱风险高 |
| **腹地** | 农耕为主，人口稠密，士绅势力大 | 河南、山东、北直隶 | 粮多、税源足、征兵易、文官系统强 |
| **江南** | 富庶，商业发达，钱粮并重 | 南直隶、浙江、湖广 | 商贾高、钱多、水网便利、东林势力 |
| **西南** | 山地多，土司杂处，交通不便 | 四川、贵州、云南 | 易守难攻、物产特殊、叛乱风险 |
| **西北** | 干旱贫瘠，易起民变 | 陕西、甘肃 | 粮少、民风悍、流民多、赤地千里 |
| **塞外** | 草原沙漠，游牧势力 | 蒙古、辽东以北 | 马匹极多、骑兵强、入侵来源 |

### 气候类型

| 气候 | 农业特点 | 灾害风险 | 代表地区 |
|------|----------|----------|----------|
| **温带季风** | 雨热同期，两年三熟 | 旱涝交替 | 华北平原 |
| **亚热带** | 水稻为主，一年两熟 | 水灾、台风 | 江南 |
| **温带草原** | 游牧为主，少量农耕 | 雪灾、干旱 | 蒙古、辽东 |
| **高原山地** | 青稞、畜牧 | 霜冻、地震 | 川西、云贵 |
| **干旱半干旱** | 灌溉农业，产量低 | 大旱、蝗灾 | 西北 |

### 特产资源

地区可拥有多种特产（JSON 数组存储）：

| 特产 | 类型 | 产地 | 用途 |
|------|------|------|------|
| 战马 | 军事 | 辽东、宣大、塞外 | 骑兵 |
| 池盐 | 民生 | 山西解池 | 食用、腌制 |
| 海盐 | 民生 | 沿海 | 食用、贸易 |
| 铁矿 | 工业 | 各处铁矿 | 兵器、农具 |
| 棉花 | 农业 | 江南、华北 | 衣物 |
| 茶叶 | 贸易 | 西南、江南 | 贸易、饮用 |
| 木材 | 建筑 | 山区 | 造船、建筑 |
| 火药原料 | 军事 | 硝石产地 | 火器 |

---

## City_Region_Link 表

### 设计说明

城市与地区多对多关系：
- 一个城市历史上可能属于不同地区（如辽东某些城堡时属大明时属后金）
- 一个地区包含多个城市
- 支持地区边界变迁（历史事件导致）

### 字段定义

| 字段 | 含义 | 说明 |
|------|------|------|
| id | 关联ID | 主键 |
| city_id | 城市ID | 外键 → cities.id |
| region_id | 地区ID | 外键 → regions.id |
| start_date | 开始时间 | 该城市从此日起属于该地区 |
| end_date | 结束时间 | 该城市从此日起不属于该地区（NULL表示至今） |
| is_primary | 是否主要归属 | 一个城市可能同时属于多个地区，但只有一个主要归属 |
| reason | 变更原因 | 如"建制调整"、"战争割让"、"改土归流" |

---

## 数据库字段

### regions 表

```sql
CREATE TABLE regions (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,              -- 地区名称
    type TEXT NOT NULL,              -- 地区类型：九边/腹地/江南/西南/西北/塞外
    
    climate TEXT,                    -- 气候类型
    description TEXT,                -- 地区描述
    
    -- 特产资源（JSON数组）
    resources TEXT,                  -- ["战马", "铁矿", "池盐"]
    
    -- 地区特性修正（影响下辖城市）
    grain_bonus INTEGER DEFAULT 0,   -- 粮食产量修正（百分比）
    commerce_bonus INTEGER DEFAULT 0,-- 商业修正
    morale_bonus INTEGER DEFAULT 0,  -- 民心修正
    recruit_bonus INTEGER DEFAULT 0, -- 征兵效率修正
    
    -- 特殊标签
    tags TEXT,                       -- JSON数组：["边境", "战乱", "富庶"]
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### city_region_link 表

```sql
CREATE TABLE city_region_link (
    id INTEGER PRIMARY KEY,
    city_id INTEGER NOT NULL,
    region_id INTEGER NOT NULL,
    
    start_turn INTEGER DEFAULT 0,    -- 从第几回合开始
    end_turn INTEGER,                -- 到第几回合结束（NULL表示至今）
    
    weight REAL DEFAULT 1.0,         -- 权重 0.0~1.0，影响强度
    reason TEXT,                     -- 变更原因
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (city_id) REFERENCES cities(id),
    FOREIGN KEY (region_id) REFERENCES regions(id),
    UNIQUE(city_id, region_id, start_turn)  -- 同一城市同一时期不能重复归属
);
```

---

## 地区示例数据

### 辽东

```json
{
  "name": "辽东",
  "type": "九边",
  "climate": "温带草原",
  "description": "九边之首，对抗建奴前线。军户众多，战事频繁，马匹优良但粮少。",
  "resources": ["战马", "木材", "人参"],
  "grain_bonus": -20,
  "commerce_bonus": -10,
  "morale_bonus": -10,
  "recruit_bonus": +20,
  "tags": ["边境", "战乱", "军户"]
}
```

### 宣大

```json
{
  "name": "宣大",
  "type": "九边",
  "climate": "温带草原",
  "description": "宣府、大同二镇，京师屏障。与蒙古互市，马匹交易频繁。",
  "resources": ["战马", "铁矿"],
  "grain_bonus": -15,
  "commerce_bonus": +10,
  "morale_bonus": 0,
  "recruit_bonus": +15,
  "tags": ["边境", "互市", "军户"]
}
```

### 江南

```json
{
  "name": "江南",
  "type": "江南",
  "climate": "亚热带",
  "description": "鱼米之乡，天下财赋所出。士绅势力强大，东林党人聚集地。",
  "resources": ["棉花", "茶叶", "丝绸", "海盐"],
  "grain_bonus": +30,
  "commerce_bonus": +30,
  "morale_bonus": +10,
  "recruit_bonus": -10,
  "tags": ["富庶", "士绅", "水网"]
}
```

### 陕西

```json
{
  "name": "陕西",
  "type": "西北",
  "climate": "干旱半干旱",
  "description": "赤地千里，灾荒连年。流民四起，李自成、张献忠皆起于此。",
  "resources": ["池盐"],
  "grain_bonus": -30,
  "commerce_bonus": -20,
  "morale_bonus": -20,
  "recruit_bonus": 0,
  "tags": ["贫瘠", "流民", "叛乱"]
}
```

---

## 地区影响机制（Lambda 函数）

### 设计理念

每个地区类型定义一个 Lambda/效果函数，根据权重应用到城市。

```python
# 地区效果函数注册表
REGION_EFFECTS = {
    "九边": lambda city, w: jiubian_effect(city, w),
    "腹地": lambda city, w: fudi_effect(city, w),
    "江南": lambda city, w: jiangnan_effect(city, w),
    "西北": lambda city, w: xibei_effect(city, w),
    "塞外": lambda city, w: saiwei_effect(city, w),
    # 特殊地区
    "长城沿线": lambda city, w: changcheng_effect(city, w),
    "晋商": lambda city, w: jinshang_effect(city, w),
    "漕运": lambda city, w: caoyun_effect(city, w),
}

def apply_region_effects(city):
    """
    应用所有关联地区的效果（按权重叠加）
    """
    # 获取城市当前关联的所有地区及权重
    region_links = get_active_region_links(city)
    
    for link in region_links:
        region = get_region(link.region_id)
        weight = link.weight
        
        # 调用对应地区的 Lambda 函数
        if region.type in REGION_EFFECTS:
            REGION_EFFECTS[region.type](city, weight)
```

### 地区效果函数示例

```python
def jiubian_effect(city, weight):
    """九边地区效果：边防重镇"""
    # 征兵效率提升
    city.recruit_efficiency += 0.20 * weight
    # 粮食产量下降（军多民少）
    city.grain_yield *= (1 - 0.15 * weight)
    # 骑兵兵种解锁
    if weight > 0.5:
        city.available_units.add("骑兵")
    # 战乱风险增加
    city.war_chance += 0.10 * weight

def jiangnan_effect(city, weight):
    """江南地区效果：富庶水乡"""
    # 粮食产量提升
    city.grain_yield *= (1 + 0.30 * weight)
    # 商业繁荣
    city.commerce_bonus += 30 * weight
    city.commerce_max = min(100, 80 + 20 * weight)
    # 水网便利，物流快
    city.transport_efficiency += 0.25 * weight
    # 士绅势力大，征税难度增加
    city.tax_efficiency -= 0.15 * weight

def xibei_effect(city, weight):
    """西北地区效果：贫瘠干旱"""
    # 粮食产量大幅下降
    city.grain_yield *= (1 - 0.30 * weight)
    # 民心基础低
    city.base_morale -= 20 * weight
    # 叛乱风险高
    city.rebellion_chance += 0.15 * weight
    # 民风彪悍，步兵素质高
    city.infantry_quality += 0.10 * weight

def changcheng_effect(city, weight):
    """长城沿线：互市特权"""
    # 马匹供应增加
    city.horse_supply += 50 * weight
    # 与游牧民族贸易便利
    city.nomad_trade_access = True
    # 走私渠道
    if weight > 0.3:
        city.black_market_access = True

def jinshang_effect(city, weight):
    """晋商网络：金融便利"""
    # 商业加成
    city.commerce_bonus += 15 * weight
    # 票号服务，远程调款
    if weight > 0.4:
        city.bank_access = True
    # 盐引、茶引等特殊贸易许可
    city.special_trade_permits.add("盐引")
```

### 多地区叠加示例

**宣府镇** 同时属于：
- 九边 (weight=0.6)
- 山西 (weight=0.3)  
- 长城沿线 (weight=0.5)

效果叠加：
```python
# 九边效果 (0.6)
recruit_efficiency += 0.20 * 0.6 = +0.12
grain_yield *= (1 - 0.15 * 0.6) = *0.91
war_chance += 0.10 * 0.6 = +0.06
available_units.add("骑兵")  # weight>0.5，解锁

# 山西效果 (0.3)
commerce_bonus += 15 * 0.3 = +4.5
bank_access = True  # weight<0.4，不触发

# 长城沿线效果 (0.5)
horse_supply += 50 * 0.5 = +25
nomad_trade_access = True
black_market_access = True  # weight>0.3，解锁

# 最终结果
宣府 = 边防重镇 + 一定商业 + 马匹贸易便利
```

### 地区事件

某些事件在地区层面触发，影响多个城市：

| 事件 | 影响范围 | 效果 |
|------|----------|------|
| 黄河决口 | 河南、山东 | 多城粮产暴跌、流民激增 |
| 辽东战败 | 辽东、蓟镇 | 边关城市沦陷、难民南下 |
| 江南抗税 | 江南各城 | 税收下降、士绅关系恶化 |
| 陕西大旱 | 陕西全境 | 所有城市存粮危机、叛乱风险 |

---

## 常用查询

```sql
-- 某地区所有城市
SELECT c.* 
FROM cities c
JOIN city_region_link crl ON c.id = crl.city_id
JOIN regions r ON crl.region_id = r.id
WHERE r.name = '辽东' 
  AND crl.is_primary = 1
  AND (crl.end_turn IS NULL OR crl.end_turn > ?);

-- 某城市所属地区及权重（当前）
SELECT r.*, crl.weight
FROM regions r
JOIN city_region_link crl ON r.id = crl.region_id
WHERE crl.city_id = ?
  AND (crl.end_turn IS NULL OR crl.end_turn > ?)
ORDER BY crl.weight DESC;

-- 拥有特定特产的地区
SELECT * FROM regions 
WHERE json_array_contains(resources, '战马');

-- 战乱地区的城市（需要关注）
SELECT c.name, r.name as region, crl.weight
FROM cities c
JOIN city_region_link crl ON c.id = crl.city_id
JOIN regions r ON crl.region_id = r.id
WHERE json_array_contains(r.tags, '战乱')
  AND crl.weight > 0.3;  -- 权重较高的关联
```

---

## 设计原则

1. **地区即背景**：辽东和江南完全是两个世界
2. **特产决定战略**：有马场才能建骑兵，有盐井才有财源
3. **边界可变迁**：战争、建制调整可以改变城市归属
4. **地区事件连锁**：黄河决口不是一城之事
5. **历史感**：陕西出流民、江南出士绅、九边出军户
