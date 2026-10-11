import * as THREE from 'three';
import gsap from 'gsap';
import { OfficeScene } from './scene.js';
import { ProductManagerCharacter } from './character.js';
import { NPCManager } from './npc.js';
import { UIManager } from './ui.js';
import { WORKER_ROLES } from './toolsData.js';
import { audio } from './audio.js';

class Experience {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.scene = new OfficeScene(this.container);
    this.character = new ProductManagerCharacter(this.scene.scene);
    this.npcManager = new NPCManager(this.scene.scene);
    this.clock = new THREE.Clock();

    this.currentPhase = 'intro';
    this.isAnimating = false;

    // Defined workstation coordinates
    this.positions = {
      mainDesk: { x: 0, z: 0.95, facing: Math.PI },
      uploadDesk: { x: 4.0, z: 0.95, facing: Math.PI },
      entrance: { x: -6.5, z: 0.5 }
    };

    WORKER_ROLES.forEach(w => {
      this.positions[w.id] = {
        x: w.deskPosition.x,
        z: w.deskPosition.z + 1.15,
        facing: Math.PI,
        worker: w
      };
    });

    this.ui = new UIManager({
      onStateChange: (connectedCount, uploadedCount) => {
        this.scene.updateScreenTexture('ON', connectedCount, uploadedCount);
      },
      onCameraRequest: (mode) => {
        if (mode === 'wide') this.flyToOfficeWide();
      },
      onPhaseChange: (phase, data) => this.handlePhaseTransition(phase, data)
    });

    this.bindHUDControls();
    this.startLoop();

    // Check if returning from Atlassian OAuth 2.0 authorization redirect
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('code') || searchParams.has('oauth_connected') || searchParams.get('oauth') === 'jira') {
      const code = searchParams.get('code');
      window.history.replaceState({}, document.title, window.location.pathname);
      this.skipToToolsPhase();
      setTimeout(() => {
        this.ui.handleOAuthReturn(code);
      }, 500);
    } else {
      this.playCinematicIntro();
    }
  }

  bindHUDControls() {
    document.getElementById('btn-skip-intro')?.addEventListener('click', () => this.skipToToolsPhase());
    document.getElementById('btn-return-screen')?.addEventListener('click', () => this.returnToCurrentScreen());
  }

  setSubtitle(step, msg) {
    const el = document.getElementById('hud-subtitles');
    if (!el) return;
    el.style.opacity = '1';
    el.innerHTML = `<div class="subtitle-card"><span class="subtitle-step">${step}</span><span>${msg}</span></div>`;
  }

  hideSubtitle() {
    const el = document.getElementById('hud-subtitles');
    if (el) el.style.opacity = '0';
  }

  // ── Cinematic Realistic Intro ─────────────────────────────────────
  playCinematicIntro() {
    this.character.group.position.set(-6.8, 0, 0.35);
    this.character.setFacing(Math.PI / 2);
    this.character.state = 'walking';

    this.scene.camera.position.set(-7.5, 2.1, 2.8);
    this.scene.camera.lookAt(-4, 1.2, 0.2);

    this.setSubtitle('01 / 03', 'Product Manager entering the studio...');

    const tl = gsap.timeline();

    // 1. Natural stride from entrance to Tools bench walkway
    tl.to(this.character.group.position, {
      x: -0.3, z: 0.35, duration: 3.0, ease: 'power1.inOut',
      onUpdate: () => {
        const cx = this.character.group.position.x;
        const cz = this.character.group.position.z;
        this.character.setFacing(Math.PI / 2);
        this.scene.camera.position.set(cx - 1.6, 2.0, cz + 2.4);
        this.scene.camera.lookAt(cx + 0.6, 1.15, cz - 0.2);
      },
      onComplete: () => {
        this.character.state = 'approaching';
        this.setSubtitle('02 / 03', 'Taking position at Tools Bench...');
      }
    });

    // 2. Turn towards main desk chair and step in
    tl.to(this.character.group.position, {
      x: 0, z: 0.95, duration: 1.1, ease: 'power1.out',
      onStart: () => {
        this.character.setFacing(Math.PI / 2 + 0.6);
      },
      onComplete: () => {
        this.character.sitAt(0, 0.95, Math.PI);
        this.setSubtitle('03 / 03', 'Initializing KEEL command console...');
      }
    });

    // 3. Power on screen and transition to tools phase
    tl.to({}, {
      duration: 0.7,
      onComplete: () => this.powerOnAndShowTools()
    });
  }

  powerOnAndShowTools() {
    audio.playMonitorPowerOn();
    this.scene.updateScreenTexture('ON', this.ui.getConnectedCount(), this.ui.getUploadedCount());

    gsap.to(this.scene.camera.position, {
      x: 0, y: 1.12, z: 0.45, duration: 1.3, ease: 'power2.inOut',
      onUpdate: () => this.scene.camera.lookAt(0, 1.10, -0.22),
      onComplete: () => {
        this.hideSubtitle();
        this.hideHUD();
        this.ui.showToolsPhase();
        this.currentPhase = 'tools';
      }
    });
  }

  skipToToolsPhase() {
    gsap.killTweensOf(this.character.group.position);
    gsap.killTweensOf(this.scene.camera.position);

    this.character.sitAt(0, 0.95, Math.PI);
    audio.playMonitorPowerOn();
    this.scene.updateScreenTexture('ON', this.ui.getConnectedCount(), this.ui.getUploadedCount());

    this.scene.camera.position.set(0, 1.12, 0.45);
    this.scene.camera.lookAt(0, 1.10, -0.22);

    this.hideSubtitle();
    this.hideHUD();
    this.ui.showToolsPhase();
    this.currentPhase = 'tools';
  }

  // ── Phase Transitions with Realistic Path Navigation ─────────────
  handlePhaseTransition(phase, data) {
    if (this.isAnimating) return;

    switch (phase) {
      case 'tools':
        this.walkToStation('mainDesk', () => this.ui.showToolsPhase());
        break;
      case 'upload':
        this.walkToWorkerDesk('pm-copilot');
        break;
      case 'worker':
        if (data) this.walkToWorkerDesk(data);
        break;
      case 'keel':
        this.flyToKeelView(() => this.ui.showKeelDashboard());
        break;
    }
  }

  // Realistic human movement between stations
  walkToStation(destKey, onComplete) {
    this.isAnimating = true;
    this.ui.hide();

    const targetPos = this.positions[destKey];
    const startX = this.character.group.position.x;
    const startZ = this.character.group.position.z;

    const hudControls = document.getElementById('hud-controls');
    if (hudControls) hudControls.style.display = 'flex';

    this.character.standUp();
    this.character.state = 'walking';
    this.setSubtitle('MOVING', `Walking to ${destKey === 'mainDesk' ? 'Main PM Console' : 'Upload Station'}...`);

    const tl = gsap.timeline();

    // Route waypoint through central hallway (z = 0.2)
    const midZ = 0.2;
    const dx1 = targetPos.x - startX;
    const dz1 = midZ - startZ;
    const angle1 = Math.atan2(dx1, dz1);

    // Segment 1: Step into hallway and face heading
    tl.to(this.character.group.position, {
      x: (startX + targetPos.x) / 2, z: midZ, duration: 1.1, ease: 'power1.inOut',
      onStart: () => {
        this.character.setFacing(angle1);
      },
      onUpdate: () => {
        const cx = this.character.group.position.x;
        const cz = this.character.group.position.z;
        this.scene.camera.position.set(cx - 1.5, 2.0, cz + 2.2);
        this.scene.camera.lookAt(cx, 1.1, cz - 0.4);
      }
    });

    // Segment 2: Walk to desk position
    const dx2 = targetPos.x - this.character.group.position.x;
    const dz2 = targetPos.z - midZ;
    const angle2 = Math.atan2(dx2, dz2);

    tl.to(this.character.group.position, {
      x: targetPos.x, z: targetPos.z, duration: 1.1, ease: 'power1.inOut',
      onStart: () => {
        this.character.setFacing(angle2);
      },
      onUpdate: () => {
        const cx = this.character.group.position.x;
        const cz = this.character.group.position.z;
        this.scene.camera.position.set(cx - 1.4, 2.0, cz + 2.0);
        this.scene.camera.lookAt(cx, 1.1, cz - 0.4);
      },
      onComplete: () => {
        this.character.sitAt(targetPos.x, targetPos.z, targetPos.facing);
        audio.playMonitorPowerOn();
        this.setSubtitle('ARRIVED', `Logged into ${destKey === 'mainDesk' ? 'Tools Bench' : 'File Upload Station'}`);
      }
    });

    // Camera zooms smoothly into screen
    tl.to(this.scene.camera.position, {
      x: targetPos.x, y: 1.12, z: targetPos.z - 0.5, duration: 1.1, ease: 'power2.inOut',
      onUpdate: () => {
        this.scene.camera.lookAt(targetPos.x, 1.10, targetPos.z - 1.2);
      },
      onComplete: () => {
        this.isAnimating = false;
        this.hideSubtitle();
        this.hideHUD();
        if (onComplete) onComplete();
      }
    });
  }

  // Walk PM over to any of the 10 worker desks
  walkToWorkerDesk(workerId) {
    this.isAnimating = true;
    this.ui.hide();

    const target = this.positions[workerId];
    if (!target) { this.isAnimating = false; return; }

    const worker = target.worker;
    const startX = this.character.group.position.x;
    const startZ = this.character.group.position.z;

    this.character.standUp();
    this.character.state = 'walking';
    this.setSubtitle('APPROACHING', `Walking to Worker #${worker.index} — ${worker.role} (${worker.shortSection})...`);

    const hudControls = document.getElementById('hud-controls');
    if (hudControls) hudControls.style.display = 'flex';

    const tl = gsap.timeline();

    // Central aisle routing
    const aisleZ = worker.deskPosition.z > -3.0 ? -0.7 : -3.3;

    // Segment 1: Walk to aisle
    const dx1 = target.x - startX;
    const dz1 = aisleZ - startZ;
    const angle1 = Math.atan2(dx1, dz1);

    tl.to(this.character.group.position, {
      x: target.x, z: aisleZ, duration: 1.3, ease: 'power1.inOut',
      onStart: () => {
        this.character.setFacing(angle1);
      },
      onUpdate: () => {
        const cx = this.character.group.position.x;
        const cz = this.character.group.position.z;
        this.scene.camera.position.set(cx + 1.8, 1.9, cz + 1.6);
        this.scene.camera.lookAt(target.x, 1.05, target.z - 0.5);
      }
    });

    // Segment 2: Step right in front of worker's desk
    tl.to(this.character.group.position, {
      x: target.x, z: target.z, duration: 0.9, ease: 'power1.out',
      onStart: () => {
        this.character.setFacing(Math.PI);
      },
      onUpdate: () => {
        const cx = this.character.group.position.x;
        const cz = this.character.group.position.z;
        this.scene.camera.position.set(cx + 1.5, 1.8, cz + 1.4);
        this.scene.camera.lookAt(target.x, 1.05, target.z - 0.6);
      },
      onComplete: () => {
        this.character.state = 'standing';
        this.character.setFacing(Math.PI);
        this.setSubtitle('VIEWING', `Worker #${worker.index} (${worker.role}) workstation screen...`);
      }
    });

    // Segment 3: Camera frames the worker's desk and blank monitor
    tl.to(this.scene.camera.position, {
      x: target.x, y: 1.22, z: target.z + 0.15, duration: 1.0, ease: 'power2.inOut',
      onUpdate: () => {
        this.scene.camera.lookAt(target.x, 1.0, target.z - 0.55);
      },
      onComplete: () => {
        this.isAnimating = false;
        this.hideSubtitle();
        this.hideHUD();
        this.ui.showWorkerPhase(workerId);
      }
    });
  }

  flyToKeelView(onComplete) {
    this.isAnimating = true;
    this.ui.hide();

    gsap.to(this.scene.camera.position, {
      x: 0, y: 6.2, z: 2.2, duration: 1.4, ease: 'power2.inOut',
      onUpdate: () => {
        this.scene.camera.lookAt(0, 0, -2.5);
      },
      onComplete: () => {
        this.isAnimating = false;
        this.hideHUD();
        if (onComplete) onComplete();
      }
    });
  }

  flyToOfficeWide() {
    this.isAnimating = true;
    const hudControls = document.getElementById('hud-controls');
    if (hudControls) hudControls.style.display = 'flex';

    gsap.to(this.scene.camera.position, {
      x: -5.0, y: 2.8, z: 4.5, duration: 1.4, ease: 'power2.out',
      onUpdate: () => {
        this.scene.camera.lookAt(0, 0.8, -2.0);
      },
      onComplete: () => {
        this.isAnimating = false;
      }
    });
  }

  returnToCurrentScreen() {
    const hudControls = document.getElementById('hud-controls');
    if (hudControls) hudControls.style.display = 'none';

    switch (this.ui.currentPhase) {
      case 'tools':
        this.ui.showToolsPhase();
        break;
      case 'upload':
        this.ui.showWorkerPhase('pm-copilot');
        break;
      case 'worker':
        this.ui.showWorkerPhase(this.ui.selectedWorkerId);
        break;
      case 'keel-dashboard':
        this.ui.showKeelDashboard();
        break;
      default:
        this.ui.showToolsPhase();
        break;
    }
  }

  hideHUD() {
    const hudControls = document.getElementById('hud-controls');
    if (hudControls) hudControls.style.display = 'none';
  }

  // ── Render Loop ───────────────────────────────────────────────────
  startLoop() {
    const animate = () => {
      requestAnimationFrame(animate);
      const delta = this.clock.getDelta();
      const elapsed = this.clock.getElapsedTime();

      this.character.update(delta, elapsed);
      this.npcManager.update(elapsed);
      this.scene.render();
    };
    animate();
  }
}

window.addEventListener('DOMContentLoaded', () => new Experience());
