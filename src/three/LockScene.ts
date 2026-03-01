import * as THREE from 'three';

export class LockScene {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private shapes: THREE.Group;
  private animationId: number | null = null;
  private enabled = true;

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.z = 8;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.shapes = this.createShapes();
    this.scene.add(this.shapes);

    this.animate();
  }

  private createShapes(): THREE.Group {
    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({
      color: 0x8b7cf7,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    });

    // Cubes
    for (let i = 0; i < 4; i++) {
      const geometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
      const mesh = new THREE.Mesh(geometry, material.clone());
      mesh.position.set(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 4
      );
      mesh.userData.speed = 0.002 + Math.random() * 0.003;
      mesh.userData.axis = new THREE.Vector3(
        Math.random(),
        Math.random(),
        Math.random()
      ).normalize();
      group.add(mesh);
    }

    // Spheres
    for (let i = 0; i < 3; i++) {
      const geometry = new THREE.SphereGeometry(0.4, 12, 8);
      const mesh = new THREE.Mesh(geometry, material.clone());
      mesh.position.set(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 4
      );
      mesh.userData.speed = 0.001 + Math.random() * 0.003;
      mesh.userData.axis = new THREE.Vector3(
        Math.random(),
        Math.random(),
        Math.random()
      ).normalize();
      group.add(mesh);
    }

    // Tori
    for (let i = 0; i < 3; i++) {
      const geometry = new THREE.TorusGeometry(0.4, 0.15, 8, 16);
      const mesh = new THREE.Mesh(geometry, material.clone());
      mesh.position.set(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 4
      );
      mesh.userData.speed = 0.001 + Math.random() * 0.004;
      mesh.userData.axis = new THREE.Vector3(
        Math.random(),
        Math.random(),
        Math.random()
      ).normalize();
      group.add(mesh);
    }

    return group;
  }

  private animate = () => {
    if (!this.enabled) return;
    this.animationId = requestAnimationFrame(this.animate);

    const time = Date.now() * 0.0005;

    this.shapes.children.forEach((mesh, i) => {
      const speed = mesh.userData.speed as number;
      const axis = mesh.userData.axis as THREE.Vector3;
      mesh.rotateOnAxis(axis, speed);
      mesh.position.y += Math.sin(time + i) * 0.001;
      mesh.position.x += Math.cos(time + i * 0.5) * 0.0005;
    });

    this.renderer.render(this.scene, this.camera);
  };

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled && !this.animationId) this.animate();
    if (!enabled && this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  dispose() {
    this.setEnabled(false);
    this.shapes.children.forEach((mesh) => {
      if (mesh instanceof THREE.Mesh) {
        mesh.geometry.dispose();
        (mesh.material as THREE.MeshBasicMaterial).dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
