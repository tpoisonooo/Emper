/**
 * 小地图编辑器 - Poly Bridge 风格低多边形
 */

export class LocalMapEditor {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // 当前编辑的城市
    this.cityId = null;
    this.cityName = '';
    
    // 小地图元素
    this.elements = [];
    this.selectedElement = null;
    
    // 视图状态
    this.offsetX = 0;
    this.offsetY = 0;
    this.scale = 1;
    
    // 交互状态
    this.isPanning = false;
    this.isDragging = false;
    this.dragElement = null;
    
    // 工具模式
    this.toolMode = 'select'; // select, add_main, add_village, add_farm, add_wood, add_mountain, add_refugee, add_bandit, delete
    
    // 河流绘制状态
    this.riverDrawing = false;
    this.riverStart = null;
    
    // 颜色配置 (Poly Bridge 风格柔和色彩)
    this.colors = {
      background: '#0a0a14',
      mainCity: '#e94560',      // 主城 - 鲜红
      village: '#f9a825',       // 村落 - 暖黄
      farm: '#66bb6a',          // 农田 - 草绿
      wood: '#8d6e63',          // 山林 - 棕褐
      mountain: '#795548',      // 山峰 - 深棕
      river: '#42a5f5',         // 河流 - 天蓝
      refugee: '#78909c',       // 流民营 - 灰蓝
      bandit: '#455a64',        // 强盗寨 - 深灰
      selected: '#fff'
    };
  }
  
  init(cityId, cityName, existingData = null) {
    this.cityId = cityId;
    this.cityName = cityName;
    document.getElementById('localMapCityName').textContent = cityName;
    
    if (existingData) {
      this.elements = existingData;
    } else {
      this.elements = [];
      // 默认添加主城
      this.addElement('main', '主城', 400, 300);
    }
    
    this.setupEventListeners();
    this.render();
  }
  
  setupEventListeners() {
    // 移除旧监听器
    const newCanvas = this.canvas.cloneNode(true);
    this.canvas.parentNode.replaceChild(newCanvas, this.canvas);
    this.canvas = newCanvas;
    this.ctx = this.canvas.getContext('2d');
    
    // 添加新监听器
    this.canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onMouseDown(e);
    });
    this.canvas.addEventListener('mousemove', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onMouseMove(e);
    });
    this.canvas.addEventListener('mouseup', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onMouseUp(e);
    });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onWheel(e);
    }, { passive: false });
    
    // 阻止上下文菜单
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }
  
  toLocal(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (x - rect.left - this.offsetX) / this.scale,
      y: (y - rect.top - this.offsetY) / this.scale
    };
  }
  
  findElementAt(x, y) {
    const local = this.toLocal(x, y);
    const hitRadius = 30;
    
    for (const elem of this.elements) {
      const dx = elem.x - local.x;
      const dy = elem.y - local.y;
      if (dx * dx + dy * dy < hitRadius * hitRadius) {
        return elem;
      }
    }
    return null;
  }
  
  onMouseDown(e) {
    const pos = this.toLocal(e.clientX, e.clientY);
    const clicked = this.findElementAt(e.clientX, e.clientY);
    
    if (this.riverDrawing) {
      // 河流绘制模式
      if (!this.riverStart) {
        // 第一次点击：起点
        this.riverStart = pos;
        showLocalHint('点击河流终点');
      } else {
        // 第二次点击：终点，生成河流
        this.addRiver(this.riverStart, pos);
        this.riverStart = null;
        this.riverDrawing = false;
        hideLocalHint();
        updateLocalToolButtons('select');
      }
      return;
    }
    
    if (this.toolMode === 'select') {
      if (clicked) {
        this.selectedElement = clicked;
        this.isDragging = true;
        this.dragElement = clicked;
      } else {
        this.isPanning = true;
        this.panStart = { x: e.clientX - this.offsetX, y: e.clientY - this.offsetY };
        this.selectedElement = null;
      }
    } else if (this.toolMode === 'delete') {
      if (clicked) {
        this.deleteElement(clicked);
      }
    } else if (this.toolMode.startsWith('add_')) {
      if (!clicked) {
        const type = this.toolMode.replace('add_', '');
        this.addElement(type, this.getDefaultName(type), pos.x, pos.y);
      }
    }
    
    this.render();
  }
  
  onMouseMove(e) {
    if (this.isPanning) {
      this.offsetX = e.clientX - this.panStart.x;
      this.offsetY = e.clientY - this.panStart.y;
      this.render();
    } else if (this.isDragging && this.dragElement) {
      const pos = this.toLocal(e.clientX, e.clientY);
      this.dragElement.x = Math.max(50, Math.min(750, pos.x));
      this.dragElement.y = Math.max(50, Math.min(550, pos.y));
      this.render();
    }
  }
  
  onMouseUp(e) {
    this.isPanning = false;
    this.isDragging = false;
    this.dragElement = null;
  }
  
  onWheel(e) {
    e.preventDefault();
    const zoomSpeed = 0.1;
    const delta = e.deltaY > 0 ? -zoomSpeed : zoomSpeed;
    this.scale = Math.max(0.5, Math.min(2, this.scale + delta));
    this.render();
  }
  
  addElement(type, name, x, y) {
    const element = {
      id: Date.now() + Math.random(),
      type: type,
      name: name,
      x: x,
      y: y,
      size: this.getDefaultSize(type)
    };
    this.elements.push(element);
    this.render();
    return element;
  }
  
  getDefaultName(type) {
    const names = {
      'main': '主城',
      'village': '村落',
      'farm': '农田',
      'wood': '山林',
      'mountain': '山峰',
      'river': '河流',
      'refugee': '流民营',
      'bandit': '强盗寨'
    };
    return names[type] || '未知';
  }
  
  setTool(tool) {
    this.toolMode = tool;
    this.riverDrawing = false;
    this.riverStart = null;
  }
  
  startRiverDrawing() {
    this.toolMode = 'select';
    this.riverDrawing = true;
    this.riverStart = null;
    showLocalHint('点击河流起点');
  }
  
  deleteElement(element) {
    const index = this.elements.indexOf(element);
    if (index > -1) {
      this.elements.splice(index, 1);
      if (this.selectedElement === element) {
        this.selectedElement = null;
      }
      this.render();
    }
  }
  
  addRiver(start, end) {
    // 生成弯曲的河流
    const cp1x = start.x + (end.x - start.x) * 0.3 + (Math.random() - 0.5) * 100;
    const cp1y = start.y + (end.y - start.y) * 0.3 + (Math.random() - 0.5) * 80;
    const cp2x = start.x + (end.x - start.x) * 0.7 + (Math.random() - 0.5) * 100;
    const cp2y = start.y + (end.y - start.y) * 0.7 + (Math.random() - 0.5) * 80;
    
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * mt * start.x + 
                3 * mt * mt * t * cp1x + 
                3 * mt * t * t * cp2x + 
                t * t * t * end.x;
      const y = mt * mt * mt * start.y + 
                3 * mt * mt * t * cp1y + 
                3 * mt * t * t * cp2y + 
                t * t * t * end.y;
      
      this.addElement('river', i === 0 ? '河流起点' : i === steps ? '河流终点' : '河流', x, y);
    }
  }
  
  getDefaultSize(type) {
    const sizes = {
      'main': 60,
      'village': 30,
      'farm': 40,
      'wood': 35,
      'mountain': 50,
      'river': 20,
      'refugee': 25,
      'bandit': 28
    };
    return sizes[type] || 30;
  }
  
  generateRandom() {
    // 清空现有元素（保留主城）
    this.elements = this.elements.filter(e => e.type === 'main');
    
    // 如果没有主城，添加一个
    if (this.elements.length === 0) {
      this.addElement('main', '主城', 400, 300);
    }
    
    const mainCity = this.elements[0];
    
    // 随机生成周边元素
    const elementTypes = ['village', 'village', 'farm', 'farm', 'farm', 'wood', 'wood', 'mountain'];
    
    for (const type of elementTypes) {
      // 在主城周围随机位置
      const angle = Math.random() * Math.PI * 2;
      const distance = 100 + Math.random() * 200;
      const x = mainCity.x + Math.cos(angle) * distance;
      const y = mainCity.y + Math.sin(angle) * distance;
      
      // 确保在画布内
      if (x > 50 && x < 750 && y > 50 && y < 550) {
        this.addElement(type, this.getDefaultName(type), x, y);
      }
    }
    
    // 随机添加河流
    if (Math.random() > 0.5) {
      this.generateRiver();
    }
    
    // 随机添加动态元素
    if (Math.random() > 0.7) {
      this.addElement('refugee', '流民营', 
        mainCity.x + (Math.random() - 0.5) * 300,
        mainCity.y + (Math.random() - 0.5) * 300
      );
    }
    
    this.render();
  }
  
  generateRiver() {
    // 生成弯曲的河流 - 使用连续的线段
    const startX = Math.random() < 0.5 ? 50 : 750;
    const startY = 100 + Math.random() * 400;
    const endX = startX === 50 ? 750 : 50;
    const endY = 100 + Math.random() * 400;
    
    // 创建河流控制点（贝塞尔曲线）
    const cp1x = startX + (endX - startX) * 0.3 + (Math.random() - 0.5) * 200;
    const cp1y = startY + (endY - startY) * 0.3 + (Math.random() - 0.5) * 150;
    const cp2x = startX + (endX - startX) * 0.7 + (Math.random() - 0.5) * 200;
    const cp2y = startY + (endY - startY) * 0.7 + (Math.random() - 0.5) * 150;
    
    // 沿贝塞尔曲线放置河流段
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // 三次贝塞尔曲线公式
      const mt = 1 - t;
      const x = mt * mt * mt * startX + 
                3 * mt * mt * t * cp1x + 
                3 * mt * t * t * cp2x + 
                t * t * t * endX;
      const y = mt * mt * mt * startY + 
                3 * mt * mt * t * cp1y + 
                3 * mt * t * t * cp2y + 
                t * t * t * endY;
      
      this.addElement('river', i === 0 ? '河流起点' : i === steps ? '河流终点' : '河流', x, y);
    }
  }
  
  clear() {
    this.elements = [];
    this.addElement('main', '主城', 400, 300);
    this.render();
  }
  
  getData() {
    return {
      cityId: this.cityId,
      cityName: this.cityName,
      elements: this.elements
    };
  }
  
  // Poly Bridge 风格渲染
  render() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    
    // 清空画布
    ctx.fillStyle = this.colors.background;
    ctx.fillRect(0, 0, width, height);
    
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    
    // 绘制网格
    this.drawGrid(ctx);
    
    // 先绘制河流连线
    this.drawRivers(ctx);
    
    // 绘制其他元素
    for (const elem of this.elements) {
      if (elem.type !== 'river') {
        this.drawElement(ctx, elem);
      }
    }
    
    ctx.restore();
  }
  
  drawGrid(ctx) {
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    
    const gridSize = 50;
    for (let x = 0; x <= 800; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 0; y <= 600; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(800, y);
      ctx.stroke();
    }
  }
  
  drawRivers(ctx) {
    // 获取所有河流元素并连线
    const rivers = this.elements.filter(e => e.type === 'river');
    if (rivers.length < 2) return;
    
    // 按顺序连接河流段
    ctx.strokeStyle = this.colors.river;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    ctx.beginPath();
    ctx.moveTo(rivers[0].x, rivers[0].y);
    
    for (let i = 1; i < rivers.length; i++) {
      ctx.lineTo(rivers[i].x, rivers[i].y);
    }
    ctx.stroke();
    
    // 绘制河流边缘（更细的白色线）
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rivers[0].x, rivers[0].y);
    for (let i = 1; i < rivers.length; i++) {
      ctx.lineTo(rivers[i].x, rivers[i].y);
    }
    ctx.stroke();
  }
  
  drawElement(ctx, elem) {
    const isSelected = this.selectedElement === elem;
    const color = this.colors[elem.type] || '#888';
    
    // 选中高亮
    if (isSelected) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.arc(elem.x, elem.y, elem.size + 10, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // 根据类型绘制低多边形形状
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    
    switch (elem.type) {
      case 'main':
        // 主城 - 多层六边形城堡
        this.drawMainCity(ctx, elem.x, elem.y, elem.size);
        break;
        
      case 'village':
        // 村落 - 三角形房屋
        this.drawTriangle(ctx, elem.x, elem.y, elem.size);
        break;
        
      case 'farm':
        // 农田 - 正方形
        ctx.fillRect(elem.x - elem.size/2, elem.y - elem.size/2, elem.size, elem.size);
        ctx.strokeRect(elem.x - elem.size/2, elem.y - elem.size/2, elem.size, elem.size);
        break;
        
      case 'wood':
        // 山林 - 多个小三角形组成
        this.drawWood(ctx, elem.x, elem.y, elem.size);
        break;
        
      case 'mountain':
        // 山峰 - 大三角形
        this.drawMountain(ctx, elem.x, elem.y, elem.size);
        break;
        
      case 'river':
        // 河流 - 不单独绘制，由 drawRivers 连线绘制
        // 只绘制一个小点表示位置（编辑时可见）
        ctx.fillStyle = this.colors.river;
        ctx.beginPath();
        ctx.arc(elem.x, elem.y, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
        
      case 'refugee':
        // 流民营 - 帐篷形状（三角形）
        ctx.fillStyle = this.colors.refugee;
        this.drawTriangle(ctx, elem.x, elem.y, elem.size);
        break;
        
      case 'bandit':
        // 强盗寨 - 尖顶形状
        ctx.fillStyle = this.colors.bandit;
        this.drawSpike(ctx, elem.x, elem.y, elem.size);
        break;
    }
    
    // 绘制名称
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(elem.name, elem.x, elem.y + elem.size + 5);
  }
  
  drawHexagon(ctx, x, y, size) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const px = x + size * Math.cos(angle);
      const py = y + size * Math.sin(angle);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  
  drawMainCity(ctx, x, y, size) {
    // 外层六边形（城墙）
    ctx.fillStyle = '#8d6e63';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    this.drawHexagon(ctx, x, y, size);
    
    // 内层六边形（内城）
    ctx.fillStyle = '#e94560';
    ctx.lineWidth = 2;
    this.drawHexagon(ctx, x, y, size * 0.6);
    
    // 中心圆点（城主府）
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  
  drawTriangle(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x - size, y + size / 2);
    ctx.lineTo(x + size, y + size / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  
  drawWood(ctx, x, y, size) {
    // 三个小三角形组成树林
    const offsets = [
      { x: 0, y: -size/3 },
      { x: -size/2, y: size/3 },
      { x: size/2, y: size/3 }
    ];
    
    for (const offset of offsets) {
      ctx.beginPath();
      ctx.moveTo(x + offset.x, y + offset.y - size/3);
      ctx.lineTo(x + offset.x - size/3, y + offset.y + size/3);
      ctx.lineTo(x + offset.x + size/3, y + offset.y + size/3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.stroke();
  }
  
  drawMountain(ctx, x, y, size) {
    // 大三角形山峰
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x - size * 0.8, y + size * 0.5);
    ctx.lineTo(x + size * 0.8, y + size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // 山顶积雪（白色小三角）
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x - size * 0.3, y - size * 0.3);
    ctx.lineTo(x + size * 0.3, y - size * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  
  drawSpike(ctx, x, y, size) {
    // 尖顶形状
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x - size * 0.6, y + size * 0.3);
    ctx.lineTo(x, y + size * 0.5);
    ctx.lineTo(x + size * 0.6, y + size * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
