import { TOUR_NODES, NODE_MAP, ZONES, getPanoUrls } from './data/tourData.js';
import { StreetViewEngine } from './engine/StreetViewEngine.js';
import { Minimap } from './ui/Minimap.js';

// DOM references
const viewerEl = document.getElementById('viewer');
const navLabelsEl = document.getElementById('nav-labels');
const loadingEl = document.getElementById('loading-overlay');
const sceneTitleEl = document.getElementById('scene-title');
const sceneDescEl = document.getElementById('scene-desc');
const btnInfoToggle = document.getElementById('btn-info-toggle');
const minimapWidget = document.getElementById('minimap-widget');
const minimapBody = document.getElementById('minimap-body');
const minimapStatus = document.getElementById('minimap-status');
const btnMinimapSize = document.getElementById('btn-minimap-size');
const btnMinimapCollapse = document.getElementById('btn-minimap-collapse');
const btnMinimapOpen = document.getElementById('btn-minimap-open');
const variantBar = document.getElementById('variant-bar');
const variantButtonsEl = document.getElementById('variant-buttons');
const compassNeedle = document.getElementById('compass-needle');
const btnCompass = document.getElementById('btn-compass');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const btnAutoRotate = document.getElementById('btn-autorotate');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnScenes = document.getElementById('btn-scenes');
const btnShare = document.getElementById('btn-share');
const btnHelp = document.getElementById('btn-help');
const drawerBackdrop = document.getElementById('scene-drawer-backdrop');
const btnDrawerClose = document.getElementById('btn-drawer-close');
const zoneTabsEl = document.getElementById('zone-tabs');
const sceneGridEl = document.getElementById('scene-grid');
const helpBackdrop = document.getElementById('help-backdrop');
const btnHelpClose = document.getElementById('btn-help-close');
const walkHintEl = document.getElementById('walk-hint');
const toastEl = document.getElementById('toast');

let activeZoneFilter = 'all';
let lastHashSyncedAt = 0;
let lastHashString = '';
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
}

function parseHashState() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return {};
  const params = new URLSearchParams(hash);
  const nodeId = params.get('s');
  const yaw = params.has('y') ? Number(params.get('y')) : undefined;
  const pitch = params.has('p') ? Number(params.get('p')) : undefined;
  const fov = params.has('f') ? Number(params.get('f')) : undefined;
  return {
    nodeId: nodeId && NODE_MAP[nodeId] ? nodeId : 'lobby',
    yaw: Number.isFinite(yaw) ? yaw : undefined,
    pitch: Number.isFinite(pitch) ? pitch : undefined,
    fov: Number.isFinite(fov) ? fov : undefined,
  };
}

function syncHash(viewState, force = false) {
  const next = `#s=${encodeURIComponent(viewState.nodeId)}&y=${viewState.yaw}&p=${viewState.pitch}&f=${viewState.fov}`;
  if (next === lastHashString) return;
  const now = performance.now();
  if (!force && now - lastHashSyncedAt < 350) return;
  lastHashSyncedAt = now;
  lastHashString = next;
  if (window.location.hash !== next) {
    history.replaceState(null, '', next);
  }
}

// Initialize Minimap
const minimap = new Minimap(minimapBody, (nodeId) => {
  engine.goTo(nodeId, { mode: 'teleport' });
});

// Initialize Street View Engine
const engine = new StreetViewEngine(viewerEl, navLabelsEl, {
  onLoadingChange(isLoading) {
    loadingEl.classList.toggle('is-hidden', !isLoading);
  },
  onNodeChange(node, variantId) {
    sceneTitleEl.textContent = node.name;
    sceneDescEl.textContent = node.description;
    minimap.setActiveNode(node.id);
    minimapStatus.textContent = `目前位置：${node.shortName}`;
    renderVariantBar(node, variantId);
    renderSceneGrid();
    syncHash(engine.getViewState(), true);
  },
  onViewChange(state) {
    // Update compass rose needle (rotates opposite world heading so North points up)
    compassNeedle.style.transform = `rotate(${(-state.worldHeading).toFixed(1)}deg)`;
    minimap.updateFov(state.nodeId, state.worldHeading, state.fov);
    syncHash(state, false);
  },
  onAutoRotateChange(enabled) {
    btnAutoRotate.classList.toggle('is-active', enabled);
    btnAutoRotate.setAttribute('aria-pressed', String(enabled));
  },
});

function renderVariantBar(node, activeVariantId) {
  if (!node.variants || node.variants.length <= 1) {
    variantBar.classList.add('is-hidden');
    return;
  }
  walkHintEl.classList.add('is-faded');
  variantBar.classList.remove('is-hidden');
  const labelEl = variantBar.querySelector('.variant-label');
  if (labelEl) labelEl.textContent = node.variantLabel || '空間氛圍';
  variantButtonsEl.innerHTML = '';
  for (const v of node.variants) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `variant-btn ${v.id === activeVariantId ? 'is-active' : ''}`;
    btn.textContent = v.label;
    btn.addEventListener('click', () => {
      engine.switchVariant(v.id);
      for (const child of variantButtonsEl.children) {
        child.classList.remove('is-active');
      }
      btn.classList.add('is-active');
    });
    variantButtonsEl.appendChild(btn);
  }
}

function renderZoneTabs() {
  zoneTabsEl.innerHTML = '';
  for (const z of ZONES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.className = `zone-tab ${z.id === activeZoneFilter ? 'is-active' : ''}`;
    btn.textContent = z.label;
    btn.addEventListener('click', () => {
      activeZoneFilter = z.id;
      renderZoneTabs();
      renderSceneGrid();
    });
    zoneTabsEl.appendChild(btn);
  }
}

function renderSceneGrid() {
  sceneGridEl.innerHTML = '';
  const filtered =
    activeZoneFilter === 'all'
      ? TOUR_NODES
      : TOUR_NODES.filter((n) => n.zone === activeZoneFilter);

  for (const node of filtered) {
    const isCurrent = node.id === engine.currentNodeId;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `scene-card ${isCurrent ? 'is-current' : ''}`;
    const urls = getPanoUrls(node.pano);
    card.innerHTML = `
      <img class="scene-card-thumb" src="${urls.thumb}" onerror="this.onerror=null;this.src='${urls.high}'" alt="${node.name}" loading="lazy" />
      ${isCurrent ? '<span class="scene-card-badge">目前所在</span>' : ''}
      <div class="scene-card-body">
        <h3 class="scene-card-title">${node.name}</h3>
        <p class="scene-card-desc">${node.description}</p>
      </div>
    `;
    card.addEventListener('click', () => {
      drawerBackdrop.classList.add('is-hidden');
      engine.goTo(node.id, { mode: 'teleport' });
    });
    sceneGridEl.appendChild(card);
  }
}

// HUD Event Listeners
btnInfoToggle.addEventListener('click', () => {
  const collapsed = sceneDescEl.classList.toggle('is-collapsed');
  btnInfoToggle.classList.toggle('is-open', !collapsed);
});

btnMinimapSize.addEventListener('click', () => {
  minimapWidget.classList.toggle('is-expanded');
});

btnMinimapCollapse.addEventListener('click', () => {
  minimapWidget.classList.add('is-hidden');
  btnMinimapOpen.classList.remove('is-hidden');
});

btnMinimapOpen.addEventListener('click', () => {
  minimapWidget.classList.remove('is-hidden');
  btnMinimapOpen.classList.add('is-hidden');
});

btnCompass.addEventListener('click', () => engine.resetNorth());
btnZoomIn.addEventListener('click', () => engine.zoomBy(-10));
btnZoomOut.addEventListener('click', () => engine.zoomBy(10));
btnAutoRotate.addEventListener('click', () => engine.setAutoRotate(!engine.autoRotate));

btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

btnScenes.addEventListener('click', () => {
  renderZoneTabs();
  renderSceneGrid();
  drawerBackdrop.classList.remove('is-hidden');
});

btnDrawerClose.addEventListener('click', () => drawerBackdrop.classList.add('is-hidden'));
drawerBackdrop.addEventListener('click', (e) => {
  if (e.target === drawerBackdrop) drawerBackdrop.classList.add('is-hidden');
});

btnHelp.addEventListener('click', () => helpBackdrop.classList.remove('is-hidden'));
btnHelpClose.addEventListener('click', () => helpBackdrop.classList.add('is-hidden'));
helpBackdrop.addEventListener('click', (e) => {
  if (e.target === helpBackdrop) helpBackdrop.classList.add('is-hidden');
});

btnShare.addEventListener('click', async () => {
  syncHash(engine.getViewState(), true);
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast('已複製目前視角連結');
  } catch {
    showToast('請複製網址列連結分享此視角');
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    drawerBackdrop.classList.add('is-hidden');
    helpBackdrop.classList.add('is-hidden');
  }
});

// Fade out bottom hint after first pointer interaction
viewerEl.addEventListener(
  'pointerdown',
  () => {
    walkHintEl.classList.add('is-faded');
  },
  { once: true }
);

// Collapse minimap by default on small mobile screens for maximum viewport
if (window.innerWidth <= 640) {
  minimapWidget.classList.add('is-hidden');
  btnMinimapOpen.classList.remove('is-hidden');
}

// Start Tour
const badgeCountEl = document.getElementById('badge-count');
if (badgeCountEl) badgeCountEl.textContent = String(TOUR_NODES.length);
const initial = parseHashState();
engine.loadInitial(initial.nodeId || 'lobby', initial);
