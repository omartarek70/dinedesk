import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type Kind = 'dine' | 'pos' | 'gym' | 'people' | 'car' | 'edu';

function mat(color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.4, ...o });
}
function wire(mesh: THREE.Mesh, color: string, opacity = 0.35) {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  mesh.add(l);
}
function cyl(r: number, h: number, c: string, o?: Partial<THREE.MeshStandardMaterialParameters>, seg = 40) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(c, o));
}
function box(w: number, h: number, d: number, c: string, o?: Partial<THREE.MeshStandardMaterialParameters>) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o));
}

function build(kind: Kind, accent: string, anim: Array<(t: number) => void>): THREE.Group {
  const g = new THREE.Group();
  const dark = '#2a2a33';
  if (kind === 'dine') {
    const plate = cyl(1.5, 0.08, '#f4efe9', { metalness: 0.1, roughness: 0.3 }); g.add(plate);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 12, 60), mat('#e9dfd3')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.04; g.add(rim);
    const dome = new THREE.Group();
    const half = new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat(accent, { metalness: 0.7, roughness: 0.2 }));
    half.position.y = 0.05; dome.add(half);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), mat('#f8d8b8', { metalness: 0.8 })); knob.position.y = 1.35; dome.add(knob);
    const base = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 10, 60), mat('#f8d8b8', { metalness: 0.8 })); base.rotation.x = Math.PI / 2; base.position.y = 0.06; dome.add(base);
    g.add(dome); anim.push(t => { dome.position.y = Math.max(0, Math.sin(t * 0.8)) * 0.9; dome.rotation.y = Math.sin(t * 0.8) * 0.4; });
    for (const s of [-1, 1]) {
      const k = new THREE.Group();
      const handle = cyl(0.05, 1.6, '#d9d9df', { metalness: 0.9 }, 12); k.add(handle);
      const head = box(0.3, 0.7, 0.04, '#d9d9df', { metalness: 0.9 }); head.position.y = 0.95; k.add(head);
      k.position.set(s * 2.4, 0.3, 0); k.rotation.z = s * 0.25; k.rotation.x = 0.5; g.add(k);
      anim.push(t => { k.position.y = 0.3 + Math.sin(t * 1.2 + s) * 0.15; k.rotation.y = t * 0.6 * s; });
    }
    g.position.y = -0.5;
  } else if (kind === 'pos') {
    const base = box(2.2, 0.15, 1.6, dark); base.position.y = -0.7; g.add(base);
    const neck = box(0.25, 0.9, 0.2, dark); neck.position.set(0, -0.2, -0.4); g.add(neck);
    const screen = box(2.4, 1.6, 0.14, '#17171c'); screen.position.set(0, 0.7, -0.4); screen.rotation.x = -0.12; g.add(screen);
    wire(screen, accent, 0.8);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.35 }));
    disp.position.set(0, 0, 0.075); screen.add(disp);
    const bars: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.85 })); b.position.set(-0.7 + i * 0.35, -0.5, 0.09); b.geometry.translate(0, 0.5, 0); screen.add(b); bars.push(b); }
    anim.push(t => bars.forEach((b, i) => { b.scale.y = 0.25 + (Math.sin(t * 1.4 + i * 1.1) * 0.5 + 0.5) * 0.9; }));
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6, 1, 6), new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide, roughness: 0.9 }));
    paper.position.set(1.7, 0.2, 0.3); g.add(paper);
    anim.push(t => { paper.position.y = 0.2 + Math.sin(t * 0.9) * 0.2; paper.rotation.y = Math.sin(t * 0.5) * 0.5; paper.rotation.z = 0.1; });
    for (let i = 0; i < 4; i++) { const c = cyl(0.28, 0.07, '#f5c542', { metalness: 0.9, roughness: 0.2 }); c.position.set(-1.8, -0.55 + i * 0.1, 0.4); g.add(c); }
    const flying = cyl(0.28, 0.07, '#f5c542', { metalness: 0.9, roughness: 0.2 }); g.add(flying);
    anim.push(t => { flying.position.set(-1.8, 0.2 + Math.abs(Math.sin(t * 1.5)) * 0.9, 0.4); flying.rotation.x = t * 4; });
  } else if (kind === 'gym') {
    const bar = cyl(0.09, 3.4, '#cfd3d8', { metalness: 0.95 }, 20); bar.rotation.z = Math.PI / 2; g.add(bar);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const r = 0.95 - i * 0.18, w = 0.2 + (i === 0 ? 0.05 : 0);
        const p = cyl(r, w, i === 0 ? dark : accent, { metalness: 0.5 }, 48); p.rotation.z = Math.PI / 2; p.position.x = s * (1.1 + i * 0.24); g.add(p);
      }
    }
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.4 + i * 0.5, 0.025, 8, 100), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5 - i * 0.12 })); g.add(t); anim.push(tm => { t.rotation.x = tm * (0.3 + i * 0.12); t.rotation.y = tm * 0.2; }); }
    g.rotation.z = 0.35;
    const pulse = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.03, 8, 60), new THREE.MeshBasicMaterial({ color: accent, transparent: true })); g.add(pulse);
    anim.push(t => { const k = (t % 2) / 2; pulse.scale.setScalar(1 + k * 1.8); (pulse.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - k); });
  } else if (kind === 'people') {
    const pts: THREE.Vector3[] = [new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(-1.9, -0.4, 0), new THREE.Vector3(0, -0.5, 0.6), new THREE.Vector3(1.9, -0.4, 0)];
    const cols = [accent, '#93c5fd', '#bfdbfe', '#60a5fa'];
    pts.forEach((p, i) => {
      const person = new THREE.Group();
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 20), mat(cols[i], { metalness: 0.2 })); head.position.y = 0.55; person.add(head);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.45, 8, 20), mat(cols[i], { metalness: 0.2 })); person.add(body);
      person.position.copy(p); person.scale.setScalar(i === 0 ? 1.25 : 1); g.add(person);
      anim.push(t => { person.position.y = p.y + Math.sin(t * 1.1 + i * 1.7) * 0.12; });
    });
    for (let i = 1; i < pts.length; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([pts[0], pts[i]]);
      g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.6 })));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: '#fff' })); g.add(dot);
      anim.push(t => { dot.position.lerpVectors(pts[0], pts[i], (t * 0.4 + i * 0.3) % 1); });
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.02, 8, 100), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.35 })); ring.rotation.x = Math.PI / 2; ring.position.y = -1.2; g.add(ring);
  } else if (kind === 'car') {
    const body = box(3, 0.6, 1.4, accent, { metalness: 0.8, roughness: 0.25 }); g.add(body);
    const cabin = box(1.6, 0.55, 1.25, '#dbeafe', { metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.8 }); cabin.position.set(-0.1, 0.55, 0); g.add(cabin);
    for (const x of [-1, 1]) for (const z of [-0.75, 0.75]) {
      const w = cyl(0.38, 0.28, '#15151a', { metalness: 0.2 }, 28); w.rotation.x = Math.PI / 2; w.position.set(x, -0.3, z); g.add(w);
      const hub = cyl(0.2, 0.3, '#cfd3d8', { metalness: 0.95 }, 16); hub.rotation.x = Math.PI / 2; hub.position.set(x, -0.3, z); g.add(hub);
    }
    for (const z of [-0.45, 0.45]) { const l = box(0.06, 0.12, 0.28, '#fff7c2', { emissive: '#fff3a0', emissiveIntensity: 1 }); l.position.set(1.5, 0.05, z); g.add(l); }
    const road = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.02, 8, 120), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.4 })); road.rotation.x = Math.PI / 2; road.position.y = -0.7; g.add(road);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 16), mat('#fbbf24', { metalness: 0.2 })); pin.rotation.x = Math.PI; g.add(pin);
    anim.push(t => { pin.position.set(0, 1.6 + Math.sin(t * 2) * 0.12, 0); pin.rotation.y = t * 2; });
    for (let i = 0; i < 12; i++) { const m = box(0.5, 0.02, 0.06, '#fff', { metalness: 0 }); m.position.y = -0.69; const a = (i / 12) * Math.PI * 2; m.position.x = Math.cos(a) * 2.6; m.position.z = Math.sin(a) * 2.6; m.rotation.y = -a + Math.PI / 2; g.add(m); }
    g.scale.setScalar(0.9);
  } else {
    const cap = new THREE.Group();
    const top = box(2.4, 0.1, 2.4, '#1e293b', { metalness: 0.2 }); top.rotation.y = Math.PI / 4; top.position.y = 0.55; cap.add(top);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 0.5, 32), mat('#1e293b', { metalness: 0.2 })); crown.position.y = 0.2; cap.add(crown);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8), mat('#fbbf24', { metalness: 0.9 })); cord.position.set(1.0, 0.0, 0); cap.add(cord);
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mat('#fbbf24', { metalness: 0.9 })); tassel.position.set(1.0, -0.6, 0); cap.add(tassel);
    cap.position.y = 1.0; g.add(cap);
    anim.push(t => { cap.position.y = 1.0 + Math.sin(t * 1.2) * 0.12; cap.rotation.z = Math.sin(t * 0.9) * 0.06; });
    const colors = [accent, '#60a5fa', '#93c5fd', '#1d4ed8'];
    colors.forEach((c, i) => { const b = box(2.2 - i * 0.1, 0.32, 1.5, c, { metalness: 0.2 }); b.position.set(Math.sin(i * 1.7) * 0.12, -0.9 + i * 0.34, 0); b.rotation.y = Math.sin(i * 2.3) * 0.2; g.add(b); const pages = box(2.0 - i * 0.1, 0.24, 1.42, '#fffaf0', { metalness: 0, roughness: 0.9 }); pages.position.copy(b.position); pages.position.x += 0.08; pages.rotation.y = b.rotation.y; g.add(pages); });
    g.position.y = -0.2;
  }
  return g;
}

export default function Scene3D({ kind, accent }: { kind: Kind; accent: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight('#ffffff', 0.9));
    const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(4, 6, 5); scene.add(key);
    const rim = new THREE.PointLight(accent, 30, 20); rim.position.set(-4, 2, -3); scene.add(rim);
    const anim: Array<(t: number) => void> = [];
    const model = build(kind, accent, anim);
    const pivot = new THREE.Group(); pivot.add(model); scene.add(pivot);
    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; };
    addEventListener('pointermove', onMove);
    function resize() {
      const w = el!.clientWidth || 1, h = el!.clientHeight || 1;
      renderer.setSize(w, h); camera.aspect = w / h;
      const wide = w / h > 1;
      camera.position.set(0, 1.2, wide ? 9 : 11.5); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    }
    resize(); addEventListener('resize', resize);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, running = true; const clock = new THREE.Clock();
    function tick() {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      if (!reduce) anim.forEach(f => f(t));
      pivot.rotation.y += ((reduce ? 0 : t * 0.35) + mouse.x * 0.8 - pivot.rotation.y) * 0.05;
      pivot.rotation.x += (mouse.y * 0.3 - pivot.rotation.x) * 0.05;
      renderer.render(scene, camera);
    }
    tick();
    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); running = false; } else if (!running) { running = true; clock.start(); tick(); } };
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis);
      scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; if (mt) (Array.isArray(mt) ? mt : [mt]).forEach(x => x.dispose()); });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [kind, accent]);
  return <div ref={host} className="scene3d" aria-hidden="true" />;
}
