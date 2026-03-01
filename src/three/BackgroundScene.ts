import * as THREE from 'three';

export class BackgroundScene {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private particles: THREE.Points;
  private animationId: number | null = null;
  private enabled = true;

  constructor(container: HTMLElement, mode: 'light' | 'dark' = 'dark') {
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

    this.particles = this.createParticles(mode);
    this.scene.add(this.particles);

    this.animate();
  }

  private createParticles(mode: 'light' | 'dark'): THREE.Points {
    const count = 500;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 10;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const color = mode === 'dark' ? 0x8b7cf7 : 0x6c5ce7;
    const material = new THREE.PointsMaterial({
      size: 0.02,
      color,
      transparent: true,
      opacity: mode === 'dark' ? 0.6 : 0.3,
      blending: THREE.AdditiveBlending,
    });

    return new THREE.Points(geometry, material);
  }

  private animate = () => {
    if (!this.enabled) return;
    this.animationId = requestAnimationFrame(this.animate);

    const positions = this.particles.geometry.attributes.position
      .array as Float32Array;
    const time = Date.now() * 0.0003;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 1] += Math.sin(time + positions[i]) * 0.001;
    }
    this.particles.geometry.attributes.position.needsUpdate = true;
    this.particles.rotation.y += 0.0002;

    this.renderer.render(this.scene, this.camera);
  };

  setTheme(mode: 'light' | 'dark') {
    const material = this.particles.material as THREE.PointsMaterial;
    material.color.setHex(mode === 'dark' ? 0x8b7cf7 : 0x6c5ce7);
    material.opacity = mode === 'dark' ? 0.6 : 0.3;
  }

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
