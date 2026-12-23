import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const palette = [0x9a83ff, 0x4ecdc4, 0xffb86b, 0x77a7ff, 0xe78ac3];
const geometries = [
  () => new THREE.SphereGeometry(1.02, 48, 32),
  () => new THREE.TorusKnotGeometry(.72, .25, 120, 16),
  () => new THREE.OctahedronGeometry(1.12, 1),
  () => new THREE.ConeGeometry(.9, 1.8, 6),
  () => new THREE.DodecahedronGeometry(1.08, 0)
];

export default function SceneCanvas({ sceneIndex = 0, format = '16:9' }) {
  const host = useRef(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let frame;
    let renderer;
    let observer;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#17172a');
    scene.fog = new THREE.Fog('#17172a', 8, 20);
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
    camera.position.set(0, 0, 7);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    node.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0x9b9bff, 1.7));
    const key = new THREE.PointLight(0x9b80ff, 35, 18);
    key.position.set(3, 4, 5);
    scene.add(key);
    const fill = new THREE.PointLight(0x3dd6c6, 20, 15);
    fill.position.set(-4, -2, 3);
    scene.add(fill);

    const group = new THREE.Group();
    scene.add(group);
    const color = palette[((sceneIndex % palette.length) + palette.length) % palette.length];
    const core = new THREE.Mesh(geometries[((sceneIndex % geometries.length) + geometries.length) % geometries.length](), new THREE.MeshStandardMaterial({
      color, metalness: .38, roughness: .24, emissive: color, emissiveIntensity: .12, flatShading: sceneIndex === 2
    }));
    group.add(core);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, .035, 12, 100), new THREE.MeshStandardMaterial({ color: 0xc5b7ff, metalness: .6, roughness: .3 }));
    ring.rotation.x = .9;
    ring.rotation.y = .25;
    group.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2, .018, 8, 100), new THREE.MeshStandardMaterial({ color: 0x56d9cf, metalness: .5, roughness: .35 }));
    ring2.rotation.x = 1.3;
    ring2.rotation.y = -.5;
    group.add(ring2);

    const orbiters = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 16), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : color, emissive: color, emissiveIntensity: .25 }));
      dot.position.set(Math.cos(angle) * 2.15, Math.sin(angle) * 2.15, Math.sin(angle * 2) * .35);
      orbiters.add(dot);
    }
    group.add(orbiters);

    const stars = new THREE.Group();
    for (let i = 0; i < 55; i++) {
      const point = new THREE.Mesh(new THREE.SphereGeometry(.012 + (i % 3) * .006, 6, 6), new THREE.MeshBasicMaterial({ color: 0xaaa4db, transparent: true, opacity: .55 }));
      point.position.set((Math.random() - .5) * 10, (Math.random() - .5) * 6, (Math.random() - .5) * 5 - 1);
      stars.add(point);
    }
    scene.add(stars);

    const resize = () => {
      const width = Math.max(node.clientWidth, 1);
      const height = Math.max(node.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();

    const clock = new THREE.Clock();
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();
      group.rotation.y = time * (sceneIndex === 2 ? .42 : .28);
      group.rotation.x = Math.sin(time * .35) * .13;
      ring.rotation.z = time * .22;
      ring2.rotation.z = -time * .16;
      core.scale.setScalar(1 + Math.sin(time * 1.4) * .025);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scene.traverse(object => {
        object.geometry?.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
          else object.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [sceneIndex]);

  return <div className={`scene-canvas ${format === '9:16' ? 'portrait' : ''}`} ref={host} aria-label={`Animated 3D preview for scene ${sceneIndex + 1}`} />;
}
