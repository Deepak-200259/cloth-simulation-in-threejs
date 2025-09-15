import * as THREE from "three";

export default class PBDCloth {
  constructor(scene, Nx = 15, Ny = 15, clothSize = 1) {
    this.scene = scene;
    this.Nx = Nx;
    this.Ny = Ny;
    this.clothSize = clothSize;
    this.distance = clothSize / Nx;

    this.iterations = 15;
    this.gravity = new THREE.Vector3(0, -9.8, 0);
    this.timeStep = 1 / 120;
    this.damping = 0.98;

    this.createParticles();
    this.createConstraints();
    this.createMesh();

    this.sphereRadius = 0.15;
    this.spherePos = new THREE.Vector3();
    this.sphereMesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.sphereRadius, 32, 32),
      new THREE.MeshPhongMaterial({ color: 0x00ff00 })
    );
    this.scene.add(this.sphereMesh);
  }

  createParticles() {
    this.particles = [];
    for (let j = 0; j <= this.Ny; j++) {
      for (let i = 0; i <= this.Nx; i++) {
        const pos = new THREE.Vector3(
          (i - this.Nx / 2) * this.distance,
          0,
          (j - this.Ny / 2) * this.distance
        );
        this.particles.push({
          position: pos.clone(),
          prevPosition: pos.clone(),
          acceleration: new THREE.Vector3(),
          invMass: j === this.Ny ? 0 : 1, // Pin top row
        });
      }
    }
  }

  index(i, j) {
    return j * (this.Nx + 1) + i;
  }

  createConstraints() {
    this.constraints = [];
    for (let j = 0; j <= this.Ny; j++) {
      for (let i = 0; i <= this.Nx; i++) {
        if (i < this.Nx) {
          this.constraints.push([this.index(i, j), this.index(i + 1, j), this.distance]);
        }
        if (j < this.Ny) {
          this.constraints.push([this.index(i, j), this.index(i, j + 1), this.distance]);
        }
      }
    }
  }

  simulate() {
    const dt = this.timeStep;

    // Verlet integration + gravity + damping
    for (const p of this.particles) {
      if (p.invMass === 0) continue;

      p.acceleration.copy(this.gravity);

      const temp = p.position.clone();

      // Velocity = position - previous position
      let velocity = p.position.clone().sub(p.prevPosition).multiplyScalar(this.damping);

      // new position = current + velocity + a*dt^2
      p.position.add(velocity).add(p.acceleration.clone().multiplyScalar(dt * dt));

      p.prevPosition.copy(temp);

      // NaN check
      if (
        isNaN(p.position.x) ||
        isNaN(p.position.y) ||
        isNaN(p.position.z)
      ) {
        console.warn("NaN detected in particle position, resetting");
        p.position.copy(temp);
        p.prevPosition.copy(temp);
      }
    }

    // Solve constraints
    for (let iter = 0; iter < this.iterations; iter++) {
      for (const [i1, i2, restLength] of this.constraints) {
        const p1 = this.particles[i1];
        const p2 = this.particles[i2];

        const delta = p2.position.clone().sub(p1.position);
        const dist = delta.length();
        if (dist === 0) continue;

        const diff = (dist - restLength) / dist;

        const w1 = p1.invMass;
        const w2 = p2.invMass;
        const wSum = w1 + w2;
        if (wSum === 0) continue;

        if (w1 !== 0) {
          p1.position.add(delta.clone().multiplyScalar(-diff * (w1 / wSum)));
        }
        if (w2 !== 0) {
          p2.position.add(delta.clone().multiplyScalar(diff * (w2 / wSum)));
        }
      }

      this.handleSphereCollision();
    }
  }

  handleSphereCollision() {
    for (const p of this.particles) {
      if (p.invMass === 0) continue;

      const dir = p.position.clone().sub(this.spherePos);
      const dist = dir.length();

      if (dist < this.sphereRadius) {
        dir.normalize();
        p.position.copy(this.spherePos.clone().add(dir.multiplyScalar(this.sphereRadius)));
      }
    }
  }

  updateMesh() {
    const posAttr = this.geometry.attributes.position;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i].position;
      posAttr.setXYZ(i, p.x, p.y, p.z);
    }
    posAttr.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  update(time) {
    this.spherePos.set(
      this.sphereRadius * 3 * Math.sin(time / 1000),
      0.15,
      this.sphereRadius * 3 * Math.cos(time / 1000)
    );
    this.sphereMesh.position.copy(this.spherePos);

    this.simulate();
    this.updateMesh();
  }

  createMesh() {
    this.geometry = new THREE.PlaneGeometry(this.clothSize, this.clothSize, this.Nx, this.Ny);
    this.geometry.rotateX(-Math.PI / 2);

    this.material = new THREE.MeshPhongMaterial({
      color: 0xff0000,
      side: THREE.DoubleSide,
      wireframe: true,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);
  }
}
