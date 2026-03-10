#!/usr/bin/env python3
"""
地图引擎测试脚本
"""

import sys
import os

# 添加项目根目录到路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..'))

from src.engine.map import MapData, MapNode, MapConnection, NodeType
from src.engine.map.renderer import TextMapRenderer, LocalMapRenderer
from src.engine.map.editor import MapEditor


def test_basic_map():
    """测试基础地图功能"""
    print("="*60)
    print("测试1: 基础地图功能")
    print("="*60)
    
    # 创建地图
    map_data = MapData()
    
    # 添加节点
    node1 = MapNode(1, "宣府", NodeType.CITY, 520, 200, "宣大", "大明")
    node2 = MapNode(2, "大同", NodeType.CITY, 480, 240, "宣大", "大明")
    node3 = MapNode(3, "北京", NodeType.CITY, 600, 280, "北直隶", "大明")
    
    map_data.add_node(node1)
    map_data.add_node(node2)
    map_data.add_node(node3)
    
    # 添加连接
    from src.engine.map.map_data import TerrainType, RoadType
    conn1 = MapConnection(1, 1, 2, 3, TerrainType.PLAIN, RoadType.HIGHWAY)
    conn2 = MapConnection(2, 1, 3, 5, TerrainType.MOUNTAIN, RoadType.HIGHWAY)
    
    map_data.add_connection(conn1)
    map_data.add_connection(conn2)
    
    print(f"节点数量: {len(map_data.nodes)}")
    print(f"连接数量: {len(map_data.connections)}")
    
    # 测试寻路
    path = map_data.find_path(2, 3)
    if path:
        print(f"从大同到北京的路径: {' -> '.join([n.name for n in path])}")
    
    # 文本渲染
    renderer = TextMapRenderer(map_data, width=60, height=20)
    print("\n文本地图预览:")
    print(renderer.render())
    
    return True


def test_default_map():
    """测试默认1626年地图"""
    print("\n" + "="*60)
    print("测试2: 默认1626年地图")
    print("="*60)
    
    map_data = MapData()
    map_data.load_default_map()
    
    print(f"节点数量: {len(map_data.nodes)}")
    print(f"连接数量: {len(map_data.connections)}")
    
    # 打印所有节点
    print("\n城市列表:")
    for node in map_data.nodes.values():
        if node.type == NodeType.CITY:
            print(f"  {node.name} ({node.faction}) - {node.region}")
    
    # 文本渲染
    renderer = TextMapRenderer(map_data, width=70, height=25)
    print("\n大地图预览:")
    print(renderer.render())
    
    return True


def test_local_map():
    """测试小地图"""
    print("\n" + "="*60)
    print("测试3: 城池小地图")
    print("="*60)
    
    from src.engine.map.local_map import LocalMap
    
    local_map = LocalMap(1)
    local_map.create_default_map("宣府")
    
    print(f"元素数量: {len(local_map.elements)}")
    print(f"可见元素: {len(local_map.get_visible_elements())}")
    
    # 渲染
    renderer = LocalMapRenderer(local_map, width=50, height=20)
    print("\n小地图预览:")
    print(renderer.render())
    
    # 模拟城市状态变化，触发动态元素
    print("\n模拟低安定度，触发流民营...")
    city_state = {"morale": 20, "security": 40}
    changed = local_map.update_dynamic_elements(city_state)
    print(f"变化的元素: {len(changed)}")
    
    print("\n更新后的小地图:")
    print(renderer.render())
    
    return True


def test_editor():
    """测试编辑器"""
    print("\n" + "="*60)
    print("测试4: 地图编辑器")
    print("="*60)
    
    editor = MapEditor()
    editor.load_default_map()
    
    # 添加一个新节点
    editor.add_node("测试城", "city", 550, 350, "测试", "大明")
    editor.add_connection(6, 28, 2, "plain", "highway")  # 宣府到测试城
    
    print("\n添加节点后的地图:")
    editor.preview_map()
    
    return True


def main():
    """主函数"""
    print("地图引擎测试")
    print("="*60)
    
    tests = [
        ("基础地图", test_basic_map),
        ("默认地图", test_default_map),
        ("小地图", test_local_map),
        ("编辑器", test_editor),
    ]
    
    results = []
    for name, test_func in tests:
        try:
            result = test_func()
            results.append((name, result))
        except Exception as e:
            print(f"\n测试 {name} 失败: {e}")
            import traceback
            traceback.print_exc()
            results.append((name, False))
    
    # 打印结果
    print("\n" + "="*60)
    print("测试结果")
    print("="*60)
    for name, result in results:
        status = "通过" if result else "失败"
        print(f"  {name}: {status}")
    
    passed = sum(1 for _, r in results if r)
    print(f"\n总计: {passed}/{len(results)} 通过")


if __name__ == '__main__':
    main()
