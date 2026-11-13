import * as THREE from 'three';

export class HeadphoneModel {
  constructor(scene, colorId = 'black') {
    this.group = new THREE.Group();
    this._buildGeometry();
    this.setColor(colorId);
    scene.add(this.group);
  }

  _buildGeometry() {
    // Headband: torus arc
    const headband = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.02, 16, 32, Math.PI),
      new THREE.MeshStandardMaterial()
    );
    headband.rotation.z = Math.PI;
    this.group.add(headband);

    // Earcups (left/right)
    [-0.5, 0.5].forEach((x) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.08, 32),
        new THREE.MeshStandardMaterial()
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(x, -0.3, 0);
      this.group.add(cup);
    });

    this._materials = this.group.children.map(c => c.material);
  }

  setColor(colorId) {
    const colors = {
      black: 0x1a1a1a,
      silver: 0xc0c0c0,
      sage: 0x8ea489,
      coral: 0xff7f6a
    };
    this._materials.forEach(m => m.color.setHex(colors[colorId] || colors.black));
  }

  dispose() {
    this.group.parent?.remove(this.group);
  }
}
