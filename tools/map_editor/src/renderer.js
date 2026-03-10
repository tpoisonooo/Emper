/**
 * Mini Metro 风格地图渲染器
 * 
 * 特点：
 * - 极简几何形状
 * - 清晰线条
 * - 鲜明色彩
 * - 无纹理，纯矢量
 */

export class MapRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Mini Metro 风格配色
    this.colors = {
      background: '#1a1a2e',
      grid: '#16213e',
      lineDefault: '#888888',
      
      // 势力颜色（鲜明）
      factions: {
        '大明': '#e94560',  // 鲜红
        '后金': '#16c79a',  // 青绿
        '义军': '#f9a825',  // 明黄
        '蒙古': '#7c4dff'   // 紫蓝
      },
      
      // 节点颜色
      nodeStroke: '#ffffff',
      nodeFill: '#1a1a2e',
      
      // 文字
      text: '#eeeeee',
      textDim: '#888888'
    };
    
    // 节点形状配置
    this.nodeShapes = {
      city: { type: 'circle', radius: 12, strokeWidth: 3 },
      fort: { type: 'square', size: 20, strokeWidth: 3 },
      pass: { type: 'triangle', size: 14, strokeWidth: 3 },
      outpost: { type: 'diamond', size: 14, strokeWidth: 2 }
    };
  }
  
  render(nodes, connections, options = {}) {
    const {
      scale = 1,
      offsetX = 0,
      offsetY = 0,
      showGrid = true,
      selectedNode = null,
      connectingNode = null
    } = options;
    
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    
    // 清空画布
    ctx.fillStyle = this.colors.background;
    ctx.fillRect(0, 0, width, height);
    
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    
    // 绘制网格
    if (showGrid) {
      this.drawGrid(ctx, width, height);
    }
    
    // 绘制大明边界
    this.drawBoundary(ctx);
    
    // 绘制河流（装饰性）
    this.drawRivers(ctx);
    
    // 绘制道路
    this.drawConnections(ctx, connections, nodes);
    
    // 绘制节点
    this.drawNodes(ctx, nodes, selectedNode, connectingNode);
    
    ctx.restore();
  }
  
  drawGrid(ctx, width, height) {
    ctx.strokeStyle = this.colors.grid;
    ctx.lineWidth = 1;
    
    const gridSize = 50;
    
    // 垂直线
    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    // 水平线
    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    
    // 坐标标签（Mini Metro 风格小字）
    ctx.fillStyle = this.colors.grid;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    
    for (let x = 0; x <= width; x += 100) {
      ctx.fillText(x.toString(), x + 2, 2);
    }
    for (let y = 0; y <= height; y += 100) {
      if (y > 0) ctx.fillText(y.toString(), 2, y + 2);
    }
  }
  
  drawRivers(ctx) {
    // Mini Metro 风格：简单的曲线表示河流
    ctx.strokeStyle = '#1a3a5c';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    
    // 黄河（大致走向）
    ctx.beginPath();
    ctx.moveTo(300, 500);
    ctx.bezierCurveTo(400, 480, 500, 520, 600, 450);
    ctx.bezierCurveTo(650, 420, 700, 400, 750, 380);
    ctx.stroke();
    
    // 长江（大致走向）
    ctx.beginPath();
    ctx.moveTo(350, 800);
    ctx.bezierCurveTo(450, 750, 550, 700, 650, 650);
    ctx.bezierCurveTo(750, 600, 850, 580, 950, 550);
    ctx.stroke();
  }
  
  drawBoundary(ctx) {
    // 大明疆域边界（1626年）
    // 使用虚线表示边界
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    
    // 大明核心疆域轮廓（简化版）
    ctx.beginPath();
    
    // 从辽东开始（山海关外已失）
    ctx.moveTo(680, 280);  // 山海关
    
    // 向西北到宣大
    ctx.lineTo(580, 260);  // 居庸关
    ctx.lineTo(520, 220);  // 宣府
    ctx.lineTo(480, 260);  // 大同
    ctx.lineTo(460, 300);  // 雁门关
    ctx.lineTo(450, 340);  // 太原
    
    // 向西到陕西
    ctx.lineTo(400, 300);  // 榆林
    ctx.lineTo(380, 360);  // 延安
    ctx.lineTo(320, 420);  // 西安
    
    // 向东南到河南
    ctx.lineTo(480, 420);  // 洛阳
    ctx.lineTo(540, 440);  // 开封
    
    // 向东到山东
    ctx.lineTo(640, 400);  // 济南
    ctx.lineTo(660, 320);  // 天津
    
    // 回到山海关
    ctx.lineTo(680, 280);
    
    ctx.stroke();
    ctx.setLineDash([]);
    
    // 填充半透明区域
    ctx.fillStyle = 'rgba(233, 69, 96, 0.05)';
    ctx.fill();
    
    // 边界标签
    ctx.fillStyle = '#666';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    
    // 长城防线标签
    ctx.fillText('长城防线', 500, 240);
    
    // 标注外部势力
    ctx.fillStyle = '#44ff44';
    ctx.fillText('后金', 800, 150);
    
    ctx.fillStyle = '#4444ff';
    ctx.fillText('蒙古', 350, 200);
  }
  
  drawConnections(ctx, connections, nodes) {
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    for (const conn of connections) {
      const from = nodeMap.get(conn.from);
      const to = nodeMap.get(conn.to);
      if (!from || !to) continue;
      
      // 如果两端势力相同，用该势力颜色
      // 如果不同，用灰色表示争议/边界道路
      let color;
      if (from.faction === to.faction) {
        color = this.colors.factions[from.faction] || this.colors.lineDefault;
      } else {
        color = '#666666'; // 不同势力的边界道路用灰色
      }
      
      ctx.strokeStyle = color;
      
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      
      // 绘制方向指示（小圆点）
      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(midX, midY, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  drawNodes(ctx, nodes, selectedNode, connectingNode) {
    for (const node of nodes) {
      const isSelected = selectedNode === node;
      const isConnecting = connectingNode === node;
      const shape = this.nodeShapes[node.type];
      const factionColor = this.colors.factions[node.faction] || '#888';
      
      // 选中/连接高亮（Mini Metro 风格：外圈光环）
      if (isSelected || isConnecting) {
        ctx.fillStyle = isConnecting ? '#ffff00' : '#ffffff';
        ctx.beginPath();
        const glowRadius = (shape.radius || shape.size / 2) + 6;
        ctx.arc(node.x, node.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // 绘制节点形状
      ctx.strokeStyle = factionColor;
      ctx.fillStyle = this.colors.nodeFill;
      ctx.lineWidth = shape.strokeWidth;
      
      switch (shape.type) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(node.x, node.y, shape.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          
          // 内部小圆点（Mini Metro 风格）
          ctx.fillStyle = factionColor;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 4, 0, Math.PI * 2);
          ctx.fill();
          break;
          
        case 'square':
          const halfSize = shape.size / 2;
          ctx.fillRect(node.x - halfSize, node.y - halfSize, shape.size, shape.size);
          ctx.strokeRect(node.x - halfSize, node.y - halfSize, shape.size, shape.size);
          
          // 内部小方块
          ctx.fillStyle = factionColor;
          ctx.fillRect(node.x - 4, node.y - 4, 8, 8);
          break;
          
        case 'triangle':
          ctx.beginPath();
          ctx.moveTo(node.x, node.y - shape.size);
          ctx.lineTo(node.x - shape.size, node.y + shape.size / 2);
          ctx.lineTo(node.x + shape.size, node.y + shape.size / 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          
          // 内部小三角
          ctx.fillStyle = factionColor;
          ctx.beginPath();
          ctx.moveTo(node.x, node.y - 3);
          ctx.lineTo(node.x - 3, node.y + 3);
          ctx.lineTo(node.x + 3, node.y + 3);
          ctx.closePath();
          ctx.fill();
          break;
          
        case 'diamond':
          ctx.beginPath();
          ctx.moveTo(node.x, node.y - shape.size);
          ctx.lineTo(node.x + shape.size, node.y);
          ctx.lineTo(node.x, node.y + shape.size);
          ctx.lineTo(node.x - shape.size, node.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          
          // 内部小菱形
          ctx.fillStyle = factionColor;
          ctx.beginPath();
          ctx.moveTo(node.x, node.y - 3);
          ctx.lineTo(node.x + 3, node.y);
          ctx.lineTo(node.x, node.y + 3);
          ctx.lineTo(node.x - 3, node.y);
          ctx.closePath();
          ctx.fill();
          break;
      }
      
      // 绘制名称（Mini Metro 风格：简洁无衬线字体）
      ctx.fillStyle = this.colors.text;
      ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      
      const labelOffset = (shape.radius || shape.size / 2) + 12;
      ctx.fillText(node.name, node.x, node.y + labelOffset);
      
      // 类型小标签（可选）
      ctx.fillStyle = this.colors.textDim;
      ctx.font = '9px sans-serif';
      ctx.fillText(node.type, node.x, node.y + labelOffset + 14);
    }
  }
}
