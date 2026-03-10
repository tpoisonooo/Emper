#!/usr/bin/env python3
"""
生成默认地图图片
"""

import sys
import os

# 添加项目根目录到路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..'))

from src.engine.map import MapData
from src.engine.map.renderer import SimpleGUIrenderer


def generate_map_image(output_path: str = "images/map/map_1626.png"):
    """生成1626年默认地图图片"""
    
    # 创建地图数据
    map_data = MapData()
    map_data.load_default_map()
    
    # 创建渲染器
    renderer = SimpleGUIrenderer(map_data)
    
    # 确保输出目录存在
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # 渲染并保存
    print(f"正在生成地图图片: {output_path}")
    renderer.render(save_path=output_path)
    print(f"地图图片已保存到: {output_path}")
    
    return output_path


if __name__ == '__main__':
    output_path = sys.argv[1] if len(sys.argv) > 1 else "images/map/map_1626.png"
    generate_map_image(output_path)
