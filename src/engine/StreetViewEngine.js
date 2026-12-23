import * as THREE from 'three';
import { NODE_MAP, PANO_LEVEL, getPanoUrls } from '../data/tourData.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const FLOOR_Y = -1.65;

export function normalizeDeg(deg) {
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

export function angleDiffDeg(a, b) {
  return normalizeDeg(a - b);
}

function yawPitchToVec3(yawDeg, pitchDeg, radius = 1) {
  const yRad = yawDeg * DEG2RAD;
  const pRad = pitchDeg * DEG2RAD;
  const cosP = Math.cos(pRad);
  return new THREE.Vector3(
    -Math.cos(yRad) * cosP * radius,
    Math.sin(pRad) * radius,
    -Math.sin(yRad) * cosP * radius
  );
}

function vec3ToYawPitch(vec) {
  const v = vec.clone().normalize();
  return {
    yaw: Math.atan2(-v.z, -v.x) * RAD2DEG,
    pitch: Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)) * RAD2DEG,
  };
}

function createChevronTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // Soft outer glow disc
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
  grad.addColorStop(0, 'rgba(255, 252, 246, 0.34)');
  grad.addColorStop(0.62, 'rgba(203, 164, 113, 0.20)');
  grad.addColorStop(1, 'rgba(203, 164, 113, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  // Translucent dark-glass ring for high contrast on bright marble floors
  ctx.fillStyle = 'rgba(16, 18, 17, 0.56)';
  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.fill();

  // Crisp ivory/gold border ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Forward chevron arrow (pointing UP in canvas = forward along walkway)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(86, 144);
  ctx.lineTo(128, 98);
  ctx.lineTo(170, 144);
  ctx.stroke();

  // Secondary subtle inner chevron
  ctx.strokeStyle = 'rgba(203, 164, 113, 0.95)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(100, 166);
  ctx.lineTo(128, 136);
  ctx.lineTo(156, 166);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createFloorCursorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Outer soft halo
  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 120);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  // Crisp Street View-style ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dot
  ctx.fillStyle = 'rgba(203, 164, 113, 0.92)';
  ctx.beginPath();
  ctx.arc(128, 128, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export class StreetViewEngine {
  constructor(container, labelLayer, callbacks = {}) {
    this.container = container;
    this.labelLayer = labelLayer;
    this.callbacks = callbacks;

    // Camera state (in current node's image coordinates)
    this.yaw = 0;
    this.pitch = 0;
    this.fov = 74;
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.targetFov = 74;
    this.minFov = 22;
    this.maxFov = 95;

    // Interaction state
    this.isDragging = false;
    this.dragMoved = false;
    this.pointerDownPos = { x: 0, y: 0 };
    this.lastPointer = { x: 0, y: 0 };
    this.activePointers = new Map();
    this.lastPinchDist = 0;
    this.autoRotate = false;
    this.lastInteractionAt = performance.now();
    this.hoveredLink = null;
    this.floorHoverLink = null;

    // Scene / Tour state
    this.currentNodeId = null;
    this.currentVariantId = null;
    this.currentPanoKey = null;
    this.isTransitioning = false;
    this.transition = null;
    this.textureCache = new Map(); // key: `${panoKey}:${res}` -> Promise<Texture> | Texture
    this.chevronEntries = [];

    this._initThree();
    this._bindEvents();
    this._animate();
  }

  _initThree() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.fov, w / h, 0.1, 1200);
    this.camera.position.set(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.maxTextureSize = this.renderer.capabilities.maxTextureSize || 4096;
    this.isMobile =
      /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) ||
      this.maxTextureSize < 12000;
    this.highResKey = this.isMobile ? 'mobile' : 'high';
    this.maxCachedHighTextures = this.isMobile ? 3 : 6;
    this.textureLoader = new THREE.TextureLoader();

    // Primary sphere (radius 500, inverted inward)
    const geoA = new THREE.SphereGeometry(500, 72, 48);
    geoA.scale(-1, 1, 1);
    this.matA = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthWrite: false,
    });
    this.sphereA = new THREE.Mesh(geoA, this.matA);
    this.sphereA.rotation.order = 'YXZ';
    this.sphereA.renderOrder = 0;
    this.scene.add(this.sphereA);

    // Secondary crossfade sphere (radius 492, inverted inward)
    const geoB = new THREE.SphereGeometry(492, 72, 48);
    geoB.scale(-1, 1, 1);
    this.matB = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.sphereB = new THREE.Mesh(geoB, this.matB);
    this.sphereB.rotation.order = 'YXZ';
    this.sphereB.renderOrder = 1;
    this.sphereB.visible = false;
    this.scene.add(this.sphereB);

    // 3D Nadir Logo disc (covers tripod base crisply across all panoramas)
    const nadirGeo = new THREE.PlaneGeometry(1.58, 1.58);
    nadirGeo.rotateX(-Math.PI / 2);
    const nadirTex = this.textureLoader.load('./assets/nadir-logo.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAnisotropy;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
    });
    this.nadirMat = new THREE.MeshBasicMaterial({
      map: nadirTex,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
      depthWrite: false,
    });
    this.nadirMesh = new THREE.Mesh(nadirGeo, this.nadirMat);
    this.nadirMesh.position.set(0, FLOOR_Y - 0.01, 0);
    this.nadirMesh.rotation.y = Math.PI / 2;
    this.nadirMesh.renderOrder = 5;
    this.scene.add(this.nadirMesh);

    // Floor navigation group
    this.navGroup = new THREE.Group();
    this.navGroup.renderOrder = 10;
    this.scene.add(this.navGroup);

    this.chevronTexture = createChevronTexture();

    // Google Maps-style floating floor disc cursor
    const cursorGeo = new THREE.PlaneGeometry(0.86, 0.86);
    cursorGeo.rotateX(-Math.PI / 2);
    this.floorCursorMat = new THREE.MeshBasicMaterial({
      map: createFloorCursorTexture(),
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    });
    this.floorCursor = new THREE.Mesh(cursorGeo, this.floorCursorMat);
    this.floorCursor.position.set(0, FLOOR_Y, -3);
    this.floorCursor.renderOrder = 9;
    this.scene.add(this.floorCursor);

    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_Y);
    this.pointerNDC = new THREE.Vector2(-99, -99);
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dom.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.lastPointer = { x: e.clientX, y: e.clientY };
        this.lastInteractionAt = performance.now();
        dom.style.cursor = 'grabbing';
      } else if (this.activePointers.size === 2) {
        this.isDragging = false;
        this.lastPinchDist = this._getPinchDistance();
      }
    });

    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.activePointers.size === 2) {
        const dist = this._getPinchDistance();
        if (this.lastPinchDist > 0) {
          const delta = (this.lastPinchDist - dist) * 0.16;
          this.zoomBy(delta);
        }
        this.lastPinchDist = dist;
        return;
      }

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        const totalDist = Math.hypot(
          e.clientX - this.pointerDownPos.x,
          e.clientY - this.pointerDownPos.y
        );
        if (totalDist > 5) this.dragMoved = true;

        // Scale drag sensitivity smoothly with current FOV
        const sensitivity = (this.fov / 75) * 0.165;
        this.targetYaw -= dx * sensitivity;
        this.targetPitch = THREE.MathUtils.clamp(
          this.targetPitch + dy * sensitivity,
          -89,
          82
        );
        this.lastPointer = { x: e.clientX, y: e.clientY };
        this.lastInteractionAt = performance.now();
        if (this.autoRotate) {
          this.setAutoRotate(false);
        }
      } else if (e.pointerType === 'mouse') {
        this._updateHover();
      }
    });

    const endPointer = (e) => {
      const wasSingle = this.activePointers.size === 1;
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.lastPinchDist = 0;
      }
      if (wasSingle && this.isDragging) {
        this.isDragging = false;
        dom.style.cursor = 'grab';
        if (!this.dragMoved && !this.isTransitioning) {
          this._handleTapClick(e);
        }
      }
    };

    dom.addEventListener('pointerup', endPointer);
    dom.addEventListener('pointercancel', endPointer);
    dom.addEventListener('pointerleave', () => {
      this.pointerNDC.set(-99, -99);
      this._clearHover();
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.045, 5.5);
        this.zoomBy(delta);
        this.lastInteractionAt = performance.now();
      },
      { passive: false }
    );

    dom.addEventListener('dblclick', (e) => {
      if (this.isTransitioning) return;
      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const clickYaw = vec3ToYawPitch(this.raycaster.ray.direction).yaw;

      const best = this._findNearestLink(clickYaw, 48);
      if (best) {
        this.walkToLink(best);
      } else {
        this.zoomBy(-14);
      }
    });

    // Keyboard navigation: WASD to walk, Arrows to look, +/- to zoom
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        this.targetYaw -= 14;
      } else if (e.key === 'ArrowRight') {
        this.targetYaw += 14;
      } else if (e.key === 'ArrowUp') {
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + 10, -89, 82);
      } else if (e.key === 'ArrowDown') {
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - 10, -89, 82);
      } else if (e.key === '+' || e.key === '=') {
        this.zoomBy(-8);
      } else if (e.key === '-' || e.key === '_') {
        this.zoomBy(8);
      } else if (e.key === 'w' || e.key === 'W') {
        const fwd = this._findNearestLink(this.yaw, 65);
        if (fwd) this.walkToLink(fwd);
      } else if (e.key === 's' || e.key === 'S') {
        const back = this._findNearestLink(normalizeDeg(this.yaw + 180), 65);
        if (back) this.walkToLink(back);
      } else if (e.key === 'a' || e.key === 'A') {
        const left = this._findNearestLink(normalizeDeg(this.yaw - 90), 55);
        if (left) this.walkToLink(left);
      } else if (e.key === 'd' || e.key === 'D') {
        const right = this._findNearestLink(normalizeDeg(this.yaw + 90), 55);
        if (right) this.walkToLink(right);
      }
    });
  }

  _getPinchDistance() {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  _findNearestLink(yawDeg, maxDiffDeg = 42) {
    const node = NODE_MAP[this.currentNodeId];
    if (!node || !node.links) return null;
    let best = null;
    let bestDiff = maxDiffDeg;
    for (const link of node.links) {
      const diff = Math.abs(angleDiffDeg(link.yaw, yawDeg));
      if (diff < bestDiff) {
        bestDiff = diff;
        best = link;
      }
    }
    return best;
  }

  _updateHover() {
    if (this.isTransitioning) {
      this._clearHover();
      return;
    }

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // 1. Check direct hit on 3D floor chevrons
    const meshes = this.chevronEntries.map((c) => c.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      const entry = this.chevronEntries.find((c) => c.mesh === hitMesh);
      this.hoveredLink = entry ? entry.link : null;
      this.floorHoverLink = null;
      this.floorCursorMat.opacity = 0;
      this.renderer.domElement.style.cursor = 'pointer';
      return;
    }

    this.hoveredLink = null;

    // 2. Check raycast onto virtual floor plane for Street View click-to-walk disc
    const hitPoint = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.floorPlane, hitPoint);
    if (hit) {
      const dist = Math.hypot(hitPoint.x, hitPoint.z);
      if (dist > 1.4 && dist < 16) {
        const { yaw } = vec3ToYawPitch(hitPoint);
        const nearLink = this._findNearestLink(yaw, 42);
        if (nearLink) {
          this.floorHoverLink = nearLink;
          const clampedDist = THREE.MathUtils.clamp(dist, 2.2, 6.2);
          // Gently blend cursor toward the snapped link angle for magnetic Street View feel
          const snappedYaw = yaw + angleDiffDeg(nearLink.yaw, yaw) * 0.35;
          const pos = yawPitchToVec3(snappedYaw, 0, clampedDist);
          this.floorCursor.position.set(pos.x, FLOOR_Y + 0.01, pos.z);
          this.floorCursor.scale.setScalar(THREE.MathUtils.clamp(clampedDist / 4.2, 0.72, 1.25));
          this.floorCursorMat.opacity = 0.78;
          this.renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
    }

    this.floorHoverLink = null;
    this.floorCursorMat.opacity = 0;
    this.renderer.domElement.style.cursor = 'grab';
  }

  _clearHover() {
    this.hoveredLink = null;
    this.floorHoverLink = null;
    this.floorCursorMat.opacity = 0;
  }

  _handleTapClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this._updateHover();

    const targetLink = this.hoveredLink || this.floorHoverLink;
    if (targetLink) {
      this.walkToLink(targetLink);
    }
  }

  _evictOldTextures() {
    const protectedSet = new Set([this.matA?.map, this.matB?.map]);
    const highKeys = [];
    for (const [key, val] of this.textureCache.entries()) {
      if (val && !(val instanceof Promise) && !key.endsWith(':low')) {
        highKeys.push(key);
      }
    }
    while (highKeys.length > this.maxCachedHighTextures) {
      const oldestKey = highKeys.shift();
      const tex = this.textureCache.get(oldestKey);
      if (tex && !protectedSet.has(tex)) {
        tex.dispose();
        this.textureCache.delete(oldestKey);
      }
    }
  }

  async _loadTexture(panoKey, res = 'high', customUrl = null) {
    const effectiveRes = res === 'high' ? this.highResKey : res;
    const cacheKey = customUrl ? `url:${customUrl}` : `${panoKey}:${effectiveRes}`;
    const existing = this.textureCache.get(cacheKey);
    if (existing) {
      // Refresh LRU position
      this.textureCache.delete(cacheKey);
      this.textureCache.set(cacheKey, existing);
      return existing;
    }

    const url = customUrl || getPanoUrls(panoKey)[effectiveRes];
    const promise = new Promise((resolve, reject) => {
      this.textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = this.isMobile ? 2 : this.maxAnisotropy;
          if (this.isMobile) {
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
          } else {
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = true;
          }
          tex.needsUpdate = true;
          this.textureCache.delete(cacheKey);
          this.textureCache.set(cacheKey, tex);
          this._evictOldTextures();
          resolve(tex);
        },
        undefined,
        (err) => {
          this.textureCache.delete(cacheKey);
          reject(err);
        }
      );
    });
    this.textureCache.set(cacheKey, promise);
    return promise;
  }

  _preloadNeighbors(nodeId) {
    const node = NODE_MAP[nodeId];
    if (!node) return;
    // On mobile, only preload lightweight 1K previews to stay well below iOS WKWebView RAM limits
    if (node.variants && !this.isMobile) {
      for (const v of node.variants) {
        if (!v.url) {
          this._loadTexture(v.pano, 'high').catch(() => {});
        }
      }
    }
    for (const link of node.links || []) {
      const target = NODE_MAP[link.to];
      if (!target) continue;
      this._loadTexture(target.pano, 'low').catch(() => {});
      if (!this.isMobile) {
        this._loadTexture(target.pano, 'high').catch(() => {});
      }
    }
  }

  _rebuildNavChevrons(node) {
    // Dispose old 3D meshes and DOM labels
    for (const entry of this.chevronEntries) {
      this.navGroup.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      entry.mesh.material.dispose();
      entry.labelEl?.remove();
    }
    this.chevronEntries = [];

    if (this.nadirMesh && node) {
      this.nadirMesh.rotation.y = Math.PI / 2 - (node.initialYaw || 0) * DEG2RAD;
    }

    if (!node || !node.links) return;

    for (const link of node.links) {
      const dist = 4.35;
      const dir = yawPitchToVec3(link.yaw, 0, dist);

      const geo = new THREE.PlaneGeometry(1.06, 1.06);
      // PlaneGeometry starts facing +Z in XY; rotateX(-PI/2) lays it flat on XZ with top edge pointing toward -Z
      geo.rotateX(-Math.PI / 2);

      const mat = new THREE.MeshBasicMaterial({
        map: this.chevronTexture,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(dir.x, FLOOR_Y, dir.z);

      // Rotate flat chevron so its arrow (originally -Z) points radially AWAY from camera along (dir.x, dir.z)
      // For (-Z) rotated by rotation.y = theta: new forward = (-sin(theta), 0, -cos(theta))
      mesh.rotation.y = Math.atan2(-dir.x, -dir.z);
      mesh.renderOrder = 10;
      this.navGroup.add(mesh);

      // Floating HTML destination pill (only shown when link has a room number label)
      let labelEl = null;
      if (link.label) {
        labelEl = document.createElement('button');
        labelEl.type = 'button';
        labelEl.className = 'sv-nav-pill';
        labelEl.innerHTML = `<span class="sv-nav-pill-dot"></span><span>${link.label}</span>`;
        labelEl.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!this.isTransitioning) this.walkToLink(link);
        });
        labelEl.addEventListener('mouseenter', () => {
          this.hoveredLink = link;
        });
        labelEl.addEventListener('mouseleave', () => {
          if (this.hoveredLink === link) this.hoveredLink = null;
        });
        this.labelLayer.appendChild(labelEl);
      }

      this.chevronEntries.push({
        link,
        mesh,
        labelEl,
        worldPos: new THREE.Vector3(dir.x, FLOOR_Y + 0.42, dir.z),
      });
    }
  }

  _applySphereLevel(sphere, panoKey, yawOffsetRad = 0) {
    const lvl = PANO_LEVEL[panoKey] || { rx: 0, rz: 0 };
    sphere.rotation.set(lvl.rx * DEG2RAD, yawOffsetRad, lvl.rz * DEG2RAD, 'YXZ');
  }

  async loadInitial(nodeId, options = {}) {
    const node = NODE_MAP[nodeId] || NODE_MAP['lobby'];
    this.currentNodeId = node.id;
    this.currentVariantId = node.variants ? node.variants[0].id : null;
    this.currentPanoKey = node.pano;

    this.yaw = options.yaw ?? node.initialYaw ?? 0;
    this.pitch = options.pitch ?? node.initialPitch ?? -2;
    this.fov = options.fov ?? 74;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.targetFov = this.fov;

    this.callbacks.onLoadingChange?.(true);

    // Load low-res first for instant display, falling back to high-res directly if low-res doesn't exist
    try {
      let initialTex = null;
      let loadedHighAlready = false;
      try {
        initialTex = await this._loadTexture(node.pano, 'low');
      } catch {
        initialTex = await this._loadTexture(node.pano, 'high');
        loadedHighAlready = true;
      }

      this.matA.map = initialTex;
      this.matA.needsUpdate = true;
      this._applySphereLevel(this.sphereA, node.pano, 0);
      this._rebuildNavChevrons(node);
      this.callbacks.onNodeChange?.(node, this.currentVariantId);
      this.callbacks.onTextureInfo?.(this.getActiveTextureInfo());
      this.callbacks.onLoadingChange?.(false);

      if (!loadedHighAlready) {
        const highTex = await this._loadTexture(node.pano, 'high');
        if (this.currentNodeId === node.id && this.currentPanoKey === node.pano) {
          this.matA.map = highTex;
          this.matA.needsUpdate = true;
          this.callbacks.onTextureInfo?.(this.getActiveTextureInfo());
        }
      }
      this._preloadNeighbors(node.id);
    } catch (err) {
      console.error('Failed to load initial panorama:', err);
      this.callbacks.onLoadingChange?.(false);
    }
  }

  walkToLink(link) {
    if (!link || this.isTransitioning) return;
    const fromNode = NODE_MAP[this.currentNodeId];
    const toNode = NODE_MAP[link.to];
    if (!fromNode || !toNode) return;

    // Preserve real-world heading as you walk into the next space (Google Maps Street View feel!)
    const walkWorldHeading = normalizeDeg(link.yaw + fromNode.northOffset);
    const arrivalYaw = normalizeDeg(walkWorldHeading - toNode.northOffset);

    this.goTo(toNode.id, {
      mode: 'walk',
      walkYaw: link.yaw,
      arrivalYaw,
      arrivalPitch: -2,
    });
  }

  async goTo(targetId, options = {}) {
    const targetNode = NODE_MAP[targetId];
    if (!targetNode || this.isTransitioning) return;
    if (targetId === this.currentNodeId && !options.force) return;

    const mode = options.mode || 'teleport';
    const arrivalYaw = options.arrivalYaw ?? targetNode.initialYaw ?? 0;
    const arrivalPitch = options.arrivalPitch ?? targetNode.initialPitch ?? -2;
    const targetPano = targetNode.pano;

    this.isTransitioning = true;
    this._clearHover();

    // Use cached high-res immediately if preloaded, otherwise grab low-res right away
    const highCached = this.textureCache.get(`${targetPano}:${this.highResKey}`);
    let nextTex;
    let upgradedAlready = false;

    if (highCached && !(highCached instanceof Promise)) {
      nextTex = highCached;
      upgradedAlready = true;
    } else {
      try {
        nextTex = await this._loadTexture(targetPano, 'low');
      } catch {
        try {
          nextTex = await this._loadTexture(targetPano, 'high');
          upgradedAlready = true;
        } catch (err) {
          this.isTransitioning = false;
          return;
        }
      }
    }

    // Prepare sphereB aligned with current camera orientation during crossfade
    this.matB.map = nextTex;
    this.matB.opacity = 0;
    this.matB.needsUpdate = true;
    this.sphereB.visible = true;

    const startYaw = this.yaw;
    const startPitch = this.pitch;
    const startFov = this.fov;

    // For walk mode: gently steer view slightly toward walkway & dolly-zoom forward
    const midYaw =
      mode === 'walk' && options.walkYaw != null
        ? startYaw + angleDiffDeg(options.walkYaw, startYaw) * 0.42
        : startYaw;

    // Align sphereB so that `arrivalYaw` appears directly in front of `midYaw` (with horizon leveled first)
    this._applySphereLevel(this.sphereB, targetPano, (arrivalYaw - midYaw) * DEG2RAD);

    const duration = mode === 'walk' ? 540 : 420;
    const startTime = performance.now();

    // Hide old nav pills cleanly during glide
    for (const c of this.chevronEntries) {
      if (c.labelEl) c.labelEl.style.opacity = '0';
      c.mesh.visible = false;
    }

    this.transition = {
      mode,
      startTime,
      duration,
      startYaw,
      midYaw,
      startPitch,
      startFov,
      arrivalYaw,
      arrivalPitch,
      targetNode,
      targetPano,
      nextTex,
      upgradedAlready,
    };
  }

  async switchVariant(variantId) {
    const node = NODE_MAP[this.currentNodeId];
    if (!node || !node.variants || this.isTransitioning) return;
    const variant = node.variants.find((v) => v.id === variantId);
    if (!variant || variant.id === this.currentVariantId) return;

    this.isTransitioning = true;
    let nextTex;
    try {
      nextTex = await this._loadTexture(variant.pano, 'high', variant.url || null);
    } catch {
      this.isTransitioning = false;
      return;
    }

    this.matB.map = nextTex;
    this.matB.opacity = 0;
    this.matB.needsUpdate = true;
    this._applySphereLevel(this.sphereB, variant.pano, 0);
    this.sphereB.visible = true;

    this.currentVariantId = variant.id;
    this.currentPanoKey = variant.pano;

    this.transition = {
      mode: 'variant',
      startTime: performance.now(),
      duration: 460,
      startYaw: this.yaw,
      midYaw: this.yaw,
      startPitch: this.pitch,
      startFov: this.fov,
      arrivalYaw: this.yaw,
      arrivalPitch: this.pitch,
      targetNode: node,
      targetPano: variant.pano,
      nextTex,
      upgradedAlready: true,
    };
  }

  zoomBy(deltaFov) {
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + deltaFov, this.minFov, this.maxFov);
  }

  resetNorth() {
    const node = NODE_MAP[this.currentNodeId];
    if (!node) return;
    const targetImgYaw = normalizeDeg(-node.northOffset);
    this.targetYaw = this.yaw + angleDiffDeg(targetImgYaw, this.yaw);
    this.targetPitch = 0;
    this.targetFov = 74;
  }

  setAutoRotate(enabled) {
    this.autoRotate = enabled;
    this.callbacks.onAutoRotateChange?.(enabled);
  }

  getActiveTextureInfo() {
    const img = this.matA?.map?.image;
    const maxTex = this.renderer?.capabilities?.maxTextureSize || 0;
    const natW = img ? img.naturalWidth || img.width || 0 : 0;
    const natH = img ? img.naturalHeight || img.height || 0 : 0;
    const effectiveW = maxTex && natW > maxTex ? maxTex : natW;
    const effectiveH = maxTex && natW > maxTex ? Math.round((natH * maxTex) / natW) : natH;
    return { natW, natH, effectiveW, effectiveH, maxTex };
  }

  getWorldHeading() {
    const node = NODE_MAP[this.currentNodeId];
    if (!node) return 0;
    return normalizeDeg(this.yaw + node.northOffset);
  }

  getViewState() {
    return {
      nodeId: this.currentNodeId,
      variantId: this.currentVariantId,
      yaw: Math.round(normalizeDeg(this.yaw)),
      pitch: Math.round(this.pitch),
      fov: Math.round(this.fov),
      worldHeading: this.getWorldHeading(),
    };
  }

  _finishTransition(tr) {
    this.matA.map = tr.nextTex;
    this.matA.needsUpdate = true;
    this._applySphereLevel(this.sphereA, tr.targetPano, 0);
    this.sphereB.visible = false;
    this.matB.opacity = 0;
    this.sphereB.rotation.set(0, 0, 0, 'YXZ');

    if (tr.mode !== 'variant') {
      this.currentNodeId = tr.targetNode.id;
      this.currentVariantId = tr.targetNode.variants ? tr.targetNode.variants[0].id : null;
      this.currentPanoKey = tr.targetPano;
      this.yaw = tr.arrivalYaw;
      this.targetYaw = tr.arrivalYaw;
      this.pitch = tr.arrivalPitch;
      this.targetPitch = tr.arrivalPitch;
      this.fov = tr.startFov;
      this.targetFov = tr.startFov;
      this._rebuildNavChevrons(tr.targetNode);
    }

    this.isTransitioning = false;
    this.transition = null;

    this.callbacks.onNodeChange?.(tr.targetNode, this.currentVariantId);
    this.callbacks.onTextureInfo?.(this.getActiveTextureInfo());

    // Upgrade to 4K high-res in background if we transitioned with low-res
    if (!tr.upgradedAlready) {
      const expectedNodeId = tr.targetNode.id;
      const expectedPano = tr.targetPano;
      this._loadTexture(expectedPano, 'high')
        .then((highTex) => {
          if (this.currentNodeId === expectedNodeId && this.currentPanoKey === expectedPano) {
            this.matA.map = highTex;
            this.matA.needsUpdate = true;
          }
        })
        .catch(() => {});
    }

    this._preloadNeighbors(tr.targetNode.id);
  }

  _updateNavProjections() {
    if (this.isTransitioning) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const time = performance.now() * 0.003;

    for (const entry of this.chevronEntries) {
      const isActive = this.hoveredLink === entry.link || this.floorHoverLink === entry.link;
      const pulse = 1 + Math.sin(time) * 0.035;
      const targetScale = isActive ? 1.24 : pulse;
      entry.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.18);
      entry.mesh.material.opacity = THREE.MathUtils.lerp(
        entry.mesh.material.opacity,
        isActive ? 1.0 : 0.86,
        0.18
      );

      if (!entry.labelEl) continue;

      // Project 3D position to 2D screen for label pill
      const proj = entry.worldPos.clone().project(this.camera);
      const inFront = proj.z < 1 && proj.z > -1;
      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;

      if (inFront && sx > 48 && sx < w - 48 && sy > 76 && sy < h - 84) {
        entry.labelEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        entry.labelEl.classList.toggle('is-active', isActive);
        entry.labelEl.style.opacity = isActive ? '1' : '0.86';
        entry.labelEl.style.pointerEvents = 'auto';
      } else {
        entry.labelEl.style.opacity = '0';
        entry.labelEl.style.pointerEvents = 'none';
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    if (this.transition) {
      const tr = this.transition;
      const elapsed = performance.now() - tr.startTime;
      const t = Math.min(1, elapsed / tr.duration);
      // Smooth cubic ease in-out
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      if (tr.mode === 'walk') {
        this.yaw = tr.startYaw + (tr.midYaw - tr.startYaw) * ease;
        this.pitch = THREE.MathUtils.lerp(tr.startPitch, tr.arrivalPitch, ease);
        // Street View forward dolly-zoom dip
        const zoomCurve = Math.sin(t * Math.PI);
        this.fov = Math.max(this.minFov, tr.startFov - 13 * zoomCurve);
      } else if (tr.mode === 'teleport') {
        const zoomCurve = Math.sin(t * Math.PI);
        this.fov = Math.max(this.minFov, tr.startFov - 6 * zoomCurve);
      }

      this.matB.opacity = ease;

      if (t >= 1) {
        this._finishTransition(tr);
      }
    } else {
      // Gentle auto-rotate when enabled
      if (this.autoRotate && !this.isDragging) {
        this.targetYaw -= 0.085;
      }

      // Silky exponential damping
      this.yaw += (this.targetYaw - this.yaw) * 0.14;
      this.pitch += (this.targetPitch - this.pitch) * 0.14;
      this.fov += (this.targetFov - this.fov) * 0.14;
    }

    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    const lookTarget = yawPitchToVec3(this.yaw, this.pitch, 10);
    this.camera.lookAt(lookTarget);

    this.renderer.render(this.scene, this.camera);
    this._updateNavProjections();

    if (this.currentNodeId) {
      this.callbacks.onViewChange?.(this.getViewState());
    }
  }
}
