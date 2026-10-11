import * as THREE from 'three';
import { WORKER_ROLES } from './toolsData.js';

export class OfficeScene {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xD9DEE5);
    this.scene.fog = new THREE.FogExp2(0xD9DEE5, 0.020);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    this.camera.position.set(-6.8, 2.2, 3.8);
    this.camera.lookAt(-1.5, 1.2, 0);

    this.initScreenCanvas();
    this.buildOffice();
    this.setupLighting();

    window.addEventListener('resize', this.onResize.bind(this));
  }

  // ── Dynamic Main PM Screen Texture ────────────────────────────────
  initScreenCanvas() {
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 1024;
    this.screenCanvas.height = 512;
    this.screenCtx = this.screenCanvas.getContext('2d');
    this.screenTexture = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTexture.anisotropy = 8;
    this.updateScreenTexture('OFF');
  }

  updateScreenTexture(status = 'OFF', connectedCount = 0, uploadedCount = 0) {
    const ctx = this.screenCtx;
    const w = 1024, h = 512;

    if (status === 'OFF') {
      ctx.fillStyle = '#0B0F14';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1E293B';
      ctx.font = '500 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KEEL WORKSTATION // STANDBY', w / 2, h / 2);
    } else {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, w, h);

      // Top bar
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, 44);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('KEEL  •  Product Operations Command Console', 28, 28);
      ctx.textAlign = 'right';
      ctx.font = '500 13px monospace';
      ctx.fillText(`TOOLS: ${connectedCount}/4  |  FILES: ${uploadedCount}/16  |  SQUAD: 10 SESSIONS`, w - 28, 28);

      // Main content
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText('Unified Product Operations Pipeline Active', 40, 95);

      ctx.fillStyle = '#64748B';
      ctx.font = '400 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText('Real-time ingestion syncing into 10 specialized worker intelligence streams.', 40, 126);

      // Pipeline Stages
      const stages = ['Ingest', 'Normalize', 'Knowledge Graph', 'AI Engine', 'Synthesis'];
      const totalPipe = connectedCount + uploadedCount;
      stages.forEach((name, i) => {
        const x = 40 + i * 188;
        const active = totalPipe > i * 3;
        ctx.fillStyle = active ? '#ECFDF5' : '#F1F5F9';
        ctx.fillRect(x, 160, 172, 64);
        ctx.strokeStyle = active ? '#10B981' : '#CBD5E1';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x, 160, 172, 64);
        ctx.fillStyle = active ? '#047857' : '#94A3B8';
        ctx.font = '600 13px sans-serif';
        ctx.fillText(name, x + 14, 198);

        if (i < 4) {
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 16px sans-serif';
          ctx.fillText('→', x + 176, 196);
        }
      });

      // Metric Summary Cards
      const metrics = [
        { l: 'Tool Streams', v: `${connectedCount} / 4 Live` },
        { l: 'Product Artifacts', v: `${uploadedCount} / 16 Uploaded` },
        { l: 'Worker Workstations', v: '10 Assigned' },
        { l: 'Pipeline Latency', v: '14ms' }
      ];
      metrics.forEach((m, i) => {
        const x = 40 + i * 236;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, 260, 218, 105);
        ctx.strokeStyle = '#E2E8F0';
        ctx.strokeRect(x, 260, 218, 105);
        ctx.fillStyle = '#64748B';
        ctx.font = '500 12px sans-serif';
        ctx.fillText(m.l, x + 16, 292);
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 22px sans-serif';
        ctx.fillText(m.v, x + 16, 335);
      });
    }

    this.screenTexture.needsUpdate = true;
  }

  // ── Office Architecture ───────────────────────────────────────────
  buildOffice() {
    this._buildFloor();
    this._buildWalls();
    this._buildSlats();
    this._buildWindows();
    this._buildMainDesk();
    this._buildUploadStation();
    this._buildTeamDesks();
    this._buildPlant();
    this._buildDecorations();
  }

  _buildFloor() {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#C8B29B';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#C2AA91' : '#CCAFA0';
      ctx.fillRect(0, y, 512, 30);
      ctx.strokeStyle = 'rgba(120,95,75,0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, y, 512, 32);
      for (let x = (y % 64) * 3; x < 512; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 9);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 20),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Warm minimalist baseboard
    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.12, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.7 })
    );
    baseboard.position.set(0, 0.06, -7.98);
    this.scene.add(baseboard);
  }

  _buildWalls() {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xF3F4F6, roughness: 0.9, metalness: 0.02 });

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 5.0, 0.3), wallMat);
    backWall.position.set(0, 2.5, -8.15);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Left wall
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.0, 20), wallMat);
    leftWall.position.set(-11.15, 2.5, 0);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    // Right wall
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.0, 20), wallMat);
    rightWall.position.set(11.15, 2.5, 0);
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);
  }

  _buildSlats() {
    const slatGroup = new THREE.Group();
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x8A6E53, roughness: 0.7 });
    for (let i = 0; i < 28; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, 4.2, 0.03), slatMat);
      slat.position.set(-8.5 + i * 0.14, 2.1, -7.95);
      slat.castShadow = true;
      slatGroup.add(slat);
    }
    this.scene.add(slatGroup);
  }

  _buildWindows() {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xE0EFFF, roughness: 0.1, transmission: 0.88, thickness: 0.04, transparent: true, opacity: 0.7
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.4, metalness: 0.7 });

    for (let i = 0; i < 4; i++) {
      const x = -3.5 + i * 2.6;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.2), glassMat);
      glass.position.set(x, 2.4, -7.98);
      this.scene.add(glass);

      // Frame border
      const topF = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.05), frameMat);
      topF.position.set(x, 4.0, -7.96);
      this.scene.add(topF);
      const botF = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.05), frameMat);
      botF.position.set(x, 0.8, -7.96);
      this.scene.add(botF);
    }
  }

  // ── Main PM Workstation ───────────────────────────────────────────
  _buildMainDesk() {
    const oakMat = new THREE.MeshStandardMaterial({ color: 0xD7C4B0, roughness: 0.45, metalness: 0.05 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1E242B, roughness: 0.35, metalness: 0.85 });

    this.mainDeskGroup = new THREE.Group();
    this.mainDeskGroup.position.set(0, 0, 0.2);

    // Desktop surface
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.045, 1.0), oakMat);
    deskTop.position.y = 0.74;
    deskTop.castShadow = true; deskTop.receiveShadow = true;
    this.mainDeskGroup.add(deskTop);

    // Legs
    [[-0.95, -0.4], [-0.95, 0.4], [0.95, -0.4], [0.95, 0.4]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.72, 12), steelMat);
      leg.position.set(x, 0.36, z); leg.castShadow = true;
      this.mainDeskGroup.add(leg);
    });

    // Main Curved Ultrawide Monitor
    this._buildUltrawideMonitor(this.mainDeskGroup, 0, 0.76, -0.22);

    // Peripherals
    this._buildPeripherals(this.mainDeskGroup, 0, 0.05);

    // Desk pad
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.005, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x2A323D, roughness: 0.85 })
    );
    pad.position.set(0, 0.765, 0.08); pad.receiveShadow = true;
    this.mainDeskGroup.add(pad);

    // PM Ergonomic Chair
    this._buildChair(this.mainDeskGroup, 0, 0.75);

    this.scene.add(this.mainDeskGroup);
  }

  // ── Upload Station ────────────────────────────────────────────────
  _buildUploadStation() {
    const oakMat = new THREE.MeshStandardMaterial({ color: 0xD7C4B0, roughness: 0.45, metalness: 0.05 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1E242B, roughness: 0.35, metalness: 0.85 });

    this.uploadDeskGroup = new THREE.Group();
    this.uploadDeskGroup.position.set(4.0, 0, 0.2);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.045, 0.9), oakMat);
    deskTop.position.y = 0.74;
    deskTop.castShadow = true; deskTop.receiveShadow = true;
    this.uploadDeskGroup.add(deskTop);

    [[-0.8, -0.36], [-0.8, 0.36], [0.8, -0.36], [0.8, 0.36]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.72, 12), steelMat);
      leg.position.set(x, 0.36, z); leg.castShadow = true;
      this.uploadDeskGroup.add(leg);
    });

    // Monitor for upload station
    this._buildSmallMonitor(this.uploadDeskGroup, 0, 0.76, -0.18);
    this._buildPeripherals(this.uploadDeskGroup, 0, 0.05);
    // (File upload chair removed as upload section is skipped)

    // Station Label Plate
    const signGeo = new THREE.BoxGeometry(0.35, 0.12, 0.02);
    const signMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.4 });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(0.6, 0.82, -0.28);
    this.uploadDeskGroup.add(sign);

    this.scene.add(this.uploadDeskGroup);
  }

  // ── 10 Worker Desks (Clean Blank Screens) ──────────────────────────
  _buildTeamDesks() {
    const oakMat = new THREE.MeshStandardMaterial({ color: 0xD7C4B0, roughness: 0.5, metalness: 0.05 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1E242B, roughness: 0.35, metalness: 0.85 });

    WORKER_ROLES.forEach(worker => {
      const pos = worker.deskPosition;
      const deskGroup = new THREE.Group();
      deskGroup.position.set(pos.x, 0, pos.z);

      // Desk surface
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.78), oakMat);
      top.position.y = 0.74;
      top.castShadow = true; top.receiveShadow = true;
      deskGroup.add(top);

      // Desk Legs
      [[-0.65, -0.3], [-0.65, 0.3], [0.65, -0.3], [0.65, 0.3]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.72, 12), steelMat);
        leg.position.set(x, 0.36, z); leg.castShadow = true;
        deskGroup.add(leg);
      });

      // Small monitor: ALL WORKER SCREENS ARE KEPT BLANK
      this._buildSmallMonitor(deskGroup, 0, 0.76, -0.18);

      // Peripherals
      this._buildPeripherals(deskGroup, 0, 0.04);

      // Ergonomic Chair
      this._buildChair(deskGroup, 0, 0.72);

      // Minimalist architectural nameplate
      const plateCanvas = document.createElement('canvas');
      plateCanvas.width = 160; plateCanvas.height = 50;
      const ctx = plateCanvas.getContext('2d');
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 160, 50);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${worker.index}. ${worker.role}`, 80, 20);
      ctx.font = '500 10px sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(worker.shortSection, 80, 38);

      const plateTex = new THREE.CanvasTexture(plateCanvas);
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.085, 0.02),
        new THREE.MeshBasicMaterial({ map: plateTex })
      );
      plate.position.set(0.52, 0.81, -0.26);
      deskGroup.add(plate);

      this.scene.add(deskGroup);
    });
  }

  // ── Monitor Details ───────────────────────────────────────────────
  _buildUltrawideMonitor(parent, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const alMat = new THREE.MeshStandardMaterial({ color: 0xD1D5DB, roughness: 0.25, metalness: 0.9 });

    // Stand base
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.22), alMat);
    base.position.y = 0.005; base.castShadow = true;
    group.add(base);

    // Stand arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.035), alMat);
    arm.position.set(0, 0.17, -0.04); arm.castShadow = true;
    group.add(arm);

    // Monitor chassis
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.48, 0.025), bodyMat);
    body.position.set(0, 0.34, 0); body.castShadow = true;
    group.add(body);

    // Screen with dynamic texture
    const screenGeo = new THREE.PlaneGeometry(0.92, 0.44);
    const screenMat = new THREE.MeshBasicMaterial({ map: this.screenTexture });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 0.34, 0.014);
    group.add(screen);

    parent.add(group);
  }

  // Blank Screen Worker Monitor
  _buildSmallMonitor(parent, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const alMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.3, metalness: 0.85 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.14), alMat);
    base.position.y = 0.004; base.castShadow = true;
    group.add(base);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.03), alMat);
    arm.position.set(0, 0.14, -0.03); arm.castShadow = true;
    group.add(arm);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.3, metalness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.38, 0.02), bodyMat);
    body.position.set(0, 0.28, 0); body.castShadow = true;
    group.add(body);

    // KEEP SCREEN BLANK: Matte dark obsidian display (no bright templates/neon)
    const screenGeo = new THREE.PlaneGeometry(0.62, 0.34);
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x0A0D12,
      roughness: 0.85,
      metalness: 0.15,
      emissive: 0x000000
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 0.28, 0.011);
    group.add(screen);

    parent.add(group);
  }

  _buildPeripherals(parent, xOff, zOff) {
    const kbMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.3, metalness: 0.8 });
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.01, 0.11), kbMat);
    kb.position.set(xOff - 0.04, 0.776, zOff + 0.12); kb.castShadow = true;
    parent.add(kb);

    const keys = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.005, 0.095),
      new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.6 })
    );
    keys.position.set(xOff - 0.04, 0.783, zOff + 0.12);
    parent.add(keys);

    const mouseGeo = new THREE.SphereGeometry(0.032, 14, 14);
    mouseGeo.scale(0.7, 0.45, 1.3);
    const mouse = new THREE.Mesh(mouseGeo, new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.4, metalness: 0.4 }));
    mouse.position.set(xOff + 0.20, 0.785, zOff + 0.12); mouse.castShadow = true;
    parent.add(mouse);
  }

  _buildChair(parent, xOff, zOff) {
    const chairGroup = new THREE.Group();
    chairGroup.position.set(xOff, 0, zOff);

    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.05 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1E242B, roughness: 0.35, metalness: 0.85 });

    // Base star & stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 12), steelMat);
    stem.position.y = 0.21; stem.castShadow = true;
    chairGroup.add(stem);

    for (let a = 0; a < 5; a++) {
      const angle = (a / 5) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.02), steelMat);
      leg.position.set(Math.cos(angle) * 0.13, 0.02, Math.sin(angle) * 0.13);
      leg.rotation.y = -angle; leg.castShadow = true;
      chairGroup.add(leg);
    }

    // Seat cushion
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.44), fabricMat);
    seat.position.y = 0.45; seat.castShadow = true;
    chairGroup.add(seat);

    // Ergonomic backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.05), fabricMat);
    back.position.set(0, 0.71, 0.20); back.castShadow = true;
    chairGroup.add(back);

    parent.add(chairGroup);
  }

  _buildPlant() {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.13, 0.48, 16),
      new THREE.MeshStandardMaterial({ color: 0xF1F5F9, roughness: 0.4 })
    );
    pot.position.set(-6.8, 0.24, -2.5); pot.castShadow = true;
    this.scene.add(pot);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1E3A2F, roughness: 0.55 });
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.01), leafMat);
      leaf.position.set(-6.8 + Math.cos(angle) * 0.09, 0.65, -2.5 + Math.sin(angle) * 0.09);
      leaf.rotation.z = Math.cos(angle) * 0.45;
      leaf.rotation.x = Math.sin(angle) * 0.45;
      leaf.castShadow = true;
      this.scene.add(leaf);
    }
  }

  _buildDecorations() {
    // Architectural acoustic wall art
    const artCanvas = document.createElement('canvas');
    artCanvas.width = 256; artCanvas.height = 256;
    const ctx = artCanvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 196, 196);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(128, 128, 64, 0, Math.PI * 2);
    ctx.fill();

    const artTex = new THREE.CanvasTexture(artCanvas);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ map: artTex })
    );
    art.position.set(7.5, 2.6, -7.97);
    this.scene.add(art);
  }

  // ── Natural Studio Lighting ───────────────────────────────────────
  setupLighting() {
    // Ambient soft daylight
    const hemiLight = new THREE.HemisphereLight(0xF8FAFC, 0xC8B8A6, 0.7);
    this.scene.add(hemiLight);

    // Warm ceiling downlights
    const mainDir = new THREE.DirectionalLight(0xFFFBF2, 1.4);
    mainDir.position.set(-3.0, 7.5, 5.0);
    mainDir.castShadow = true;
    mainDir.shadow.mapSize.width = 2048;
    mainDir.shadow.mapSize.height = 2048;
    mainDir.shadow.camera.near = 0.5;
    mainDir.shadow.camera.far = 25;
    mainDir.shadow.camera.left = -12;
    mainDir.shadow.camera.right = 12;
    mainDir.shadow.camera.top = 10;
    mainDir.shadow.camera.bottom = -10;
    mainDir.shadow.bias = -0.0004;
    this.scene.add(mainDir);

    // Fill bounce light
    const fillLight = new THREE.DirectionalLight(0xE2E8F0, 0.45);
    fillLight.position.set(4.0, 4.0, -3.0);
    this.scene.add(fillLight);
  }

  onResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
