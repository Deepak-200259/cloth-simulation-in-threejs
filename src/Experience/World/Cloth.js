import Experience from "../Experience";
import * as THREE from "three";
import * as CANNON from "cannon-es";
export default class Cloth {
  Nx = 20;
  Ny = 20;
  mass = 1;
  clothSize = 1;
  distance = this.clothSize / this.Nx;

  constructor() {
    this.experience = new Experience();
    this.resources = this.experience.resources;
    this.tshirt = this.resources.items.tshirt;
    this.tshirt.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material.wireframe = true;
      }
    });
    this.tshirt.scene.scale.set(10, 10, 10);
    this.experience.scene.add(this.tshirt.scene);
    this.setCloth();
    this.sphereSize = 0.1;
    this.movementRadius = 0.2;
    this.setSphere();
    this.modifyCloth();
    this.connectParticles();
  }

  modifyCloth() {
    const shape = new CANNON.Particle();
    this.particles = [];
    for (let i = 0; i < this.Nx + 1; i++) {
      this.particles.push([]);
      for (let j = 0; j < this.Ny + 1; j++) {
        const particle = new CANNON.Body({
          mass: j === this.Ny ? 0 : this.mass,
          shape: shape,
          position: new CANNON.Vec3(
            (i - this.Nx * 0.5) * this.distance,
            (j - this.Ny * 0.5) * this.distance,
            0
          ),
          velocity: new CANNON.Vec3(0, 0, -0.1 * (this.Ny - j)),
        });
        this.particles[i].push(particle);
        this.experience.physicsWorld.addBody(particle);
      }
    }
  }

  connect(i1, j1, i2, j2) {
    this.experience.physicsWorld.addConstraint(
      new CANNON.DistanceConstraint(
        this.particles[i1][j1],
        this.particles[i2][j2],
        this.distance
      )
    );
  }

  connectParticles() {
    for (let i = 0; i < this.Nx + 1; i++) {
      for (let j = 0; j < this.Ny + 1; j++) {
        if (i < this.Nx) {
          this.connect(i, j, i + 1, j);
        }
        if (j < this.Ny) {
          this.connect(i, j, i, j + 1);
        }
      }
    }
  }

  setSphere() {
    const sphereGeo = new THREE.SphereGeometry(this.sphereSize);
    const sphereMat = new THREE.MeshPhongMaterial();

    this.sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    this.experience.scene.add(this.sphereMesh);

    const sphereShape = new CANNON.Sphere(this.sphereSize * 1.3);
    this.sphereBody = new CANNON.Body({ shape: sphereShape });
    this.experience.physicsWorld.addBody(this.sphereBody);
  }
  setCloth() {
    this.clothGeometry = new THREE.PlaneGeometry(1, 1, this.Nx, this.Ny);
    const plane = new THREE.Mesh(
      this.clothGeometry,
      new THREE.MeshPhongMaterial({
        color: 0xff0000,
        wireframe: false,
        side: THREE.DoubleSide,
      })
    );
    this.experience.scene.add(plane);
  }

  updateParticles() {
    for (let i = 0; i < this.Nx + 1; i++) {
      for (let j = 0; j < this.Ny + 1; j++) {
        const index = j * (this.Nx + 1) + i;
        const positionAttribute = this.clothGeometry.attributes.position;
        const position = this.particles[i][this.Ny - j].position;

        positionAttribute.setXYZ(index, position.x, position.y, position.z);
        positionAttribute.needsUpdate = true;
      }
    }
  }

  update() {
    this.updateParticles();
    this.sphereBody &&
      this.sphereBody.position.set(
        this.movementRadius * Math.sin(this.experience.time.current / 1000),
        0,
        this.movementRadius * Math.cos(this.experience.time.current / 1000)
      );

    this.sphereMesh &&
      this.sphereBody &&
      this.sphereMesh.position.copy(this.sphereBody.position);
  }
}
