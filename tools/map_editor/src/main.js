/**
 * 明末地图编辑器 - 主程序
 */

import { MapEditor } from './editor.js';
import { LocalMapEditor } from './local_map.js';

// 全局编辑器实例
window.editor = new MapEditor();
window.localMapEditor = null;

// 工具函数
window.setTool = (tool) => window.editor.setTool(tool);
window.resetView = () => window.editor.resetView();
window.toggleGrid = () => window.editor.toggleGrid();
window.updateNode = () => window.editor.updateNodeFromForm();
window.exportMap = () => window.editor.exportMap();
window.importMap = (event) => window.editor.importMap(event);
window.loadDefault = () => window.editor.loadDefaultMap();

// 小地图功能
window.editLocalMap = () => {
  const selectedNode = window.editor.selectedNode;
  if (!selectedNode) {
    showHint('请先在大地图上选择一个城市');
    return;
  }
  
  if (selectedNode.type !== 'city') {
    showHint('小地图编辑仅适用于城市');
    return;
  }
  
  // 显示小地图覆盖层
  document.getElementById('localMapOverlay').classList.add('active');
  
  // 初始化小地图编辑器
  const canvas = document.getElementById('localMapCanvas');
  window.localMapEditor = new LocalMapEditor(canvas);
  window.localMapEditor.init(selectedNode.id, selectedNode.name);
};

window.closeLocalMap = () => {
  document.getElementById('localMapOverlay').classList.remove('active');
  window.localMapEditor = null;
};

window.generateRandomLocalMap = () => {
  if (window.localMapEditor) {
    window.localMapEditor.generateRandom();
  }
};

window.clearLocalMap = () => {
  if (window.localMapEditor) {
    window.localMapEditor.clear();
  }
};

window.saveLocalMap = () => {
  if (window.localMapEditor) {
    const data = window.localMapEditor.getData();
    console.log('保存小地图数据:', data);
    showLocalHint('小地图已保存');
    setTimeout(() => hideLocalHint(), 2000);
  }
};

// 小地图工具
window.setLocalTool = (tool) => {
  if (window.localMapEditor) {
    window.localMapEditor.setTool(tool);
    updateLocalToolButtons(tool);
  }
};

window.startRiverDrawing = () => {
  if (window.localMapEditor) {
    window.localMapEditor.startRiverDrawing();
    updateLocalToolButtons('river');
  }
};

// 小地图工具栏切换
let localToolbarCollapsed = false;

window.toggleLocalToolbar = () => {
  const toolbar = document.getElementById('localToolbar');
  localToolbarCollapsed = !localToolbarCollapsed;
  toolbar.classList.toggle('collapsed', localToolbarCollapsed);
};

function updateLocalToolButtons(activeTool) {
  const tools = ['select', 'delete', 'main', 'village', 'farm', 'wood', 'mountain', 'river', 'refugee', 'bandit'];
  tools.forEach(tool => {
    const btn = document.getElementById(`btn-local-${tool}`);
    if (btn) {
      btn.classList.toggle('active', tool === activeTool);
    }
  });
}

function showLocalHint(text) {
  const hint = document.getElementById('localHint');
  hint.textContent = text;
  hint.classList.add('show');
}

function hideLocalHint() {
  document.getElementById('localHint').classList.remove('show');
}

// 辅助函数
function showHint(text) {
  const hint = document.getElementById('hint');
  hint.textContent = text;
  hint.classList.add('show');
}

function hideHint() {
  document.getElementById('hint').classList.remove('show');
}

// 初始化
window.addEventListener('DOMContentLoaded', () => {
  window.editor.init();
  window.editor.loadDefaultMap();
});
