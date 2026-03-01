import * as THREE from 'three';

export class SplashScene {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private particles: THREE.Points;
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
    this.camera.position.z = 5;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.particles = this.createParticles();
    this.scene.add(this.particles);

    this.animate();
  }

  private createParticles(): THREE.Points {
    const count = 300;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 6;
      const radius = (i / count) * 3;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      size: 0.04,
      color: 0x8b7cf7,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });

    return new THREE.Points(geometry, material);
  }

  private animate = () => {
    if (!this.enabled) return;
    this.animationId = requestAnimationFrame(this.animate);

    const positions = this.particles.geometry.attributes.position
      .array as Float32Array;
    const time = Date.now() * 0.001;

    for (let i = 0; i < positions.length; i += 3) {
      const idx = i / 3;
      const angle = time + idx * 0.02;
      const radius = (idx / (positions.length / 3)) * 3;
      positions[i] += Math.cos(angle) * 0.002;
      positions[i + 1] += Math.sin(angle) * 0.002;
      positions[i + 2] += Math.sin(time + radius) * 0.001;
    }

    this.particles.geometry.attributes.position.needsUpdate = true;
    this.particles.rotation.z += 0.003;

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
    this.particles.geometry.dispose();
    (this.particles.material as THREE.PointsMaterial).dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
