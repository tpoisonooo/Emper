"""
地图渲染器

提供地图的可视化渲染功能。
目前为控制台/文本渲染，可扩展为GUI渲染。
"""

from typing import List, Optional, Tuple, Dict
from .map_data import MapData, MapNode, MapConnection, NodeType, TerrainType
from .local_map import LocalMap, LocalElement, LocalElementType, ElementStatus


class MapRenderer:
    """地图渲染器基类"""
    
    def __init__(self, map_data: MapData):
        self.map_data = map_data
    
    def render(self) -> str:
        """渲染地图，返回字符串表示"""
        raise NotImplementedError


class TextMapRenderer(MapRenderer):
    """文本地图渲染器（控制台输出）"""
    
    # 节点类型符号
    NODE_SYMBOLS = {
        NodeType.CITY: '◎',
        NodeType.FORT: '▣',
        NodeType.PASS: '▲',
        NodeType.VILLAGE: '○',
        NodeType.OUTPOST: '·',
    }
    
    # 势力颜色（ANSI转义码）
    FACTION_COLORS = {
        '大明': '\033[91m',  # 红色
        '后金': '\033[92m',  # 绿色
        '义军': '\033[93m',  # 黄色
        '蒙古': '\033[94m',  # 蓝色
        'reset': '\033[0m',
    }
    
    def __init__(self, map_data: MapData, width: int = 80, height: int = 40):
        super().__init__(map_data)
        self.width = width
        self.height = height
    
    def _coord_to_grid(self, x: float, y: float) -> Tuple[int, int]:
        """将地图坐标转换为网格坐标"""
        grid_x = int(x / 1000 * self.width)
        grid_y = int(y / 800 * self.height)
        return (max(0, min(grid_x, self.width - 1)), 
                max(0, min(grid_y, self.height - 1)))
    
    def render(self, highlight_node: Optional[int] = None) -> str:
        """渲染大地图为文本"""
        # 创建空白网格
        grid = [[' ' for _ in range(self.width)] for _ in range(self.height)]
        
        # 绘制道路连接
        for conn in self.map_data.connections.values():
            from_node = self.map_data.get_node(conn.from_node)
            to_node = self.map_data.get_node(conn.to_node)
            
            if not from_node or not to_node:
                continue
            
            x1, y1 = self._coord_to_grid(from_node.x, from_node.y)
            x2, y2 = self._coord_to_grid(to_node.x, to_node.y)
            
            # 简单的直线绘制
            self._draw_line(grid, x1, y1, x2, y2, '·' if conn.road_type.value == 'path' else '-')
        
        # 绘制节点
        for node in self.map_data.nodes.values():
            gx, gy = self._coord_to_grid(node.x, node.y)
            symbol = self.NODE_SYMBOLS.get(node.type, '?')
            
            # 高亮选中的节点
            if highlight_node == node.id:
                symbol = f"[{symbol}]"
            else:
                symbol = f" {symbol} "
            
            # 放置符号
            for i, char in enumerate(symbol):
                if gx + i - 1 < self.width:
                    grid[gy][max(0, gx + i - 1)] = char
        
        # 转换为字符串
        lines = []
        lines.append('+' + '-' * self.width + '+')
        for row in grid:
            lines.append('|' + ''.join(row) + '|')
        lines.append('+' + '-' * self.width + '+')
        
        # 添加图例
        lines.append('')
        lines.append('图例:')
        for node_type, symbol in self.NODE_SYMBOLS.items():
            lines.append(f'  {symbol} {node_type.value}')
        
        return '\n'.join(lines)
    
    def _draw_line(self, grid: List[List[str]], x1: int, y1: int, x2: int, y2: int, char: str):
        """在网格上画线（Bresenham算法简化版）"""
        dx = abs(x2 - x1)
        dy = abs(y2 - y1)
        sx = 1 if x1 < x2 else -1
        sy = 1 if y1 < y2 else -1
        err = dx - dy
        
        x, y = x1, y1
        while True:
            if 0 <= x < self.width and 0 <= y < self.height:
                if grid[y][x] == ' ':
                    grid[y][x] = char
            
            if x == x2 and y == y2:
                break
            
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x += sx
            if e2 < dx:
                err += dx
                y += sy
    
    def render_node_info(self, node_id: int) -> str:
        """渲染节点详细信息"""
        node = self.map_data.get_node(node_id)
        if not node:
            return f"节点 {node_id} 不存在"
        
        lines = []
        lines.append(f"{'='*40}")
        lines.append(f"  {node.name}")
        lines.append(f"{'='*40}")
        lines.append(f"  类型: {node.type.value}")
        lines.append(f"  坐标: ({node.x}, {node.y})")
        lines.append(f"  地区: {node.region}")
        lines.append(f"  势力: {node.faction}")
        lines.append(f"")
        
        # 相邻节点
        neighbors = self.map_data.get_neighbors(node_id)
        if neighbors:
            lines.append(f"  相邻:")
            for neighbor in neighbors:
                lines.append(f"    - {neighbor.name} ({neighbor.faction})")
        
        lines.append(f"{'='*40}")
        return '\n'.join(lines)


class LocalMapRenderer:
    """小地图渲染器"""
    
    # 元素符号
    ELEMENT_SYMBOLS = {
        LocalElementType.MAIN: '■',
        LocalElementType.VILLAGE: '○',
        LocalElementType.FARM: '≈',
        LocalElementType.WOOD: '♣',
        LocalElementType.RIVER: '~',
        LocalElementType.ROAD: '=',
        LocalElementType.REFUGEE: 'R',
        LocalElementType.BANDIT: 'B',
        LocalElementType.MARKET: 'M',
        LocalElementType.CAMP: 'C',
        LocalElementType.GRAVE: '†',
    }
    
    def __init__(self, local_map: LocalMap, width: int = 40, height: int = 20):
        self.local_map = local_map
        self.width = width
        self.height = height
    
    def _coord_to_grid(self, x: float, y: float) -> Tuple[int, int]:
        """将小地图坐标转换为网格坐标"""
        grid_x = int(x / 100 * self.width)
        grid_y = int((100 - y) / 100 * self.height)  # Y轴翻转
        return (max(0, min(grid_x, self.width - 1)), 
                max(0, min(grid_y, self.height - 1)))
    
    def render(self, highlight_element: Optional[int] = None) -> str:
        """渲染小地图"""
        # 创建空白网格
        grid = [['·' for _ in range(self.width)] for _ in range(self.height)]
        
        # 获取可见元素
        visible_elements = self.local_map.get_visible_elements()
        
        # 按类型排序，确保重要元素后绘制（覆盖）
        type_priority = {
            LocalElementType.WOOD: 0,
            LocalElementType.FARM: 1,
            LocalElementType.VILLAGE: 2,
            LocalElementType.MAIN: 3,
            LocalElementType.REFUGEE: 4,
            LocalElementType.BANDIT: 5,
            LocalElementType.MARKET: 6,
            LocalElementType.CAMP: 7,
        }
        visible_elements.sort(key=lambda e: type_priority.get(e.element_type, 0))
        
        # 绘制元素
        for element in visible_elements:
            gx, gy = self._coord_to_grid(element.x, element.y)
            symbol = self.ELEMENT_SYMBOLS.get(element.element_type, '?')
            
            # 高亮
            if highlight_element == element.id:
                symbol = f"[{symbol}]"
            
            # 放置符号
            grid[gy][gx] = symbol[0] if len(symbol) == 1 else symbol[1]
        
        # 转换为字符串
        lines = []
        lines.append('+' + '-' * self.width + '+')
        for row in grid:
            lines.append('|' + ''.join(row) + '|')
        lines.append('+' + '-' * self.width + '+')
        
        # 添加图例
        lines.append('')
        lines.append('图例:')
        for element_type, symbol in self.ELEMENT_SYMBOLS.items():
            lines.append(f'  {symbol} {element_type.value}')
        
        return '\n'.join(lines)
    
    def render_element_info(self, element_id: int) -> str:
        """渲染元素详细信息"""
        element = self.local_map.get_element(element_id)
        if not element:
            return f"元素 {element_id} 不存在"
        
        lines = []
        lines.append(f"{'='*30}")
        lines.append(f"  {element.name}")
        lines.append(f"{'='*30}")
        lines.append(f"  类型: {element.element_type.value}")
        lines.append(f"  坐标: ({element.x:.1f}, {element.y:.1f})")
        lines.append(f"  状态: {element.status.value}")
        
        if element.resource_value > 0:
            lines.append(f"  资源: {element.resource_value}")
        
        if element.is_dynamic:
            lines.append(f"  [动态元素]")
            if element.spawn_condition:
                lines.append(f"  出现条件: {element.spawn_condition}")
        
        lines.append(f"{'='*30}")
        return '\n'.join(lines)


class SimpleGUIrenderer(MapRenderer):
    """
    简单GUI渲染器（使用matplotlib）
    用于快速预览地图
    """
    
    def __init__(self, map_data: MapData):
        super().__init__(map_data)
        self.node_colors = {
            '大明': 'red',
            '后金': 'green',
            '义军': 'orange',
            '蒙古': 'blue',
        }
        self.node_shapes = {
            NodeType.CITY: 'o',
            NodeType.FORT: 's',
            NodeType.PASS: '^',
            NodeType.VILLAGE: '.',
            NodeType.OUTPOST: ',',
        }
    
    def render(self, save_path: Optional[str] = None):
        """使用matplotlib渲染地图"""
        try:
            import matplotlib.pyplot as plt
            import matplotlib.patches as mpatches
        except ImportError:
            print("需要安装matplotlib: pip install matplotlib")
            return
        
        fig, ax = plt.subplots(figsize=(12, 8))
        
        # 绘制道路
        for conn in self.map_data.connections.values():
            from_node = self.map_data.get_node(conn.from_node)
            to_node = self.map_data.get_node(conn.to_node)
            
            if not from_node or not to_node:
                continue
            
            color = 'gray' if conn.road_type.value == 'path' else 'black'
            style = '--' if conn.road_type.value == 'path' else '-'
            
            ax.plot([from_node.x, to_node.x], [from_node.y, to_node.y], 
                   color=color, linestyle=style, linewidth=1, alpha=0.5)
        
        # 按势力分组绘制节点
        for faction in ['大明', '后金', '义军', '蒙古']:
            faction_nodes = [n for n in self.map_data.nodes.values() if n.faction == faction]
            
            for node_type in NodeType:
                type_nodes = [n for n in faction_nodes if n.type == node_type]
                if not type_nodes:
                    continue
                
                xs = [n.x for n in type_nodes]
                ys = [n.y for n in type_nodes]
                
                ax.scatter(xs, ys, 
                          c=self.node_colors.get(faction, 'gray'),
                          marker=self.node_shapes.get(node_type, 'o'),
                          s=100 if node_type == NodeType.CITY else 50,
                          label=f"{faction}-{node_type.value}",
                          alpha=0.8,
                          edgecolors='black',
                          linewidths=1)
                
                # 添加城市名称
                for node in type_nodes:
                    ax.annotate(node.name, (node.x, node.y), 
                               xytext=(5, 5), textcoords='offset points',
                               fontsize=8, alpha=0.7)
        
        ax.set_xlim(0, 1000)
        ax.set_ylim(0, 800)
        ax.set_aspect('equal')
        ax.set_title('1626年明末地图')
        ax.set_xlabel('X')
        ax.set_ylabel('Y')
        
        # 简化图例
        legend_elements = [
            mpatches.Patch(color='red', label='大明'),
            mpatches.Patch(color='green', label='后金'),
            mpatches.Patch(color='orange', label='义军'),
            mpatches.Patch(color='blue', label='蒙古'),
        ]
        ax.legend(handles=legend_elements, loc='upper left')
        
        plt.grid(True, alpha=0.3)
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=150, bbox_inches='tight')
            print(f"地图已保存到: {save_path}")
        else:
            plt.show()
