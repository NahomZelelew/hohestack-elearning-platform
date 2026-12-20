import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';

function makeWireChevron(direction, track, limeHex) {
  const group = new THREE.Group();
  const len = 0.85;
  const thick = 0.11;
  const depth = 0.14;
  const angle = Math.PI / 4.8;

  const armGeo = track(new THREE.BoxGeometry(len, thick, depth));
  const fillMat = track(new THREE.MeshBasicMaterial({ color: limeHex, transparent: true, opacity: 0.12 }));
  const edgeGeo = track(new THREE.EdgesGeometry(armGeo));
  const edgeMat = track(new THREE.LineBasicMaterial({ color: limeHex, transparent: true, opacity: 0.82 }));

  const makeArm = (rotZ, yOff) => {
    const arm = new THREE.Group();
    arm.add(new THREE.Mesh(armGeo, fillMat));
    arm.add(new THREE.LineSegments(edgeGeo, edgeMat));
    arm.rotation.z = rotZ;
    arm.position.y = yOff;
    return arm;
  };

  const shift = Math.sin(angle) * (len * 0.44);
  group.add(makeArm(direction * angle, shift));
  group.add(makeArm(-direction * angle, -shift));
  return { group, fillMat, edgeMat };
}

export default function HeroScene3D({ className = '' }) {
  const mountRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const isLight = theme === 'light';
    const LIME = isLight ? 0x466000 : 0xc6f432;
    const SLATE = isLight ? 0xd5d8cc : 0x2a2a2e;
    const WHITE = isLight ? 0x14160f : 0xffffff;


    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const disposables = [];
    const track = (item) => {
      disposables.push(item);
      return item;
    };

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Centerpiece: 3D Wireframe Code Editor & Output Frame
    const core = new THREE.Group();
    root.add(core);

    const editorGeo = track(new THREE.BoxGeometry(2.3, 1.5, 0.08));
    const editorFill = track(new THREE.MeshBasicMaterial({ color: 0x131315, transparent: true, opacity: 0.8 }));
    const editorEdges = track(new THREE.EdgesGeometry(editorGeo));
    const editorLine = track(new THREE.LineBasicMaterial({ color: LIME, transparent: true, opacity: 0.72 }));
    const editorCard = new THREE.Group();
    editorCard.add(new THREE.Mesh(editorGeo, editorFill));
    editorCard.add(new THREE.LineSegments(editorEdges, editorLine));
    core.add(editorCard);

    const limeBarMat = track(new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.82 }));
    const whiteBarMat = track(new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.5 }));
    const slateBarMat = track(new THREE.MeshBasicMaterial({ color: 0x52525b, transparent: true, opacity: 0.7 }));

    const lines = [
      { w: 0.75, x: -0.55, y: 0.42, mat: limeBarMat },
      { w: 1.25, x: -0.18, y: 0.18, mat: whiteBarMat },
      { w: 0.95, x: -0.32, y: -0.06, mat: slateBarMat },
      { w: 1.4, x: -0.1, y: -0.3, mat: limeBarMat },
      { w: 0.65, x: -0.6, y: -0.52, mat: whiteBarMat },
    ];
    const barMeshes = lines.map((l) => {
      const geo = track(new THREE.PlaneGeometry(l.w, 0.065));
      const mesh = new THREE.Mesh(geo, l.mat);
      mesh.position.set(l.x, l.y, 0.06);
      editorCard.add(mesh);
      return mesh;
    });

    const previewGeo = track(new THREE.PlaneGeometry(2.1, 1.35));
    const previewEdges = track(new THREE.EdgesGeometry(previewGeo));
    const previewLine = track(new THREE.LineBasicMaterial({ color: WHITE, transparent: true, opacity: 0.3 }));
    const previewLayer = new THREE.LineSegments(previewEdges, previewLine);
    previewLayer.position.set(0.28, -0.22, -0.45);
    core.add(previewLayer);
    const leftChev = makeWireChevron(1, track, LIME);
    leftChev.group.position.set(-1.65, 0, 0.18);
    const rightChev = makeWireChevron(-1, track, LIME);
    rightChev.group.position.set(1.65, 0, 0.18);
    core.add(leftChev.group, rightChev.group);

    // 2. Concentric Orbital Rings
    const ringConfigs = [
      { radius: 2.8, tube: 0.011, color: WHITE, opacity: 0.5, tilt: [Math.PI / 2.4, 0, 0], speed: 0.22 },
      { radius: 3.4, tube: 0.01, color: SLATE, opacity: 1, tilt: [Math.PI / 3, Math.PI / 5, 0], speed: -0.16 },
      { radius: 4.0, tube: 0.008, color: WHITE, opacity: 0.28, tilt: [Math.PI / 1.9, -Math.PI / 4, 0], speed: 0.11 },
    ];

    const rings = ringConfigs.map((cfg) => {
      const geo = track(new THREE.TorusGeometry(cfg.radius, cfg.tube, 8, 180));
      const mat = track(new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: cfg.opacity }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(...cfg.tilt);
      root.add(mesh);
      return { mesh, speed: cfg.speed };
    });

    // 3. Floating Octahedron Nodes
    const nodeGeo = track(new THREE.OctahedronGeometry(0.065, 0));
    const nodeMatWhite = track(new THREE.MeshBasicMaterial({ color: WHITE }));
    const nodeMatLime = track(new THREE.MeshBasicMaterial({ color: LIME }));
    const nodeMatSlate = track(new THREE.MeshBasicMaterial({ color: 0x4a4a52 }));
    const nodeMats = [nodeMatWhite, nodeMatSlate, nodeMatLime];

    const nodes = [];
    const nodeGroup = new THREE.Group();
    root.add(nodeGroup);
    for (let i = 0; i < 44; i += 1) {
      const mesh = new THREE.Mesh(nodeGeo, nodeMats[i % 7 === 0 ? 2 : i % 2]);
      const r = 2.7 + Math.random() * 2.3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const base = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      );
      mesh.position.copy(base);
      mesh.scale.setScalar(0.6 + Math.random() * 1.3);
      nodeGroup.add(mesh);
      nodes.push({ mesh, base, phase: Math.random() * Math.PI * 2, amp: 0.1 + Math.random() * 0.18 });
    }

    // 4. Ambient Star-Dust Particles
    const dustCount = 200;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const r = 4.5 + Math.random() * 4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dustPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      dustPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = track(
      new THREE.PointsMaterial({ color: WHITE, size: 0.025, transparent: true, opacity: 0.45, sizeAttenuation: true }),
    );
    const dust = new THREE.Points(dustGeo, dustMat);
    root.add(dust);

    const pointer = { x: 0, y: 0 };
    const smooth = { x: 0, y: 0, scroll: 0, hover: 0 };
    let isHovered = false;

    const resize = () => {
      const { clientWidth, clientHeight } = mount;
      if (!clientWidth || !clientHeight) return;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      camera.position.z = clientWidth / clientHeight < 0.85 ? 11.5 : 9;
      camera.updateProjectionMatrix();
    };

    const onPointerMove = (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onMouseEnter = () => { isHovered = true; };
    const onMouseLeave = () => { isHovered = false; };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    mount.addEventListener('mouseenter', onMouseEnter);
    mount.addEventListener('mouseleave', onMouseLeave);

    const clock = new THREE.Clock();
    let frameId = 0;
    let visible = true;
    let reduced = reduceMotion.matches;

    const renderFrame = () => {
      const t = clock.getElapsedTime();
      const motion = reduced ? 0 : 1;

      const targetScroll = Math.min(Math.max(window.scrollY / 520, 0), 1) * motion;
      const targetHover = (isHovered ? 1 : 0) * motion;
      smooth.scroll += (targetScroll - smooth.scroll) * 0.07;
      smooth.hover += (targetHover - smooth.hover) * 0.08;
      smooth.x += (pointer.x * motion - smooth.x) * 0.05;
      smooth.y += (pointer.y * motion - smooth.y) * 0.05;

      root.rotation.y = smooth.x * 0.55 + Math.sin(t * 0.25) * 0.14 * motion + smooth.scroll * 0.4;
      root.rotation.x = smooth.y * 0.38 + Math.cos(t * 0.2) * 0.08 * motion;
      root.position.y = Math.sin(t * 0.6) * 0.12 * motion;
      const h = smooth.hover;
      editorLine.opacity = 0.72 + h * 0.28;
      limeBarMat.opacity = 0.82 + h * 0.18;
      leftChev.edgeMat.opacity = 0.82 + h * 0.18;
      rightChev.edgeMat.opacity = 0.82 + h * 0.18;
      leftChev.fillMat.opacity = 0.12 + h * 0.14;
      rightChev.fillMat.opacity = 0.12 + h * 0.14;

      core.rotation.y = Math.sin(t * 0.45) * 0.18 * motion;
      core.scale.setScalar(1 + h * 0.05);
      previewLayer.position.z = -0.45 - smooth.scroll * 0.85 - h * 0.2;
      leftChev.group.position.x = -1.65 - smooth.scroll * 0.45 - h * 0.22;
      rightChev.group.position.x = 1.65 + smooth.scroll * 0.45 + h * 0.22;

      barMeshes.forEach((bar, i) => {
        bar.scale.x = 1 + Math.sin(t * (2 + h * 1.5) + i) * (0.05 + h * 0.04) * motion;
      });

      const ringBoost = 1 + h * 1.6;
      rings.forEach(({ mesh, speed }) => {
        mesh.rotation.z += speed * 0.01 * ringBoost * motion;
      });

      nodeGroup.rotation.y = t * 0.05 * motion;
      nodes.forEach(({ mesh, base, phase, amp }) => {
        mesh.position.set(
          base.x + Math.sin(t * 0.7 + phase) * amp * motion,
          base.y + Math.cos(t * 0.6 + phase) * amp * motion,
          base.z + Math.sin(t * 0.5 + phase * 1.3) * amp * motion,
        );
        mesh.rotation.x = t * 0.5 * motion + phase;
        mesh.rotation.y = t * 0.4 * motion;
      });

      dust.rotation.y = -t * 0.015 * motion;

      renderer.render(scene, camera);
    };

    const loop = () => {
      frameId = requestAnimationFrame(loop);
      if (visible) renderFrame();
    };

    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0 },
    );
    intersection.observe(mount);

    const onMotionChange = (event) => {
      reduced = event.matches;
      if (reduced) {
        smooth.x = 0;
        smooth.y = 0;
        smooth.scroll = 0;
        smooth.hover = 0;
      }
    };
    reduceMotion.addEventListener('change', onMotionChange);

    if (reduced) renderFrame();
    loop();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', onPointerMove);
      mount.removeEventListener('mouseenter', onMouseEnter);
      mount.removeEventListener('mouseleave', onMouseLeave);
      reduceMotion.removeEventListener('change', onMotionChange);
      resizeObserver.disconnect();
      intersection.disconnect();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return <div ref={mountRef} className={`h-full w-full ${className}`} aria-hidden="true" />;
}