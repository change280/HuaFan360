import { TOUR_NODES, NODE_MAP } from '../data/tourData.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

export class Minimap {
  constructor(container, onSelectNode) {
    this.container = container;
    this.onSelectNode = onSelectNode;
    this.activeId = null;
    this.nodeElements = new Map();
    this._render();
  }

  _render() {
    const svg = el(
      'svg',
      {
        viewBox: '0 0 420 250',
        class: 'minimap-svg',
        role: 'img',
        'aria-label': '華梵禮儀會館十樓平面導覽圖',
      },
      this.container
    );

    const defs = el('defs', {}, svg);
    const fovGrad = el(
      'radialGradient',
      { id: 'fov-cone-grad', cx: '50%', cy: '50%', r: '50%' },
      defs
    );
    el('stop', { offset: '0%', 'stop-color': '#cba471', 'stop-opacity': '0.58' }, fovGrad);
    el('stop', { offset: '100%', 'stop-color': '#cba471', 'stop-opacity': '0.02' }, fovGrad);

    // Architectural schematic outlines of 10F
    const archGroup = el('g', { class: 'minimap-arch' }, svg);

    // Outer perimeter shell
    el(
      'rect',
      { x: 14, y: 14, width: 392, height: 222, rx: 16, class: 'map-shell' },
      archGroup
    );

    // Room zones (only numbered rooms show labels)
    const rooms = [
      // 1007 Grand Hall (West)
      { x: 20, y: 52, w: 62, h: 122, rx: 8, label: '1007', lx: 51, ly: 82, cls: 'map-room-hall' },
      // 1006 Niche Bay
      { x: 138, y: 20, w: 68, h: 86, rx: 10, label: '1006', lx: 172, ly: 72, cls: 'map-room-niche' },
      // 1005 Niche Bay
      { x: 212, y: 20, w: 50, h: 86, rx: 10, label: '1005', lx: 237, ly: 72, cls: 'map-room-niche' },
      // 1004 Niche Bay (Separate room)
      { x: 268, y: 20, w: 38, h: 60, rx: 7, label: '1004', lx: 287, ly: 66, cls: 'map-room-niche' },
      // 1003 Niche Bay (Separate room)
      { x: 312, y: 20, w: 38, h: 60, rx: 7, label: '1003', lx: 331, ly: 66, cls: 'map-room-niche' },
      // 1002 Private Hall (NE)
      { x: 356, y: 20, w: 44, h: 86, rx: 8, label: '1002', lx: 378, ly: 96, cls: 'map-room-hall' },
      // Pantry
      { x: 302, y: 84, w: 48, h: 28, rx: 5, label: '', lx: 326, ly: 108, cls: 'map-room-public' },
      // Main Public Hall Spine
      { x: 86, y: 114, w: 212, h: 64, rx: 10, label: '', lx: 196, ly: 128, cls: 'map-room-public' },
      // Elevator Lobby / Marble Sofa
      { x: 302, y: 114, w: 50, h: 64, rx: 8, label: '', lx: 327, ly: 168, cls: 'map-room-public' },
      // 1009 Niche Bay (South-West)
      { x: 146, y: 184, w: 74, h: 46, rx: 8, label: '1009', lx: 184, ly: 202, cls: 'map-room-niche' },
      // 1010 Niche Bay (South-East)
      { x: 228, y: 184, w: 76, h: 46, rx: 8, label: '1010', lx: 266, ly: 202, cls: 'map-room-niche' },
    ];

    for (const r of rooms) {
      el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, rx: r.rx, class: r.cls }, archGroup);
      if (r.label) {
        const t = el('text', { x: r.lx, y: r.ly, class: 'map-room-label' }, archGroup);
        t.textContent = r.label;
      }
    }

    // Scenic window highlight strips along North perimeter
    el('line', { x1: 150, y1: 19, x2: 198, y2: 19, class: 'map-window' }, archGroup);
    el('line', { x1: 226, y1: 19, x2: 268, y2: 19, class: 'map-window' }, archGroup);
    el('line', { x1: 290, y1: 19, x2: 338, y2: 19, class: 'map-window' }, archGroup);
    el('line', { x1: 358, y1: 19, x2: 394, y2: 19, class: 'map-window' }, archGroup);
    el('line', { x1: 19, y1: 68, x2: 19, y2: 144, class: 'map-window' }, archGroup);

    // Walkable connection edges
    const edgeGroup = el('g', { class: 'minimap-edges' }, svg);
    const drawn = new Set();
    for (const node of TOUR_NODES) {
      for (const link of node.links || []) {
        const target = NODE_MAP[link.to];
        if (!target) continue;
        const key = [node.id, target.id].sort().join('--');
        if (drawn.has(key)) continue;
        drawn.add(key);
        el(
          'line',
          {
            x1: node.mapPos.x,
            y1: node.mapPos.y,
            x2: target.mapPos.x,
            y2: target.mapPos.y,
            class: 'map-edge',
          },
          edgeGroup
        );
      }
    }

    // Live rotating FOV radar cone
    this.fovGroup = el('g', { class: 'minimap-fov' }, svg);
    this.fovPath = el('path', { fill: 'url(#fov-cone-grad)', d: '' }, this.fovGroup);

    // Clickable node dots
    const dotGroup = el('g', { class: 'minimap-nodes' }, svg);
    for (const node of TOUR_NODES) {
      const g = el('g', { class: 'map-node', 'data-id': node.id, tabindex: '0', role: 'button' }, dotGroup);
      if (node.name) {
        const title = el('title', {}, g);
        title.textContent = node.name;
      }

      // Invisible hit target for easy tapping
      el('circle', { cx: node.mapPos.x, cy: node.mapPos.y, r: 10, fill: 'transparent' }, g);
      // Outer pulse ring (shown when active)
      el('circle', { cx: node.mapPos.x, cy: node.mapPos.y, r: 8.5, class: 'map-node-ring' }, g);
      // Core dot
      el('circle', { cx: node.mapPos.x, cy: node.mapPos.y, r: 4.2, class: 'map-node-dot' }, g);

      g.addEventListener('click', () => this.onSelectNode(node.id));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.onSelectNode(node.id);
        }
      });

      this.nodeElements.set(node.id, g);
    }
  }

  setActiveNode(nodeId) {
    if (this.activeId && this.nodeElements.has(this.activeId)) {
      this.nodeElements.get(this.activeId).classList.remove('is-active');
    }
    this.activeId = nodeId;
    const activeEl = this.nodeElements.get(nodeId);
    if (activeEl) {
      activeEl.classList.add('is-active');
    }
  }

  updateFov(nodeId, worldHeadingDeg, fovDeg) {
    const node = NODE_MAP[nodeId];
    if (!node) return;
    const { x, y } = node.mapPos;
    const radius = 38;
    const halfSpread = ((fovDeg || 74) * 0.52 * Math.PI) / 180;
    // worldHeadingDeg: 0° = North (SVG -Y), 90° = East (SVG +X)
    const centerRad = ((worldHeadingDeg - 90) * Math.PI) / 180;
    const a1 = centerRad - halfSpread;
    const a2 = centerRad + halfSpread;
    const x1 = x + Math.cos(a1) * radius;
    const y1 = y + Math.sin(a1) * radius;
    const x2 = x + Math.cos(a2) * radius;
    const y2 = y + Math.sin(a2) * radius;
    this.fovPath.setAttribute(
      'd',
      `M ${x} ${y} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`
    );
  }
}
