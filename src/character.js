import * as THREE from 'three';
import { audio } from './audio.js';

export class ProductManagerCharacter {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.state = 'idle'; // 'idle', 'walking', 'standing', 'sitting', 'working'
    this.walkCycle = 0;
    this.lastStepTime = 0;
    this.targetRotationY = Math.PI / 2;
    this.currentRotationY = Math.PI / 2;

    this.materials = {
      skin: new THREE.MeshStandardMaterial({ color: 0xDDB19A, roughness: 0.65, metalness: 0.04 }),
      hair: new THREE.MeshStandardMaterial({ color: 0x1E1B18, roughness: 0.85, metalness: 0.05 }),
      jacket: new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.72, metalness: 0.1 }),
      tshirt: new THREE.MeshStandardMaterial({ color: 0xF1F5F9, roughness: 0.85, metalness: 0.05 }),
      pants: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.05 }),
      shoes: new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.45, metalness: 0.08 }),
      sole: new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.9 }),
      watch: new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.3, metalness: 0.85 }),
      glasses: new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.2, metalness: 0.9 })
    };

    this.buildCharacter();
    this.scene.add(this.group);
  }

  buildCharacter() {
    // Root group
    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 0.95;
    this.group.add(this.pelvis);

    // Pelvis mesh (hips)
    const pelvisGeo = new THREE.CylinderGeometry(0.15, 0.13, 0.15, 16);
    this.pelvisMesh = this._mesh(pelvisGeo, this.materials.pants, true);
    this.pelvis.add(this.pelvisMesh);

    // Spine
    this.spine = new THREE.Group();
    this.spine.position.y = 0.08;
    this.pelvis.add(this.spine);

    // Torso / tailored jacket
    const torsoGeo = new THREE.CylinderGeometry(0.19, 0.15, 0.32, 16);
    const torso = this._mesh(torsoGeo, this.materials.jacket, true);
    torso.position.y = 0.16;
    this.spine.add(torso);

    // Minimal crew-neck collar
    const collarGeo = new THREE.CylinderGeometry(0.10, 0.11, 0.05, 16);
    const collar = this._mesh(collarGeo, this.materials.tshirt);
    collar.position.y = 0.32;
    this.spine.add(collar);

    // Chest & upper body
    this.chest = new THREE.Group();
    this.chest.position.y = 0.32;
    this.spine.add(this.chest);

    // Neck
    this.neck = new THREE.Group();
    this.neck.position.y = 0.04;
    this.chest.add(this.neck);

    const neckMesh = this._mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 14), this.materials.skin, true);
    neckMesh.position.y = 0.045;
    this.neck.add(neckMesh);

    // Head
    this.head = new THREE.Group();
    this.head.position.y = 0.13;
    this.neck.add(this.head);

    const headGeo = new THREE.SphereGeometry(0.105, 20, 20);
    headGeo.scale(0.9, 1.15, 1.0);
    const headMesh = this._mesh(headGeo, this.materials.skin, true);
    this.head.add(headMesh);

    // Modern styled hair
    const hairGeo = new THREE.SphereGeometry(0.115, 16, 16);
    hairGeo.scale(0.92, 1.05, 1.02);
    const hair = this._mesh(hairGeo, this.materials.hair, true);
    hair.position.set(0, 0.03, -0.015);
    this.head.add(hair);

    // Modern minimalist wireframe glasses
    const glassGeo = new THREE.TorusGeometry(0.026, 0.0035, 8, 16);
    [[-0.038, 0.01, 0.102], [0.038, 0.01, 0.102]].forEach(p => {
      const g = this._mesh(glassGeo, this.materials.glasses);
      g.position.set(...p);
      this.head.add(g);
    });
    const bridge = this._mesh(new THREE.BoxGeometry(0.024, 0.004, 0.004), this.materials.glasses);
    bridge.position.set(0, 0.01, 0.105);
    this.head.add(bridge);

    this.setupArms();
    this.setupLegs();

    this.group.position.set(-5.5, 0, 0.5);
    this.group.rotation.y = this.currentRotationY;
  }

  _mesh(geo, mat, shadow = false) {
    const m = new THREE.Mesh(geo, mat);
    if (shadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    return m;
  }

  setupArms() {
    const handGeo = new THREE.BoxGeometry(0.038, 0.065, 0.022);

    // Left Arm
    this.leftShoulder = new THREE.Group();
    this.leftShoulder.position.set(-0.22, 0, 0);
    this.chest.add(this.leftShoulder);

    const lUp = this._mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.27, 12), this.materials.jacket, true);
    lUp.position.y = -0.135;
    this.leftShoulder.add(lUp);

    this.leftForearm = new THREE.Group();
    this.leftForearm.position.y = -0.27;
    this.leftShoulder.add(this.leftForearm);

    const lFa = this._mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.25, 12), this.materials.skin, true);
    lFa.position.y = -0.125;
    this.leftForearm.add(lFa);

    // Watch on left wrist
    const watch = this._mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 16), this.materials.watch);
    watch.position.y = -0.21;
    this.leftForearm.add(watch);

    const lHand = this._mesh(handGeo, this.materials.skin);
    lHand.position.y = -0.27;
    this.leftForearm.add(lHand);

    // Right Arm
    this.rightShoulder = new THREE.Group();
    this.rightShoulder.position.set(0.22, 0, 0);
    this.chest.add(this.rightShoulder);

    const rUp = this._mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.27, 12), this.materials.jacket, true);
    rUp.position.y = -0.135;
    this.rightShoulder.add(rUp);

    this.rightForearm = new THREE.Group();
    this.rightForearm.position.y = -0.27;
    this.rightShoulder.add(this.rightForearm);

    const rFa = this._mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.25, 12), this.materials.skin, true);
    rFa.position.y = -0.125;
    this.rightForearm.add(rFa);

    const rHand = this._mesh(handGeo, this.materials.skin);
    rHand.position.y = -0.27;
    this.rightForearm.add(rHand);
  }

  setupLegs() {
    const thighGeo = new THREE.CylinderGeometry(0.075, 0.062, 0.42, 14);
    const calfGeo = new THREE.CylinderGeometry(0.062, 0.048, 0.40, 14);
    const footGeo = new THREE.BoxGeometry(0.085, 0.065, 0.21);
    const soleGeo = new THREE.BoxGeometry(0.088, 0.02, 0.215);

    [['left', -0.105], ['right', 0.105]].forEach(([side, xOff]) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, -0.06, 0);
      this.pelvis.add(hip);
      this[side + 'Hip'] = hip;

      const thigh = this._mesh(thighGeo, this.materials.pants, true);
      thigh.position.y = -0.21;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.42;
      hip.add(knee);
      this[side + 'Knee'] = knee;

      const calf = this._mesh(calfGeo, this.materials.pants, true);
      calf.position.y = -0.20;
      knee.add(calf);

      const foot = new THREE.Group();
      foot.position.y = -0.40;
      knee.add(foot);
      this[side + 'Foot'] = foot;

      const footMesh = this._mesh(footGeo, this.materials.shoes, true);
      footMesh.position.set(0, -0.032, 0.035);
      foot.add(footMesh);

      const soleMesh = this._mesh(soleGeo, this.materials.sole);
      soleMesh.position.set(0, -0.072, 0.035);
      foot.add(soleMesh);
    });
  }

  setFacing(angle) {
    this.targetRotationY = angle;
  }

  update(delta, time) {
    // Smooth angle rotation (shortest path around circle)
    let angleDiff = (this.targetRotationY - this.currentRotationY + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    this.currentRotationY += angleDiff * Math.min(1.0, delta * 9.0);
    this.group.rotation.y = this.currentRotationY;

    if (this.state === 'walking') {
      // Natural walking pace ~1.8 steps per second (5.6 rad/sec)
      this.walkCycle += delta * 5.6;
      const s = Math.sin(this.walkCycle);
      const c = Math.cos(this.walkCycle);

      // Realistic leg kinematics:
      // When hip swings forward (negative rotation X), knee flexes backward (positive rotation X)
      // When hip pushes backward, knee extends straight (0)
      const leftStride = s * 0.42;
      const rightStride = -s * 0.42;

      this.leftHip.rotation.x = leftStride;
      this.rightHip.rotation.x = rightStride;

      // Natural knee flexion on swing phase
      this.leftKnee.rotation.x = s > 0 ? 0 : Math.sin(-this.walkCycle) * 0.65;
      this.rightKnee.rotation.x = s < 0 ? 0 : Math.sin(this.walkCycle) * 0.65;

      // Ankle flexion so foot lifts cleanly
      this.leftFoot.rotation.x = s > 0 ? 0.05 : -0.15 * Math.sin(-this.walkCycle);
      this.rightFoot.rotation.x = s < 0 ? 0.05 : -0.15 * Math.sin(this.walkCycle);

      // Pelvis vertical bounce (2 bounces per stride) & lateral hip tilt
      this.pelvis.position.y = 0.95 + Math.abs(c) * 0.026;
      this.pelvis.rotation.z = s * 0.022; // lateral sway
      this.pelvis.rotation.y = -s * 0.045; // pelvic twist

      // Torso counter-twist & slight forward momentum lean
      this.spine.rotation.y = s * 0.038;
      this.spine.rotation.x = -0.03; // natural subtle lean

      // Opposite arm swing with natural resting elbow bend
      this.leftShoulder.rotation.x = -s * 0.38;
      this.leftShoulder.rotation.z = 0.08;
      this.leftForearm.rotation.x = -0.25 - Math.max(0, -s) * 0.25;

      this.rightShoulder.rotation.x = s * 0.38;
      this.rightShoulder.rotation.z = -0.08;
      this.rightForearm.rotation.x = -0.25 - Math.max(0, s) * 0.25;

      // Footstep sound at strike
      if (Math.abs(s) > 0.94 && time - this.lastStepTime > 0.32) {
        audio.playFootstep();
        this.lastStepTime = time;
      }

    } else if (this.state === 'approaching' || this.state === 'standing') {
      // Smoothly damp all joints back to natural relaxed standing posture
      const dampFactor = Math.min(1.0, delta * 7.0);

      this.leftHip.rotation.x = THREE.MathUtils.lerp(this.leftHip.rotation.x, 0, dampFactor);
      this.rightHip.rotation.x = THREE.MathUtils.lerp(this.rightHip.rotation.x, 0, dampFactor);
      this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, 0, dampFactor);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0, dampFactor);
      this.leftFoot.rotation.x = THREE.MathUtils.lerp(this.leftFoot.rotation.x, 0, dampFactor);
      this.rightFoot.rotation.x = THREE.MathUtils.lerp(this.rightFoot.rotation.x, 0, dampFactor);

      this.leftShoulder.rotation.x = THREE.MathUtils.lerp(this.leftShoulder.rotation.x, 0, dampFactor);
      this.leftShoulder.rotation.z = THREE.MathUtils.lerp(this.leftShoulder.rotation.z, 0.05, dampFactor);
      this.leftForearm.rotation.x = THREE.MathUtils.lerp(this.leftForearm.rotation.x, -0.15, dampFactor);

      this.rightShoulder.rotation.x = THREE.MathUtils.lerp(this.rightShoulder.rotation.x, 0, dampFactor);
      this.rightShoulder.rotation.z = THREE.MathUtils.lerp(this.rightShoulder.rotation.z, -0.05, dampFactor);
      this.rightForearm.rotation.x = THREE.MathUtils.lerp(this.rightForearm.rotation.x, -0.15, dampFactor);

      this.pelvis.position.y = THREE.MathUtils.lerp(this.pelvis.position.y, 0.95, dampFactor);
      this.pelvis.rotation.z = THREE.MathUtils.lerp(this.pelvis.rotation.z, 0, dampFactor);
      this.pelvis.rotation.y = THREE.MathUtils.lerp(this.pelvis.rotation.y, 0, dampFactor);
      this.spine.rotation.x = THREE.MathUtils.lerp(this.spine.rotation.x, 0, dampFactor);
      this.spine.rotation.y = THREE.MathUtils.lerp(this.spine.rotation.y, 0, dampFactor);

      // Realistic subtle human breathing & idle micro-sway
      const breath = Math.sin(time * 1.5) * 0.012;
      this.chest.position.y = 0.32 + breath;
      this.head.rotation.y = Math.sin(time * 0.45) * 0.04;
      this.head.rotation.x = Math.sin(time * 0.8) * 0.02;

    } else if (this.state === 'working') {
      // Natural seated typing posture
      const breath = Math.sin(time * 1.5) * 0.01;
      const headNod = Math.sin(time * 0.9) * 0.018;
      this.chest.position.y = 0.32 + breath;
      this.head.rotation.x = 0.20 + headNod;
      this.head.rotation.y = Math.sin(time * 0.4) * 0.04;

      const kL = Math.sin(time * 8.0) * 0.035;
      const kR = Math.cos(time * 7.5) * 0.035;
      this.leftShoulder.rotation.x = -0.72 + kL * 0.15;
      this.leftShoulder.rotation.z = 0.14;
      this.leftForearm.rotation.x = -0.88 + kL;

      this.rightShoulder.rotation.x = -0.70 + kR * 0.15;
      this.rightShoulder.rotation.z = -0.14;
      this.rightForearm.rotation.x = -0.86 + kR;

      if (Math.random() < 0.015) audio.playKeyClick();
    } else {
      // Idle standing
      const breath = Math.sin(time * 1.5) * 0.012;
      this.chest.position.y = 0.32 + breath;
      this.head.rotation.y = Math.sin(time * 0.45) * 0.04;
      this.head.rotation.x = Math.sin(time * 0.8) * 0.02;
    }
  }

  // Smoothly position character into a seated working posture
  sitAt(x, z, facingAngle) {
    this.state = 'working';
    this.group.position.set(x, 0, z);
    this.targetRotationY = facingAngle;
    this.currentRotationY = facingAngle;
    this.group.rotation.y = facingAngle;

    this.pelvis.position.y = 0.58;
    this.pelvis.rotation.set(0, 0, 0);
    this.spine.rotation.set(0, 0, 0);

    // Seated knees & hips at 90 deg
    this.leftHip.rotation.x = -Math.PI / 2 + 0.06;
    this.rightHip.rotation.x = -Math.PI / 2 + 0.06;
    this.leftKnee.rotation.x = Math.PI / 2 - 0.06;
    this.rightKnee.rotation.x = Math.PI / 2 - 0.06;
    this.leftFoot.rotation.x = 0;
    this.rightFoot.rotation.x = 0;

    // Resting typing arms
    this.leftShoulder.rotation.set(-0.72, 0, 0.14);
    this.leftForearm.rotation.set(-0.88, 0, 0);
    this.rightShoulder.rotation.set(-0.70, 0, -0.14);
    this.rightForearm.rotation.set(-0.86, 0, 0);
  }

  standUp() {
    this.state = 'standing';
    this.pelvis.position.y = 0.95;
    this.pelvis.rotation.set(0, 0, 0);
    this.spine.rotation.set(0, 0, 0);
  }
}
