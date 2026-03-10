"""
城池小地图数据管理

管理单个城市及周边区域的元素（村落、流民营、强盗寨等）。
"""

from dataclasses import dataclass, field
from typing import List, Dict, Optional
from enum import Enum
import json


class LocalElementType(Enum):
    """小地图元素类型"""
    MAIN = "main"       # 主城
    VILLAGE = "village" # 村落
    FARM = "farm"       # 农田
    WOOD = "wood"       # 山林
    RIVER = "river"     # 河流
    ROAD = "road"       # 道路
    REFUGEE = "refugee" # 流民营（动态）
    BANDIT = "bandit"   # 强盗寨（动态）
    MARKET = "market"   # 市集（动态）
    CAMP = "camp"       # 军营（动态）
    GRAVE = "grave"     # 乱葬岗（动态）


class ElementStatus(Enum):
    """元素状态"""
    NORMAL = "normal"       # 正常
    DAMAGED = "damaged"     # 受损
    OCCUPIED = "occupied"   # 被占领
    HIDDEN = "hidden"       # 隐藏（未探索）


@dataclass
class LocalElement:
    """小地图元素"""
    id: int
    city_id: int
    element_type: LocalElementType
    name: str
    x: float  # 坐标 0-100
    y: float  # 坐标 0-100
    
    # 状态
    status: ElementStatus = ElementStatus.NORMAL
    
    # 资源量（村落/农田）
    resource_value: int = 0
    
    # 动态元素属性
    is_dynamic: bool = False
    spawn_condition: Optional[Dict] = None  # 出现条件
    
    def __post_init__(self):
        """初始化后处理"""
        if self.spawn_condition is None:
            self.spawn_condition = {}
    
    def check_spawn_condition(self, city_state: Dict) -> bool:
        """检查是否满足出现条件"""
        if not self.is_dynamic:
            return True  # 固定元素始终存在
        
        # 检查各项条件
        for key, condition in self.spawn_condition.items():
            if key not in city_state:
                return False
            
            value = city_state[key]
            
            # 解析条件表达式，如 "<30", ">60", "==50"
            if isinstance(condition, str):
                if condition.startswith('<'):
                    threshold = float(condition[1:])
                    if value >= threshold:
                        return False
                elif condition.startswith('>'):
                    threshold = float(condition[1:])
                    if value <= threshold:
                        return False
                elif condition.startswith('=='):
                    target = float(condition[2:])
                    if value != target:
                        return False
            else:
                # 直接比较
                if value != condition:
                    return False
        
        return True
    
    def to_dict(self) -> Dict:
        """转换为字典"""
        return {
            'id': self.id,
            'city_id': self.city_id,
            'element_type': self.element_type.value,
            'name': self.name,
            'x': self.x,
            'y': self.y,
            'status': self.status.value,
            'resource_value': self.resource_value,
            'is_dynamic': self.is_dynamic,
            'spawn_condition': self.spawn_condition,
        }
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'LocalElement':
        """从字典创建"""
        return cls(
            id=data['id'],
            city_id=data['city_id'],
            element_type=LocalElementType(data['element_type']),
            name=data['name'],
            x=data['x'],
            y=data['y'],
            status=ElementStatus(data.get('status', 'normal')),
            resource_value=data.get('resource_value', 0),
            is_dynamic=data.get('is_dynamic', False),
            spawn_condition=data.get('spawn_condition', {}),
        )


class LocalMap:
    """城池小地图管理器"""
    
    def __init__(self, city_id: int):
        self.city_id = city_id
        self.elements: Dict[int, LocalElement] = {}
        self._next_id = 1
    
    def add_element(self, element: LocalElement) -> int:
        """添加元素，返回元素ID"""
        if element.id == 0:
            element.id = self._next_id
            self._next_id += 1
        else:
            self._next_id = max(self._next_id, element.id + 1)
        
        self.elements[element.id] = element
        return element.id
    
    def remove_element(self, element_id: int) -> bool:
        """移除元素"""
        if element_id in self.elements:
            del self.elements[element_id]
            return True
        return False
    
    def get_element(self, element_id: int) -> Optional[LocalElement]:
        """获取元素"""
        return self.elements.get(element_id)
    
    def get_elements_by_type(self, element_type: LocalElementType) -> List[LocalElement]:
        """按类型获取元素"""
        return [e for e in self.elements.values() if e.element_type == element_type]
    
    def get_elements_in_range(self, x: float, y: float, radius: float) -> List[LocalElement]:
        """获取范围内的元素"""
        result = []
        for element in self.elements.values():
            distance = ((element.x - x) ** 2 + (element.y - y) ** 2) ** 0.5
            if distance <= radius:
                result.append(element)
        return result
    
    def update_dynamic_elements(self, city_state: Dict) -> List[LocalElement]:
        """
        更新动态元素
        根据城市状态，显示/隐藏动态元素
        返回发生变化的元素列表
        """
        changed = []
        
        for element in self.elements.values():
            if not element.is_dynamic:
                continue
            
            should_show = element.check_spawn_condition(city_state)
            
            if should_show and element.status == ElementStatus.HIDDEN:
                # 应该显示但当前隐藏
                element.status = ElementStatus.NORMAL
                changed.append(element)
            elif not should_show and element.status != ElementStatus.HIDDEN:
                # 应该隐藏但当前显示
                element.status = ElementStatus.HIDDEN
                changed.append(element)
        
        return changed
    
    def get_visible_elements(self) -> List[LocalElement]:
        """获取当前可见的所有元素"""
        return [e for e in self.elements.values() if e.status != ElementStatus.HIDDEN]
    
    def create_default_map(self, city_name: str = "") -> None:
        """创建默认小地图布局"""
        self.elements.clear()
        self._next_id = 1
        
        # 主城（中心）
        self.add_element(LocalElement(
            id=0, city_id=self.city_id,
            element_type=LocalElementType.MAIN,
            name=city_name or "主城",
            x=50, y=50,
            status=ElementStatus.NORMAL,
            is_dynamic=False,
        ))
        
        # 固定村落（3-4个）
        villages = [
            ("东村", 80, 50),
            ("西村", 20, 50),
            ("南村", 50, 20),
            ("北村", 50, 80),
        ]
        for name, x, y in villages[:4]:
            self.add_element(LocalElement(
                id=0, city_id=self.city_id,
                element_type=LocalElementType.VILLAGE,
                name=name, x=x, y=y,
                resource_value=100,
                is_dynamic=False,
            ))
        
        # 农田（平原区域）
        farms = [
            (75, 40), (75, 60),
            (25, 40), (25, 60),
            (40, 25), (60, 25),
        ]
        for i, (x, y) in enumerate(farms):
            self.add_element(LocalElement(
                id=0, city_id=self.city_id,
                element_type=LocalElementType.FARM,
                name=f"农田{i+1}", x=x, y=y,
                resource_value=50,
                is_dynamic=False,
            ))
        
        # 山林（边缘）
        woods = [
            ("北山", 50, 90),
            ("西山", 10, 50),
            ("东山", 90, 50),
        ]
        for name, x, y in woods:
            self.add_element(LocalElement(
                id=0, city_id=self.city_id,
                element_type=LocalElementType.WOOD,
                name=name, x=x, y=y,
                is_dynamic=False,
            ))
        
        # 动态元素（初始隐藏）
        # 流民营（安定度<30时出现）
        self.add_element(LocalElement(
            id=0, city_id=self.city_id,
            element_type=LocalElementType.REFUGEE,
            name="流民营", x=30, y=15,
            status=ElementStatus.HIDDEN,
            is_dynamic=True,
            spawn_condition={"morale": "<30"},
        ))
        
        # 强盗寨（治安<50时出现）
        self.add_element(LocalElement(
            id=0, city_id=self.city_id,
            element_type=LocalElementType.BANDIT,
            name="黑山寨", x=45, y=85,
            status=ElementStatus.HIDDEN,
            is_dynamic=True,
            spawn_condition={"security": "<50"},
        ))
        
        # 市集（商贾>60时出现）
        self.add_element(LocalElement(
            id=0, city_id=self.city_id,
            element_type=LocalElementType.MARKET,
            name="市集", x=60, y=45,
            status=ElementStatus.HIDDEN,
            is_dynamic=True,
            spawn_condition={"commerce": ">60"},
        ))
        
        # 军营（驻军>1000时出现）
        self.add_element(LocalElement(
            id=0, city_id=self.city_id,
            element_type=LocalElementType.CAMP,
            name="军营", x=35, y=40,
            status=ElementStatus.HIDDEN,
            is_dynamic=True,
            spawn_condition={"garrison": ">1000"},
        ))
    
    def to_dict(self) -> Dict:
        """转换为字典"""
        return {
            'city_id': self.city_id,
            'elements': [e.to_dict() for e in self.elements.values()],
            'next_id': self._next_id,
        }
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'LocalMap':
        """从字典创建"""
        local_map = cls(data['city_id'])
        local_map._next_id = data.get('next_id', 1)
        
        for element_data in data.get('elements', []):
            element = LocalElement.from_dict(element_data)
            local_map.elements[element.id] = element
        
        return local_map
