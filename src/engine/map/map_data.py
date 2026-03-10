"""
大地图数据管理

管理战略地图的节点（城市、关隘等）和连接（道路）。
"""

from dataclasses import dataclass, field
from typing import List, Dict, Optional, Tuple
from enum import Enum


class NodeType(Enum):
    """节点类型"""
    CITY = "city"       # 省城
    FORT = "fort"       # 军堡
    PASS = "pass"       # 关隘
    VILLAGE = "village" # 村落
    OUTPOST = "outpost" # 据点


class TerrainType(Enum):
    """地形类型"""
    PLAIN = "plain"     # 平原
    HILL = "hill"       # 丘陵
    MOUNTAIN = "mountain"  # 山地
    RIVER = "river"     # 河流
    FOREST = "forest"   # 森林
    DESERT = "desert"   # 沙漠


class RoadType(Enum):
    """道路类型"""
    HIGHWAY = "highway" # 官道
    PATH = "path"       # 小路
    WATERWAY = "waterway"  # 水道
    NONE = "none"       # 无路


@dataclass
class MapNode:
    """地图节点（城市、关隘等）"""
    id: int
    name: str
    type: NodeType
    x: float  # 坐标 0-1000
    y: float  # 坐标 0-800
    region: str  # 所属地区
    faction: str  # 当前控制势力
    
    # 游戏属性
    city_id: Optional[int] = None  # 关联的城市ID
    
    def __hash__(self):
        return self.id
    
    def __eq__(self, other):
        if isinstance(other, MapNode):
            return self.id == other.id
        return False
    
    def distance_to(self, other: 'MapNode') -> float:
        """计算到另一个节点的直线距离"""
        return ((self.x - other.x) ** 2 + (self.y - other.y) ** 2) ** 0.5


@dataclass
class MapConnection:
    """地图连接（道路）"""
    id: int
    from_node: int  # 起点节点ID
    to_node: int    # 终点节点ID
    distance: int   # 行军天数
    terrain: TerrainType
    road_type: RoadType
    status: str = "open"  # open/blocked/ambush
    
    def get_movement_cost(self) -> float:
        """获取移动成本（考虑地形和道路）"""
        base_cost = self.distance
        
        # 地形修正
        terrain_multipliers = {
            TerrainType.PLAIN: 1.0,
            TerrainType.HILL: 1.25,
            TerrainType.MOUNTAIN: 2.0,
            TerrainType.RIVER: 3.0,  # 无桥时
            TerrainType.FOREST: 1.4,
            TerrainType.DESERT: 2.5,
        }
        
        # 道路修正
        road_multipliers = {
            RoadType.HIGHWAY: 0.8,
            RoadType.PATH: 1.0,
            RoadType.WATERWAY: 0.9,
            RoadType.NONE: 1.5,
        }
        
        multiplier = terrain_multipliers.get(self.terrain, 1.0)
        multiplier *= road_multipliers.get(self.road_type, 1.0)
        
        if self.status == "blocked":
            return float('inf')
        
        return base_cost * multiplier


class MapData:
    """大地图数据管理器"""
    
    def __init__(self):
        self.nodes: Dict[int, MapNode] = {}
        self.connections: Dict[int, MapConnection] = {}
        self._node_connections: Dict[int, List[int]] = {}  # 节点ID -> 连接ID列表
    
    def add_node(self, node: MapNode) -> None:
        """添加节点"""
        self.nodes[node.id] = node
        if node.id not in self._node_connections:
            self._node_connections[node.id] = []
    
    def add_connection(self, conn: MapConnection) -> None:
        """添加连接"""
        self.connections[conn.id] = conn
        
        # 更新节点连接索引
        if conn.from_node not in self._node_connections:
            self._node_connections[conn.from_node] = []
        if conn.to_node not in self._node_connections:
            self._node_connections[conn.to_node] = []
        
        self._node_connections[conn.from_node].append(conn.id)
        self._node_connections[conn.to_node].append(conn.id)
    
    def get_node(self, node_id: int) -> Optional[MapNode]:
        """获取节点"""
        return self.nodes.get(node_id)
    
    def get_connection(self, conn_id: int) -> Optional[MapConnection]:
        """获取连接"""
        return self.connections.get(conn_id)
    
    def get_node_connections(self, node_id: int) -> List[MapConnection]:
        """获取节点的所有连接"""
        conn_ids = self._node_connections.get(node_id, [])
        return [self.connections[cid] for cid in conn_ids if cid in self.connections]
    
    def get_neighbors(self, node_id: int) -> List[MapNode]:
        """获取相邻节点"""
        connections = self.get_node_connections(node_id)
        neighbors = []
        for conn in connections:
            if conn.from_node == node_id:
                neighbor = self.get_node(conn.to_node)
            else:
                neighbor = self.get_node(conn.from_node)
            if neighbor:
                neighbors.append(neighbor)
        return neighbors
    
    def find_path(self, start_id: int, end_id: int) -> Optional[List[MapNode]]:
        """A*寻路"""
        if start_id not in self.nodes or end_id not in self.nodes:
            return None
        
        import heapq
        
        # A*算法
        open_set = [(0, start_id)]
        came_from = {}
        g_score = {start_id: 0}
        f_score = {start_id: self.nodes[start_id].distance_to(self.nodes[end_id])}
        
        while open_set:
            _, current_id = heapq.heappop(open_set)
            
            if current_id == end_id:
                # 重建路径
                path = []
                node_id = end_id
                while node_id in came_from:
                    path.append(self.nodes[node_id])
                    node_id = came_from[node_id]
                path.append(self.nodes[start_id])
                return path[::-1]
            
            # 检查邻居
            for conn in self.get_node_connections(current_id):
                neighbor_id = conn.to_node if conn.from_node == current_id else conn.from_node
                
                move_cost = conn.get_movement_cost()
                if move_cost == float('inf'):
                    continue
                
                tentative_g = g_score[current_id] + move_cost
                
                if neighbor_id not in g_score or tentative_g < g_score[neighbor_id]:
                    came_from[neighbor_id] = current_id
                    g_score[neighbor_id] = tentative_g
                    f_score[neighbor_id] = tentative_g + self.nodes[neighbor_id].distance_to(self.nodes[end_id])
                    heapq.heappush(open_set, (f_score[neighbor_id], neighbor_id))
        
        return None  # 无路径
    
    def get_nodes_in_range(self, center_id: int, range_distance: float) -> List[MapNode]:
        """获取范围内的所有节点"""
        center = self.get_node(center_id)
        if not center:
            return []
        
        result = []
        for node in self.nodes.values():
            if node.id != center_id and center.distance_to(node) <= range_distance:
                result.append(node)
        
        return sorted(result, key=lambda n: center.distance_to(n))
    
    def load_default_map(self) -> None:
        """加载1626年默认地图"""
        # 清空现有数据
        self.nodes.clear()
        self.connections.clear()
        self._node_connections.clear()
        
        # 添加节点（按docs/db/map.md的1626年数据）
        default_nodes = [
            # 辽东前线
            MapNode(1, '沈阳', NodeType.CITY, 820, 120, '辽东', '后金'),
            MapNode(2, '辽阳', NodeType.CITY, 800, 150, '辽东', '后金'),
            MapNode(3, '广宁', NodeType.FORT, 750, 180, '辽东', '大明'),
            MapNode(4, '宁远', NodeType.FORT, 720, 220, '辽东', '大明'),
            MapNode(5, '山海关', NodeType.PASS, 680, 260, '蓟镇', '大明'),
            
            # 宣大重镇
            MapNode(6, '宣府', NodeType.CITY, 520, 200, '宣大', '大明'),
            MapNode(7, '大同', NodeType.CITY, 480, 240, '宣大', '大明'),
            MapNode(8, '张家口', NodeType.PASS, 500, 220, '宣大', '大明'),
            
            # 中原核心
            MapNode(9, '北京', NodeType.CITY, 600, 280, '北直隶', '大明'),
            MapNode(10, '天津', NodeType.CITY, 640, 300, '北直隶', '大明'),
            MapNode(11, '保定', NodeType.CITY, 580, 320, '北直隶', '大明'),
            MapNode(12, '真定', NodeType.CITY, 550, 360, '北直隶', '大明'),
            
            # 山西
            MapNode(13, '太原', NodeType.CITY, 450, 320, '山西', '大明'),
            MapNode(14, '平阳', NodeType.CITY, 420, 400, '山西', '大明'),
            MapNode(15, '潞安', NodeType.CITY, 480, 360, '山西', '大明'),
            
            # 陕西
            MapNode(16, '西安', NodeType.CITY, 320, 400, '陕西', '大明'),
            MapNode(17, '延安', NodeType.CITY, 380, 340, '陕西', '大明'),
            MapNode(18, '榆林', NodeType.FORT, 400, 280, '陕西', '大明'),
            
            # 河南
            MapNode(19, '开封', NodeType.CITY, 520, 420, '河南', '大明'),
            MapNode(20, '洛阳', NodeType.CITY, 480, 400, '河南', '大明'),
            MapNode(21, '南阳', NodeType.CITY, 500, 480, '河南', '大明'),
            
            # 山东
            MapNode(22, '济南', NodeType.CITY, 620, 380, '山东', '大明'),
            MapNode(23, '临清', NodeType.CITY, 600, 400, '山东', '大明'),
            
            # 关隘
            MapNode(24, '居庸关', NodeType.PASS, 560, 240, '蓟镇', '大明'),
            MapNode(25, '紫荆关', NodeType.PASS, 540, 280, '蓟镇', '大明'),
            MapNode(26, '倒马关', NodeType.PASS, 520, 300, '蓟镇', '大明'),
            MapNode(27, '雁门关', NodeType.PASS, 460, 280, '山西', '大明'),
        ]
        
        for node in default_nodes:
            self.add_node(node)
        
        # 添加连接
        default_connections = [
            # 辽西走廊
            MapConnection(1, 5, 4, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(2, 5, 4, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(3, 4, 2, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            
            # 宣大-北京
            MapConnection(4, 6, 24, 2, TerrainType.MOUNTAIN, RoadType.HIGHWAY),
            MapConnection(5, 24, 9, 2, TerrainType.MOUNTAIN, RoadType.HIGHWAY),
            MapConnection(6, 7, 6, 3, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(7, 27, 7, 2, TerrainType.MOUNTAIN, RoadType.PATH),
            MapConnection(8, 27, 13, 3, TerrainType.MOUNTAIN, RoadType.PATH),
            
            # 中原
            MapConnection(9, 9, 11, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(10, 11, 12, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(11, 12, 19, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(12, 19, 20, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(13, 20, 16, 3, TerrainType.MOUNTAIN, RoadType.PATH),
            
            # 漕运
            MapConnection(14, 9, 10, 1, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(15, 10, 22, 3, TerrainType.PLAIN, RoadType.WATERWAY),
            MapConnection(16, 22, 23, 2, TerrainType.PLAIN, RoadType.HIGHWAY),
            MapConnection(17, 23, 19, 2, TerrainType.PLAIN, RoadType.WATERWAY),
        ]
        
        for conn in default_connections:
            self.add_connection(conn)
