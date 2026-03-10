"""
地图编辑器

提供交互式地图编辑功能。
"""

import json
import os
from typing import Optional, Dict, List
from .map_data import MapData, MapNode, MapConnection, NodeType, TerrainType, RoadType
from .local_map import LocalMap, LocalElement, LocalElementType
from .renderer import TextMapRenderer, LocalMapRenderer, SimpleGUIrenderer


class MapEditor:
    """地图编辑器"""
    
    def __init__(self):
        self.map_data = MapData()
        self.local_maps: Dict[int, LocalMap] = {}
        self.current_city_id: Optional[int] = None
        self.selected_node: Optional[int] = None
    
    def create_new_map(self) -> None:
        """创建新地图"""
        self.map_data = MapData()
        self.local_maps.clear()
        self.selected_node = None
        print("创建了新地图")
    
    def load_default_map(self) -> None:
        """加载默认1626年地图"""
        self.map_data.load_default_map()
        print("已加载1626年默认地图")
    
    def add_node(self, name: str, node_type: str, x: float, y: float, 
                 region: str, faction: str) -> int:
        """添加节点"""
        try:
            node_type_enum = NodeType(node_type.lower())
        except ValueError:
            print(f"未知节点类型: {node_type}")
            print(f"可用类型: {[t.value for t in NodeType]}")
            return -1
        
        node_id = len(self.map_data.nodes) + 1
        node = MapNode(
            id=node_id,
            name=name,
            type=node_type_enum,
            x=x,
            y=y,
            region=region,
            faction=faction,
        )
        
        self.map_data.add_node(node)
        print(f"添加节点: {name} (ID: {node_id})")
        return node_id
    
    def add_connection(self, from_id: int, to_id: int, distance: int,
                       terrain: str, road_type: str) -> int:
        """添加连接"""
        if from_id not in self.map_data.nodes or to_id not in self.map_data.nodes:
            print("节点不存在")
            return -1
        
        try:
            terrain_enum = TerrainType(terrain.lower())
            road_enum = RoadType(road_type.lower())
        except ValueError as e:
            print(f"参数错误: {e}")
            return -1
        
        conn_id = len(self.map_data.connections) + 1
        conn = MapConnection(
            id=conn_id,
            from_node=from_id,
            to_node=to_id,
            distance=distance,
            terrain=terrain_enum,
            road_type=road_enum,
        )
        
        self.map_data.add_connection(conn)
        from_name = self.map_data.get_node(from_id).name
        to_name = self.map_data.get_node(to_id).name
        print(f"添加道路: {from_name} -> {to_name} (距离: {distance}天)")
        return conn_id
    
    def preview_map(self, use_gui: bool = False) -> None:
        """预览地图"""
        if use_gui:
            renderer = SimpleGUIrenderer(self.map_data)
            renderer.render()
        else:
            renderer = TextMapRenderer(self.map_data)
            print("\n" + "="*60)
            print("大地图预览")
            print("="*60)
            print(renderer.render(highlight_node=self.selected_node))
            print()
    
    def save_map(self, filepath: str) -> bool:
        """保存地图到文件"""
        try:
            data = {
                'nodes': [
                    {
                        'id': n.id,
                        'name': n.name,
                        'type': n.type.value,
                        'x': n.x,
                        'y': n.y,
                        'region': n.region,
                        'faction': n.faction,
                    }
                    for n in self.map_data.nodes.values()
                ],
                'connections': [
                    {
                        'id': c.id,
                        'from_node': c.from_node,
                        'to_node': c.to_node,
                        'distance': c.distance,
                        'terrain': c.terrain.value,
                        'road_type': c.road_type.value,
                        'status': c.status,
                    }
                    for c in self.map_data.connections.values()
                ],
            }
            
            with open(filepath, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
            
            print(f"地图已保存到: {filepath}")
            return True
        except Exception as e:
            print(f"保存失败: {e}")
            return False
    
    def load_map(self, filepath: str) -> bool:
        """从文件加载地图"""
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            self.map_data = MapData()
            
            # 加载节点
            for node_data in data.get('nodes', []):
                node = MapNode(
                    id=node_data['id'],
                    name=node_data['name'],
                    type=NodeType(node_data['type']),
                    x=node_data['x'],
                    y=node_data['y'],
                    region=node_data['region'],
                    faction=node_data['faction'],
                )
                self.map_data.add_node(node)
            
            # 加载连接
            for conn_data in data.get('connections', []):
                conn = MapConnection(
                    id=conn_data['id'],
                    from_node=conn_data['from_node'],
                    to_node=conn_data['to_node'],
                    distance=conn_data['distance'],
                    terrain=TerrainType(conn_data['terrain']),
                    road_type=RoadType(conn_data['road_type']),
                    status=conn_data.get('status', 'open'),
                )
                self.map_data.add_connection(conn)
            
            print(f"地图已加载: {filepath}")
            return True
        except Exception as e:
            print(f"加载失败: {e}")
            return False


def interactive_editor():
    """交互式地图编辑器"""
    editor = MapEditor()
    
    print("="*60)
    print("明末地图编辑器")
    print("="*60)
    print("命令:")
    print("  new          - 创建新地图")
    print("  default      - 加载1626年默认地图")
    print("  add          - 添加节点")
    print("  connect      - 添加道路连接")
    print("  preview      - 预览地图(文本)")
    print("  guipreview   - 预览地图(GUI)")
    print("  save <文件>  - 保存地图")
    print("  load <文件>  - 加载地图")
    print("  quit         - 退出")
    print("="*60)
    
    while True:
        try:
            cmd = input("\n> ").strip().split()
            if not cmd:
                continue
            
            action = cmd[0].lower()
            
            if action == 'quit':
                break
            
            elif action == 'new':
                editor.create_new_map()
            
            elif action == 'default':
                editor.load_default_map()
            
            elif action == 'add':
                name = input("节点名称: ")
                node_type = input("类型(city/fort/pass/village/outpost): ")
                x = float(input("X坐标(0-1000): "))
                y = float(input("Y坐标(0-800): "))
                region = input("地区: ")
                faction = input("势力(大明/后金/义军/蒙古): ")
                editor.add_node(name, node_type, x, y, region, faction)
            
            elif action == 'connect':
                from_id = int(input("起点节点ID: "))
                to_id = int(input("终点节点ID: "))
                distance = int(input("行军天数: "))
                terrain = input("地形(plain/hill/mountain/river/forest/desert): ")
                road_type = input("道路(highway/path/waterway/none): ")
                editor.add_connection(from_id, to_id, distance, terrain, road_type)
            
            elif action == 'preview':
                editor.preview_map(use_gui=False)
            
            elif action == 'guipreview':
                editor.preview_map(use_gui=True)
            
            elif action == 'save':
                filepath = cmd[1] if len(cmd) > 1 else input("保存路径: ")
                editor.save_map(filepath)
            
            elif action == 'load':
                filepath = cmd[1] if len(cmd) > 1 else input("加载路径: ")
                editor.load_map(filepath)
            
            else:
                print(f"未知命令: {action}")
        
        except KeyboardInterrupt:
            break
        except Exception as e:
            print(f"错误: {e}")
    
    print("再见!")


if __name__ == '__main__':
    interactive_editor()
