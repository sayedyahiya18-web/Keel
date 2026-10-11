import * as THREE from 'three';
import { WORKER_ROLES } from './toolsData.js';

export class NPCManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = {};
    this.npcGroups = {};

    WORKER_ROLES.forEach(worker => {
      this.createNPC(worker);
    });
  }

  createNPC(worker) {
    const group = new THREE.Group();
    const pos = worker.deskPosition;
    // Sit behind desk at desk position + 0.9 in Z
    group.position.set(pos.x, 0, pos.z + 0.88);
    group.rotation.y = worker.facing; // Face desk

    // Elegant minimal palette
    const clothColor = new THREE.Color(worker.color);
    const shirtMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.72, metalness: 0.08 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xD8AB90, roughness: 0.65, metalness: 0.04 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.8, metalness: 0.05 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x221D1A, roughness: 0.85 });

    // Seated pelvis
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.58;
    group.add(pelvis);

    const pelvisMesh = this._mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.14, 14), pantsMat, true);
    pelvis.add(pelvisMesh);

    // Torso / shirt
    const torso = this._mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 14), shirtMat, true);
    torso.position.y = 0.22;
    pelvis.add(torso);

    // Neck
    const neck = this._mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 12), skinMat);
    neck.position.y = 0.40;
    pelvis.add(neck);

    // Head
    const headGeo = new THREE.SphereGeometry(0.10, 16, 16);
    headGeo.scale(0.9, 1.1, 1.0);
    const head = this._mesh(headGeo, skinMat, true);
    head.position.y = 0.52;
    pelvis.add(head);

    // Hair
    const hGeo = new THREE.SphereGeometry(0.11, 14, 14);
    hGeo.scale(0.92, 1.02, 1.0);
    const hair = this._mesh(hGeo, hairMat, true);
    hair.position.set(0, 0.55, -0.01);
    pelvis.add(hair);

    // Arms in natural resting keyboard position
    [[-0.21, 0.14], [0.21, -0.14]].forEach(([xOff, zRot]) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(xOff, 0.34, 0);
      shoulder.rotation.x = -0.72;
      shoulder.rotation.z = zRot;
      pelvis.add(shoulder);

      const upper = this._mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.24, 10), shirtMat, true);
      upper.position.y = -0.12;
      shoulder.add(upper);

      const forearm = new THREE.Group();
      forearm.position.y = -0.24;
      forearm.rotation.x = -0.85;
      shoulder.add(forearm);

      const fa = this._mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.22, 10), skinMat);
      fa.position.y = -0.11;
      forearm.add(fa);
    });

    // Seated thighs
    [[-0.09], [0.09]].forEach(([xOff]) => {
      const thigh = this._mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.38, 12), pantsMat, true);
      thigh.position.set(xOff, -0.16, 0.16);
      thigh.rotation.x = Math.PI / 2.2;
      pelvis.add(thigh);
    });

    this.npcs[worker.id] = { group, pelvis, head, index: worker.index };
    this.npcGroups[worker.id] = group;
    this.scene.add(group);
  }

  _mesh(geo, mat, shadow = false) {
    const m = new THREE.Mesh(geo, mat);
    if (shadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    return m;
  }

  // Smooth realistic breathing and idle micro-motions
  update(time) {
    Object.values(this.npcs).forEach(npc => {
      const offset = npc.index * 1.6;
      // Gentle breathing
      const breath = Math.sin((time + offset) * 1.4) * 0.006;
      npc.pelvis.position.y = 0.58 + breath;
      // Natural micro-turning of head towards desk/screen
      npc.head.rotation.y = Math.sin((time + offset) * 0.4) * 0.05;
      npc.head.rotation.x = 0.12 + Math.sin((time + offset) * 0.6) * 0.025;
    });
  }
}
