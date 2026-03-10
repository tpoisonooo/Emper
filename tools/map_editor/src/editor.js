/**
 * 地图编辑器核心类
 */

import { MapRenderer } from './renderer.js';

export class MapEditor {
  constructor() {
    this.canvas = document.getElementById('mapCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.renderer = new MapRenderer(this.canvas);
    
    // 地图数据
    this.nodes = [];
    this.connections = [];
    this.nextNodeId = 1;
    this.nextConnId = 1;
    
    // 状态
    this.currentTool = 'select';
    this.selectedNode = null;
    this.connectingNode = null;
    this.isDragging = false;
    this.dragNode = null;
    this.dragOffset = { x: 0, y: 0 };
    this.showGrid = true;
    
    // 视图
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.isPanning = false;
    this.panStart = { x: 0, y: 0 };
  }
  
  init() {
    this.setupEventListeners();
    this.render();
  }
  
  setupEventListeners() {
    // 鼠标事件
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
    this.canvas.addEventListener('wheel', (e) => this.onWheel(e));
    
    // 触摸事件（移动端）
    this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e));
    this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e));
    this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e));
    
    // 键盘事件
    document.addEventListener('keydown', (e) => this.onKeyDown(e));
  }
  
  // 坐标转换
  getMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - this.offsetX) / this.scale,
      y: (e.clientY - rect.top - this.offsetY) / this.scale
    };
  }
  
  // 查找点击的节点
  findNodeAt(pos) {
    const hitRadius = 15 / this.scale;
    for (const node of this.nodes) {
      const dx = node.x - pos.x;
      const dy = node.y - pos.y;
      if (dx * dx + dy * dy < hitRadius * hitRadius) {
        return node;
      }
    }
    return null;
  }
  
  // 鼠标按下
  onMouseDown(e) {
    const pos = this.getMousePos(e);
    
    // 检查是否点击了节点
    const clickedNode = this.findNodeAt(pos);
    
    if (this.currentTool === 'select') {
      if (clickedNode) {
        // 点击了节点：选择并准备拖拽节点
        this.selectedNode = clickedNode;
        this.isDragging = true;
        this.dragNode = clickedNode;
        this.dragOffset = { x: pos.x - clickedNode.x, y: pos.y - clickedNode.y };
        this.updateProperties();
      } else {
        // 点击空白处：开始平移画布
        this.isPanning = true;
        this.panStart = { x: e.clientX - this.offsetX, y: e.clientY - this.offsetY };
        this.canvas.style.cursor = 'grabbing';
        // 取消选择
        this.selectedNode = null;
        this.updateProperties();
      }
    } else if (['addCity', 'addFort', 'addPass', 'addOutpost'].includes(this.currentTool)) {
      if (clickedNode) {
        // 放置模式下点击节点：提示
        this.showHint('点击空白处放置新节点');
        setTimeout(() => this.hideHint(), 1500);
      } else {
        this.addNode(pos);
      }
    } else if (this.currentTool === 'connect') {
      if (clickedNode) {
        if (!this.connectingNode) {
          this.connectingNode = clickedNode;
          this.showHint(`已选择 ${clickedNode.name}，点击另一个节点连接`);
        } else if (this.connectingNode !== clickedNode) {
          this.addConnection(this.connectingNode, clickedNode);
          this.connectingNode = null;
          this.hideHint();
        }
      } else {
        // 点击空白处：平移
        this.isPanning = true;
        this.panStart = { x: e.clientX - this.offsetX, y: e.clientY - this.offsetY };
        this.canvas.style.cursor = 'grabbing';
      }
    } else if (this.currentTool === 'delete') {
      if (clickedNode) {
        this.deleteNode(clickedNode);
      }
    }
    
    this.render();
  }
  
  // 鼠标移动
  onMouseMove(e) {
    const pos = this.getMousePos(e);
    
    // 更新状态栏
    document.getElementById('mousePos').textContent = `${Math.round(pos.x)}, ${Math.round(pos.y)}`;
    
    // 平移画布
    if (this.isPanning) {
      this.offsetX = e.clientX - this.panStart.x;
      this.offsetY = e.clientY - this.panStart.y;
      this.render();
      return;
    }
    
    // 拖拽节点
    if (this.isDragging && this.dragNode) {
      this.dragNode.x = Math.max(0, Math.min(1000, pos.x - this.dragOffset.x));
      this.dragNode.y = Math.max(0, Math.min(800, pos.y - this.dragOffset.y));
      this.updateProperties();
      this.render();
      return;
    }
    
    // 鼠标悬停效果：改变光标
    const hoveredNode = this.findNodeAt(pos);
    if (hoveredNode) {
      this.canvas.style.cursor = this.currentTool === 'select' ? 'move' : 'pointer';
    } else if (!this.isPanning) {
      this.canvas.style.cursor = this.currentTool === 'select' ? 'grab' : 'crosshair';
    }
  }
  
  // 鼠标释放
  onMouseUp(e) {
    this.isDragging = false;
    this.dragNode = null;
    this.isPanning = false;
    
    // 恢复光标
    const pos = this.getMousePos(e);
    const hoveredNode = this.findNodeAt(pos);
    if (hoveredNode) {
      this.canvas.style.cursor = this.currentTool === 'select' ? 'move' : 'pointer';
    } else {
      this.canvas.style.cursor = this.currentTool === 'select' ? 'grab' : 'crosshair';
    }
  }
  
  // 滚轮缩放
  onWheel(e) {
    e.preventDefault();
    const zoomSpeed = 0.1;
    const delta = e.deltaY > 0 ? -zoomSpeed : zoomSpeed;
    const newScale = Math.max(0.5, Math.min(3, this.scale + delta));
    
    // 以鼠标为中心缩放
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    this.offsetX = mouseX - (mouseX - this.offsetX) * (newScale / this.scale);
    this.offsetY = mouseY - (mouseY - this.offsetY) * (newScale / this.scale);
    this.scale = newScale;
    
    this.render();
  }
  
  // 触摸事件
  onTouchStart(e) {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY,
        button: 0
      });
      this.onMouseDown(mouseEvent);
    }
  }
  
  onTouchMove(e) {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
      });
      this.onMouseMove(mouseEvent);
    }
  }
  
  onTouchEnd(e) {
    const mouseEvent = new MouseEvent('mouseup', {});
    this.onMouseUp(mouseEvent);
  }
  
  // 键盘事件
  onKeyDown(e) {
    if (e.key === 'Delete' && this.selectedNode) {
      this.deleteNode(this.selectedNode);
      this.render();
    }
  }
  
  // 添加节点
  addNode(pos) {
    const typeMap = {
      'addCity': 'city',
      'addFort': 'fort',
      'addPass': 'pass',
      'addOutpost': 'outpost'
    };
    
    const type = typeMap[this.currentTool];
    const typeNames = {
      'city': '城',
      'fort': '堡',
      'pass': '关',
      'outpost': '哨'
    };
    
    const node = {
      id: this.nextNodeId++,
      name: `新${typeNames[type]}${this.nextNodeId - 1}`,
      type: type,
      x: pos.x,
      y: pos.y,
      region: '未命名',
      faction: '大明'
    };
    
    this.nodes.push(node);
    this.selectedNode = node;
    this.updateProperties();
    this.updateStatus();
    this.render();
    
    // 切回选择工具
    this.setTool('select');
  }
  
  // 添加连接
  addConnection(from, to) {
    // 检查是否已存在
    const exists = this.connections.some(c => 
      (c.from === from.id && c.to === to.id) ||
      (c.from === to.id && c.to === from.id)
    );
    
    if (exists) {
      this.showHint('这两个节点已经连接');
      setTimeout(() => this.hideHint(), 2000);
      return;
    }
    
    // 计算距离
    const dx = from.x - to.x;
    const dy = from.y - to.y;
    const distance = Math.round(Math.sqrt(dx * dx + dy * dy) / 10);
    
    const conn = {
      id: this.nextConnId++,
      from: from.id,
      to: to.id,
      distance: Math.max(1, distance),
      terrain: 'plain',
      roadType: 'highway'
    };
    
    this.connections.push(conn);
    this.updateStatus();
    this.render();
  }
  
  // 删除节点
  deleteNode(node) {
    // 删除相关连接
    this.connections = this.connections.filter(c => c.from !== node.id && c.to !== node.id);
    // 删除节点
    this.nodes = this.nodes.filter(n => n.id !== node.id);
    
    if (this.selectedNode === node) {
      this.selectedNode = null;
      this.updateProperties();
    }
    
    this.updateStatus();
  }
  
  // 设置工具
  setTool(tool) {
    this.currentTool = tool;
    this.connectingNode = null;
    this.hideHint();
    
    // 更新按钮状态
    document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
    
    // 更新画布光标
    this.canvas.classList.toggle('placing', ['addCity', 'addFort', 'addPass', 'addOutpost'].includes(tool));
    
    // 更新状态栏
    const toolNames = {
      'select': '选择',
      'addCity': '添加城市',
      'addFort': '添加军堡',
      'addPass': '添加关隘',
      'addOutpost': '添加据点',
      'connect': '连接道路',
      'delete': '删除'
    };
    document.getElementById('currentTool').textContent = toolNames[tool] || tool;
  }
  
  // 更新属性面板
  updateProperties() {
    const panel = document.getElementById('nodeProperties');
    const noSelection = document.getElementById('noSelection');
    const editLocalMapBtn = document.getElementById('editLocalMapBtn');
    
    if (this.selectedNode) {
      panel.style.display = 'block';
      noSelection.style.display = 'none';
      
      // 启用编辑小地图按钮（仅城市）
      if (this.selectedNode.type === 'city') {
        editLocalMapBtn.disabled = false;
        editLocalMapBtn.querySelector('small').textContent = `编辑 ${this.selectedNode.name} 的小地图`;
      } else {
        editLocalMapBtn.disabled = true;
        editLocalMapBtn.querySelector('small').textContent = '仅城市可编辑小地图';
      }
      
      document.getElementById('nodeName').value = this.selectedNode.name;
      document.getElementById('nodeType').value = this.selectedNode.type;
      document.getElementById('nodeRegion').value = this.selectedNode.region;
      document.getElementById('nodeFaction').value = this.selectedNode.faction;
      document.getElementById('nodeX').value = Math.round(this.selectedNode.x);
      document.getElementById('nodeY').value = Math.round(this.selectedNode.y);
    } else {
      panel.style.display = 'none';
      noSelection.style.display = 'block';
      editLocalMapBtn.disabled = true;
      editLocalMapBtn.querySelector('small').textContent = '先选择一个城市';
    }
  }
  
  // 从表单更新节点
  updateNodeFromForm() {
    if (!this.selectedNode) return;
    
    this.selectedNode.name = document.getElementById('nodeName').value;
    this.selectedNode.type = document.getElementById('nodeType').value;
    this.selectedNode.region = document.getElementById('nodeRegion').value;
    this.selectedNode.faction = document.getElementById('nodeFaction').value;
    this.selectedNode.x = parseFloat(document.getElementById('nodeX').value);
    this.selectedNode.y = parseFloat(document.getElementById('nodeY').value);
    
    this.render();
  }
  
  // 更新状态栏
  updateStatus() {
    document.getElementById('nodeCount').textContent = this.nodes.length;
    document.getElementById('connCount').textContent = this.connections.length;
  }
  
  // 显示提示
  showHint(text) {
    const hint = document.getElementById('hint');
    hint.textContent = text;
    hint.classList.add('show');
  }
  
  hideHint() {
    document.getElementById('hint').classList.remove('show');
  }
  
  // 重置视图
  resetView() {
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.render();
  }
  
  // 切换网格
  toggleGrid() {
    this.showGrid = !this.showGrid;
    this.render();
  }
  
  // 渲染
  render() {
    this.renderer.render(this.nodes, this.connections, {
      scale: this.scale,
      offsetX: this.offsetX,
      offsetY: this.offsetY,
      showGrid: this.showGrid,
      selectedNode: this.selectedNode,
      connectingNode: this.connectingNode
    });
  }
  
  // 导出地图
  exportMap() {
    const data = {
      nodes: this.nodes,
      connections: this.connections,
      version: '1.0',
      exportTime: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `map_${new Date().getTime()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    this.showHint('地图已导出');
    setTimeout(() => this.hideHint(), 2000);
  }
  
  // 导入地图
  importMap(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        this.loadData(data);
        this.showHint('地图已导入');
      } catch (err) {
        this.showHint('导入失败：' + err.message);
      }
      setTimeout(() => this.hideHint(), 2000);
    };
    reader.readAsText(file);
    
    // 清空input
    event.target.value = '';
  }
  
  // 加载数据
  loadData(data) {
    this.nodes = data.nodes || [];
    this.connections = data.connections || [];
    
    // 更新ID计数器
    this.nextNodeId = Math.max(...this.nodes.map(n => n.id), 0) + 1;
    this.nextConnId = Math.max(...this.connections.map(c => c.id), 0) + 1;
    
    this.selectedNode = null;
    this.connectingNode = null;
    
    this.updateProperties();
    this.updateStatus();
    this.render();
  }
  
  // 加载默认1626年地图
  loadDefaultMap() {
    const defaultData = {
      nodes: [
        { id: 1, name: '沈阳', type: 'city', x: 820, y: 150, region: '辽东', faction: '后金' },
        { id: 2, name: '辽阳', type: 'city', x: 800, y: 180, region: '辽东', faction: '后金' },
        { id: 3, name: '广宁', type: 'fort', x: 750, y: 200, region: '辽东', faction: '大明' },
        { id: 4, name: '宁远', type: 'fort', x: 720, y: 240, region: '辽东', faction: '大明' },
        { id: 5, name: '山海关', type: 'pass', x: 680, y: 280, region: '蓟镇', faction: '大明' },
        { id: 6, name: '宣府', type: 'city', x: 520, y: 220, region: '宣大', faction: '大明' },
        { id: 7, name: '大同', type: 'city', x: 480, y: 260, region: '宣大', faction: '大明' },
        { id: 8, name: '张家口', type: 'pass', x: 500, y: 240, region: '宣大', faction: '大明' },
        { id: 9, name: '北京', type: 'city', x: 620, y: 300, region: '北直隶', faction: '大明' },
        { id: 10, name: '天津', type: 'city', x: 660, y: 320, region: '北直隶', faction: '大明' },
        { id: 11, name: '保定', type: 'city', x: 600, y: 340, region: '北直隶', faction: '大明' },
        { id: 12, name: '太原', type: 'city', x: 450, y: 340, region: '山西', faction: '大明' },
        { id: 13, name: '雁门关', type: 'pass', x: 460, y: 300, region: '山西', faction: '大明' },
        { id: 14, name: '西安', type: 'city', x: 320, y: 420, region: '陕西', faction: '大明' },
        { id: 15, name: '榆林', type: 'fort', x: 400, y: 300, region: '陕西', faction: '大明' },
        { id: 16, name: '开封', type: 'city', x: 540, y: 440, region: '河南', faction: '大明' },
        { id: 17, name: '洛阳', type: 'city', x: 480, y: 420, region: '河南', faction: '大明' },
        { id: 18, name: '济南', type: 'city', x: 640, y: 400, region: '山东', faction: '大明' },
        { id: 19, name: '居庸关', type: 'pass', x: 580, y: 260, region: '蓟镇', faction: '大明' },
        { id: 20, name: '真定', type: 'city', x: 560, y: 380, region: '北直隶', faction: '大明' }
      ],
      connections: [
        { id: 1, from: 5, to: 4, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 2, from: 4, to: 3, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 3, from: 3, to: 2, distance: 3, terrain: 'plain', roadType: 'path' },
        { id: 4, from: 2, to: 1, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 5, from: 9, to: 5, distance: 5, terrain: 'plain', roadType: 'highway' },
        { id: 6, from: 9, to: 19, distance: 3, terrain: 'mountain', roadType: 'highway' },
        { id: 7, from: 19, to: 6, distance: 2, terrain: 'mountain', roadType: 'highway' },
        { id: 8, from: 6, to: 8, distance: 1, terrain: 'plain', roadType: 'highway' },
        { id: 9, from: 6, to: 7, distance: 3, terrain: 'plain', roadType: 'highway' },
        { id: 10, from: 7, to: 13, distance: 2, terrain: 'mountain', roadType: 'path' },
        { id: 11, from: 13, to: 12, distance: 3, terrain: 'mountain', roadType: 'path' },
        { id: 12, from: 9, to: 11, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 13, from: 9, to: 10, distance: 1, terrain: 'plain', roadType: 'highway' },
        { id: 14, from: 11, to: 20, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 15, from: 20, to: 16, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 16, from: 16, to: 17, distance: 2, terrain: 'plain', roadType: 'highway' },
        { id: 17, from: 17, to: 14, distance: 3, terrain: 'mountain', roadType: 'path' },
        { id: 18, from: 14, to: 15, distance: 3, terrain: 'plain', roadType: 'highway' },
        { id: 19, from: 15, to: 7, distance: 4, terrain: 'mountain', roadType: 'path' },
        { id: 20, from: 10, to: 18, distance: 3, terrain: 'waterway', roadType: 'waterway' }
      ]
    };
    
    this.loadData(defaultData);
    this.showHint('已加载1626年默认地图');
    setTimeout(() => this.hideHint(), 2000);
  }
}
