import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './OpticalShowcase3D.css';

interface AnchorPoint {
  id: string;
  titleIOL: string;
  titleCat: string;
  subIOL: string;
  subCat: string;
  localPos: THREE.Vector3;
  offsetX: number;
  offsetY: number;
  dir: number;
  accentIOL: string;
  accentCat: string;
}

interface PhotonParticle {
  t: number;
  speed: number;
  ry: number;
  rz: number;
  scatterY: number;
  scatterZ: number;
  drop: number;
  baseSize: number;
  phase: number;
}

interface NerveParticle {
  t: number;
  speed: number;
  r: number;
  ang: number;
  size: number;
}

export default function OpticalShowcase3D() {
  const showcaseRef = useRef<HTMLElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cadSvgRef = useRef<SVGSVGElement>(null);
  const cadLabelsRef = useRef<HTMLDivElement>(null);

  const pillCataractRef = useRef<HTMLDivElement>(null);
  const pillIOLRef = useRef<HTMLDivElement>(null);
  const readoutTransRef = useRef<HTMLSpanElement>(null);
  const readoutFocusRef = useRef<HTMLSpanElement>(null);
  const cycleCaptionRef = useRef<HTMLSpanElement>(null);
  const cyclePhaseTagRef = useRef<HTMLSpanElement>(null);
  const cycleBarRef = useRef<HTMLDivElement>(null);

  const footerGridRef = useRef<HTMLDivElement>(null);
  const footerStampGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const showcaseEl = showcaseRef.current;
    const stageBox = stageBoxRef.current;
    const webglCanvas = canvasRef.current;
    const cadSvg = cadSvgRef.current;
    const cadLabels = cadLabelsRef.current;

    if (!showcaseEl || !stageBox || !webglCanvas || !cadSvg || !cadLabels) return;

    const CYCLE_DURATION = 14.0;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const state = {
      inView: true,
      elapsed: 7.5,
      cataractMix: 0,
      lastTs: 0,
      lastPhaseKey: '',
      rafId: null as number | null,
      disposed: false,
    };

    const texturesToDispose: THREE.Texture[] = [];
    const renderTargetsToDispose: THREE.WebGLRenderTarget[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    const trackTex = <T extends THREE.Texture>(t: T): T => {
      texturesToDispose.push(t);
      return t;
    };
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometriesToDispose.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materialsToDispose.push(m);
      return m;
    };

    // High-resolution procedural PBR textures
    function makeScleraTextures() {
      const size = 512;
      const cCol = document.createElement('canvas');
      const cBmp = document.createElement('canvas');
      cCol.width = cBmp.width = size;
      cCol.height = cBmp.height = size;
      const col = cCol.getContext('2d')!;
      const bmp = cBmp.getContext('2d')!;

      col.fillStyle = '#ece8e2';
      col.fillRect(0, 0, size, size);
      bmp.fillStyle = '#808080';
      bmp.fillRect(0, 0, size, size);

      for (let i = 0; i < 6000; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 0.6 + Math.random() * 2.2;
        col.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(182,170,160,0.12)';
        col.beginPath();
        col.arc(x, y, r, 0, Math.PI * 2);
        col.fill();

        const g = Math.random() > 0.5 ? 155 : 100;
        bmp.fillStyle = `rgba(${g},${g},${g},0.22)`;
        bmp.beginPath();
        bmp.arc(x, y, r, 0, Math.PI * 2);
        bmp.fill();
      }

      for (let v = 0; v < 42; v++) {
        let x = Math.random() * size;
        let y = Math.random() * size;
        let a = Math.random() * Math.PI * 2;
        col.strokeStyle = 'rgba(185, 78, 72, 0.19)';
        col.lineWidth = 0.6 + Math.random() * 0.9;
        col.beginPath();
        col.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
          a += (Math.random() - 0.5) * 0.9;
          x += Math.cos(a) * 14;
          y += Math.sin(a) * 14;
          col.lineTo(x, y);
        }
        col.stroke();
      }

      const map = trackTex(new THREE.CanvasTexture(cCol));
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      const bumpMap = trackTex(new THREE.CanvasTexture(cBmp));
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      return { map, bumpMap };
    }

    function makeRetinaTextures() {
      const size = 512;
      const cCol = document.createElement('canvas');
      const cBmp = document.createElement('canvas');
      cCol.width = cBmp.width = size;
      cCol.height = cBmp.height = size;
      const col = cCol.getContext('2d')!;
      const bmp = cBmp.getContext('2d')!;

      const bg = col.createRadialGradient(size * 0.5, size * 0.5, 18, size * 0.5, size * 0.5, size * 0.55);
      bg.addColorStop(0, '#5a1a12');
      bg.addColorStop(0.55, '#340d09');
      bg.addColorStop(1, '#1a0605');
      col.fillStyle = bg;
      col.fillRect(0, 0, size, size);

      bmp.fillStyle = '#787878';
      bmp.fillRect(0, 0, size, size);

      for (let i = 0; i < 5000; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 0.6 + Math.random() * 1.8;
        col.fillStyle = Math.random() > 0.5 ? 'rgba(245, 162, 108, 0.14)' : 'rgba(60, 12, 8, 0.18)';
        col.beginPath();
        col.arc(x, y, r, 0, Math.PI * 2);
        col.fill();

        const g = Math.random() > 0.5 ? 165 : 90;
        bmp.fillStyle = `rgba(${g},${g},${g},0.22)`;
        bmp.beginPath();
        bmp.arc(x, y, r, 0, Math.PI * 2);
        bmp.fill();
      }

      const discX = size * 0.56;
      const discY = size * 0.56;
      for (let b = 0; b < 18; b++) {
        let x = discX;
        let y = discY;
        let ang = (b / 18) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        let lw = 2.4;
        col.strokeStyle = b % 2 === 0 ? 'rgba(218, 52, 42, 0.55)' : 'rgba(130, 22, 26, 0.52)';
        bmp.strokeStyle = 'rgba(210, 210, 210, 0.35)';
        for (let seg = 0; seg < 10; seg++) {
          const nx = x + Math.cos(ang) * 20;
          const ny = y + Math.sin(ang) * 20;
          col.lineWidth = lw;
          col.beginPath();
          col.moveTo(x, y);
          col.lineTo(nx, ny);
          col.stroke();

          bmp.lineWidth = lw;
          bmp.beginPath();
          bmp.moveTo(x, y);
          bmp.lineTo(nx, ny);
          bmp.stroke();

          x = nx;
          y = ny;
          ang += (Math.random() - 0.5) * 0.45;
          lw *= 0.85;
        }
      }

      return {
        map: trackTex(new THREE.CanvasTexture(cCol)),
        bumpMap: trackTex(new THREE.CanvasTexture(cBmp)),
      };
    }

    function makeIrisTextures() {
      const size = 512;
      const cCol = document.createElement('canvas');
      const cBmp = document.createElement('canvas');
      cCol.width = cBmp.width = size;
      cCol.height = cBmp.height = size;
      const col = cCol.getContext('2d')!;
      const bmp = cBmp.getContext('2d')!;

      const base = col.createLinearGradient(0, 0, 0, size);
      base.addColorStop(0, '#0f2922');
      base.addColorStop(0.32, '#1d5c4c');
      base.addColorStop(0.7, '#348970');
      base.addColorStop(0.88, '#a67b3b');
      base.addColorStop(1, '#1a140e');
      col.fillStyle = base;
      col.fillRect(0, 0, size, size);

      bmp.fillStyle = '#808080';
      bmp.fillRect(0, 0, size, size);

      for (let i = 0; i < 420; i++) {
        const x = Math.random() * size;
        const w = 1 + Math.random() * 2.4;
        col.fillStyle = Math.random() > 0.45 ? 'rgba(180, 240, 220, 0.22)' : 'rgba(10, 24, 18, 0.28)';
        col.fillRect(x, 0, w, size);

        const g = Math.random() > 0.5 ? 200 : 55;
        bmp.fillStyle = `rgba(${g},${g},${g},0.35)`;
        bmp.fillRect(x, 0, w, size);
      }

      const map = trackTex(new THREE.CanvasTexture(cCol));
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      const bumpMap = trackTex(new THREE.CanvasTexture(cBmp));
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      return { map, bumpMap };
    }

    function makeCataractTexture() {
      const size = 512;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d')!;

      g.fillStyle = '#d9a44a';
      g.fillRect(0, 0, size, size);

      for (let i = 0; i < 320; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 6 + Math.random() * 34;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, Math.random() > 0.4 ? 'rgba(255, 248, 224, 0.36)' : 'rgba(155, 92, 22, 0.28)');
        gr.addColorStop(1, 'rgba(217, 164, 74, 0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }

      g.strokeStyle = 'rgba(255, 248, 220, 0.32)';
      g.lineWidth = 3;
      for (let i = 0; i < 36; i++) {
        const y = (i / 36) * size;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(size * 0.33, y + Math.sin(i) * 14, size * 0.66, y - Math.cos(i) * 14, size, y);
        g.stroke();
      }

      const tex = trackTex(new THREE.CanvasTexture(c));
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function makeSoftGlowSpriteTexture(innerColor: string, midColor: string) {
      const size = 128;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d')!;
      const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gr.addColorStop(0, innerColor);
      gr.addColorStop(0.28, midColor);
      gr.addColorStop(0.65, 'rgba(240, 178, 72, 0.14)');
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, size, size);
      return trackTex(new THREE.CanvasTexture(c));
    }

    function createStudioEnvMap(renderer: THREE.WebGLRenderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x0e6e9e);

      const topGeo = new THREE.PlaneGeometry(18, 8);
      const topMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const topBox = new THREE.Mesh(topGeo, topMat);
      topBox.position.set(0, 9, 2);
      topBox.rotation.x = Math.PI / 2;
      envScene.add(topBox);

      const leftGeo = new THREE.PlaneGeometry(10, 12);
      const leftMat = new THREE.MeshBasicMaterial({ color: 0xdff5ff, side: THREE.DoubleSide });
      const leftBox = new THREE.Mesh(leftGeo, leftMat);
      leftBox.position.set(-10, 2, 6);
      leftBox.lookAt(0, 0, 0);
      envScene.add(leftBox);

      const rightGeo = new THREE.PlaneGeometry(9, 10);
      const rightMat = new THREE.MeshBasicMaterial({ color: 0xffeab3, side: THREE.DoubleSide });
      const rightBox = new THREE.Mesh(rightGeo, rightMat);
      rightBox.position.set(10, -1, 5);
      rightBox.lookAt(0, 0, 0);
      envScene.add(rightBox);

      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      topGeo.dispose();
      topMat.dispose();
      leftGeo.dispose();
      leftMat.dispose();
      rightGeo.dispose();
      rightMat.dispose();
      renderTargetsToDispose.push(rt);
      return rt.texture;
    }

    // Scene setup
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: webglCanvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const initialRect = stageBox.getBoundingClientRect();
    const camera = new THREE.PerspectiveCamera(
      32,
      Math.max(1, initialRect.width) / Math.max(1, initialRect.height),
      0.1,
      100,
    );
    camera.position.set(0.25, 0.25, 12.6);
    camera.lookAt(-0.15, 0.0, 0);

    scene.environment = createStudioEnvMap(renderer);

    scene.add(new THREE.AmbientLight(0xf0f9ff, 0.52));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(-5, 6, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ce5ff, 0.95);
    rimLight.position.set(6, 4, -4);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xffd073, 0.95, 18);
    warmFill.position.set(-2.5, -3.5, 5);
    scene.add(warmFill);

    const EYE_R = 2.18;
    const BEAM_START_X = -6.1;
    const CORNEA_X = -2.42;
    const IRIS_X = -1.62;
    const LENS_X = -1.24;
    const FOVEA_X = 1.92;
    const FOVEA_Y = 0.03;

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.55, -0.05, 0);
    scene.add(eyeGroup);

    const scleraTex = makeScleraTextures();
    const retinaTex = makeRetinaTextures();
    const irisTex = makeIrisTextures();
    const cataractTex = makeCataractTexture();

    // 1. Sclera hemisphere
    const scleraGeo = trackGeo(new THREE.SphereGeometry(EYE_R, 64, 48, Math.PI, Math.PI, 0.56, Math.PI - 0.56));
    const scleraMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: scleraTex.map,
        bumpMap: scleraTex.bumpMap,
        bumpScale: 0.032,
        roughness: 0.24,
        metalness: 0.02,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        side: THREE.FrontSide,
      }),
    );
    const scleraMesh = new THREE.Mesh(scleraGeo, scleraMat);
    scleraMesh.rotation.z = Math.PI / 2;
    eyeGroup.add(scleraMesh);

    // 2. Inner retina bowl
    const retinaGeo = trackGeo(
      new THREE.SphereGeometry(EYE_R * 0.895, 64, 48, Math.PI, Math.PI, 0.62, Math.PI - 0.62),
    );
    const retinaMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: retinaTex.map,
        bumpMap: retinaTex.bumpMap,
        bumpScale: 0.036,
        roughness: 0.52,
        metalness: 0.0,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        side: THREE.BackSide,
      }),
    );
    const retinaMesh = new THREE.Mesh(retinaGeo, retinaMat);
    retinaMesh.rotation.z = Math.PI / 2;
    eyeGroup.add(retinaMesh);

    // 3. Cutaway rings
    const startA = -Math.PI * 0.72;
    const endA = Math.PI * 0.72;
    const segs = 72;

    function createCutawayArcRing(innerR: number, outerR: number, colorHex: number, zOffset: number, rough: number) {
      const shape = new THREE.Shape();
      for (let i = 0; i <= segs; i++) {
        const a = startA + (i / segs) * (endA - startA);
        const x = Math.cos(a) * outerR;
        const y = Math.sin(a) * outerR;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      for (let i = segs; i >= 0; i--) {
        const a = startA + (i / segs) * (endA - startA);
        shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
      }
      shape.closePath();

      const geo = trackGeo(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.04,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 3,
        }),
      );
      const mat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: colorHex,
          roughness: rough,
          metalness: 0.02,
          clearcoat: 0.65,
          clearcoatRoughness: 0.2,
        }),
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.z = zOffset;
      return mesh;
    }

    eyeGroup.add(createCutawayArcRing(EYE_R * 0.945, EYE_R * 1.005, 0xe7e1d8, -0.02, 0.28));
    eyeGroup.add(createCutawayArcRing(EYE_R * 0.91, EYE_R * 0.948, 0x8d241c, -0.01, 0.35));
    eyeGroup.add(createCutawayArcRing(EYE_R * 0.875, EYE_R * 0.912, 0xd87544, 0.0, 0.4));

    // 4. Crystal cornea dome
    const corneaGeo = trackGeo(new THREE.SphereGeometry(EYE_R * 0.68, 48, 36, 0, Math.PI, 0, Math.PI * 0.46));
    const corneaMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4fbf9,
        transparent: true,
        opacity: 0.24,
        roughness: 0.03,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 1.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const corneaMesh = new THREE.Mesh(corneaGeo, corneaMat);
    corneaMesh.rotation.z = Math.PI / 2;
    corneaMesh.rotation.y = Math.PI;
    corneaMesh.position.set(-EYE_R * 0.46, 0, 0);
    eyeGroup.add(corneaMesh);

    const corneaRimPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI - Math.PI / 2;
      const x = -EYE_R * 0.46 - Math.cos(t) * EYE_R * 0.68;
      const y = Math.sin(t) * EYE_R * 0.68 * 1.12;
      if (x < -EYE_R * 0.64) {
        corneaRimPoints.push(new THREE.Vector3(x, y, 0.02));
      }
    }
    const corneaCurve = new THREE.CatmullRomCurve3(corneaRimPoints);
    const corneaRimGeo = trackGeo(new THREE.TubeGeometry(corneaCurve, 44, 0.034, 12, false));
    const corneaRimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0x3b6e62,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.78,
        roughness: 0.05,
        clearcoat: 1.0,
      }),
    );
    eyeGroup.add(new THREE.Mesh(corneaRimGeo, corneaRimMat));

    // 5. Iris & ciliary ring
    const irisGeo = trackGeo(new THREE.RingGeometry(0.68, 1.48, 48, 4, -Math.PI / 2, Math.PI));
    const irisMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: irisTex.map,
        bumpMap: irisTex.bumpMap,
        bumpScale: 0.045,
        roughness: 0.42,
        clearcoat: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    const irisMesh = new THREE.Mesh(irisGeo, irisMat);
    irisMesh.rotation.y = Math.PI / 2;
    irisMesh.position.set(IRIS_X, 0, 0);
    eyeGroup.add(irisMesh);

    const ciliaryMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x8f2922,
        roughness: 0.38,
        clearcoat: 0.5,
      }),
    );
    const cilGeo = trackGeo(new THREE.SphereGeometry(0.22, 18, 14));
    for (const side of [-1, 1]) {
      const cil = new THREE.Mesh(cilGeo, ciliaryMat);
      cil.scale.set(1.3, 0.7, 0.8);
      cil.position.set(IRIS_X + 0.14, side * 1.44, -0.08);
      eyeGroup.add(cil);
    }

    const zonuleVerts: number[] = [];
    for (const side of [-1, 1]) {
      for (let f = -3; f <= 3; f++) {
        zonuleVerts.push(IRIS_X + 0.14, side * 1.42, f * 0.09 - 0.12);
        zonuleVerts.push(LENS_X, side * 0.9, f * 0.07 - 0.08);
      }
    }
    const zonuleGeo = trackGeo(new THREE.BufferGeometry());
    zonuleGeo.setAttribute('position', new THREE.Float32BufferAttribute(zonuleVerts, 3));
    const zonuleMat = trackMat(new THREE.LineBasicMaterial({ color: 0xe4e4e7, transparent: true, opacity: 0.32 }));
    eyeGroup.add(new THREE.LineSegments(zonuleGeo, zonuleMat));

    // 6. Dynamic biconvex lens
    const lensGeo = trackGeo(new THREE.SphereGeometry(0.95, 48, 36));
    const lensMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe3f7ff,
        map: cataractTex,
        roughness: 0.04,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.48,
        emissive: new THREE.Color(0x1ba4e3),
        emissiveIntensity: 0.28,
      }),
    );
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.scale.set(0.32, 1.0, 0.92);
    lensMesh.position.set(LENS_X, 0, -0.04);
    eyeGroup.add(lensMesh);

    const mistGeo = trackGeo(new THREE.SphereGeometry(0.86, 32, 24));
    const mistMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd27d,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const cataractMistMesh = new THREE.Mesh(mistGeo, mistMat);
    cataractMistMesh.scale.set(0.3, 0.92, 0.85);
    cataractMistMesh.position.set(LENS_X, 0, -0.04);
    eyeGroup.add(cataractMistMesh);

    const hapticsGroup = new THREE.Group();
    const hapticMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9ce8ff,
        emissive: 0x1ba4e3,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.92,
      }),
    );
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(LENS_X + 0.04, side * 0.84, -0.04),
        new THREE.Vector3(LENS_X + 0.36, side * 1.18, -0.08),
        new THREE.Vector3(LENS_X + 0.62, side * 1.02, -0.14),
        new THREE.Vector3(LENS_X + 0.48, side * 0.78, -0.18),
      ]);
      const hGeo = trackGeo(new THREE.TubeGeometry(curve, 24, 0.028, 10, false));
      hapticsGroup.add(new THREE.Mesh(hGeo, hapticMat));
    }
    eyeGroup.add(hapticsGroup);

    // 7. Optic nerve trunk
    const nerveGroup = new THREE.Group();
    nerveGroup.position.set(EYE_R * 0.92, -0.44, -0.12);
    nerveGroup.rotation.z = -0.22;

    const sheathGeo = trackGeo(
      new THREE.CylinderGeometry(0.32, 0.37, 2.1, 32, 1, true, Math.PI * 0.15, Math.PI * 1.15),
    );
    const sheathMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: scleraTex.map,
        bumpMap: scleraTex.bumpMap,
        bumpScale: 0.055,
        color: 0x8a827a,
        roughness: 0.48,
        clearcoat: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    const sheathMesh = new THREE.Mesh(sheathGeo, sheathMat);
    sheathMesh.rotation.z = Math.PI / 2;
    sheathMesh.rotation.x = Math.PI * 0.72;
    sheathMesh.position.x = 1.02;
    nerveGroup.add(sheathMesh);

    const axonGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.24, 2.08, 24, 1, false));
    const axonMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x7a4b1e,
        emissive: 0x3b220a,
        emissiveIntensity: 0.55,
        roughness: 0.45,
        clearcoat: 0.5,
      }),
    );
    const axonMesh = new THREE.Mesh(axonGeo, axonMat);
    axonMesh.rotation.z = Math.PI / 2;
    axonMesh.position.x = 1.02;
    nerveGroup.add(axonMesh);

    const capGeo = trackGeo(new THREE.CircleGeometry(0.24, 24));
    const capMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf0be67 }));
    const coreCap = new THREE.Mesh(capGeo, capMat);
    coreCap.rotation.y = Math.PI / 2;
    coreCap.position.x = 2.16;
    nerveGroup.add(coreCap);
    eyeGroup.add(nerveGroup);

    // 8. Volumetric light cones
    const coneShaderVert = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `;
    const coneShaderFrag = `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.35);
        float fadeEnds = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float alpha = fresnel * fadeEnds * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `;

    const inConeGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.64, Math.abs(LENS_X - BEAM_START_X), 36, 1, true));
    const inConeMat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: coneShaderVert,
        fragmentShader: coneShaderFrag,
        uniforms: {
          uColor: { value: new THREE.Color(0xffe09e) },
          uOpacity: { value: 0.085 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const inConeMesh = new THREE.Mesh(inConeGeo, inConeMat);
    inConeMesh.rotation.z = -Math.PI / 2;
    inConeMesh.position.set((BEAM_START_X + LENS_X) * 0.5, 0, -0.02);
    eyeGroup.add(inConeMesh);

    const postLen = FOVEA_X - LENS_X;
    const postConeGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.56, postLen, 36, 1, true));
    const postConeMat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: coneShaderVert,
        fragmentShader: coneShaderFrag,
        uniforms: {
          uColor: { value: new THREE.Color(0xffe4a8) },
          uOpacity: { value: 0.11 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const postConeMesh = new THREE.Mesh(postConeGeo, postConeMat);
    postConeMesh.rotation.z = -Math.PI / 2;
    postConeMesh.position.set((LENS_X + FOVEA_X) * 0.5, FOVEA_Y * 0.5, -0.02);
    eyeGroup.add(postConeMesh);

    // 9. Foveal caustic flare + blur wash + pulsing ring
    const sharpTex = makeSoftGlowSpriteTexture('rgba(255,255,252,1)', 'rgba(255,232,162,0.85)');
    const flareMat = trackMat(
      new THREE.SpriteMaterial({
        map: sharpTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
      }),
    );
    const focusFlareSprite = new THREE.Sprite(flareMat);
    focusFlareSprite.position.set(FOVEA_X - 0.04, FOVEA_Y, 0.02);
    focusFlareSprite.scale.set(1.15, 1.15, 1);
    eyeGroup.add(focusFlareSprite);

    const washTex = makeSoftGlowSpriteTexture('rgba(255,214,128,0.65)', 'rgba(235,148,42,0.35)');
    const washMat = trackMat(
      new THREE.SpriteMaterial({
        map: washTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }),
    );
    const blurWashSprite = new THREE.Sprite(washMat);
    blurWashSprite.position.set(FOVEA_X - 0.2, FOVEA_Y, 0.0);
    blurWashSprite.scale.set(2.4, 2.4, 1);
    eyeGroup.add(blurWashSprite);

    const ringGeo = trackGeo(new THREE.RingGeometry(0.18, 0.22, 36));
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff3c4,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const focusRingMesh = new THREE.Mesh(ringGeo, ringMat);
    focusRingMesh.position.set(FOVEA_X - 0.03, FOVEA_Y, 0.03);
    focusRingMesh.rotation.y = Math.PI / 2;
    eyeGroup.add(focusRingMesh);

    // 10. 1,550 GPU photon particles
    const PHOTON_COUNT = 1550;
    const pPositions = new Float32Array(PHOTON_COUNT * 3);
    const pSizes = new Float32Array(PHOTON_COUNT);
    const pAlphas = new Float32Array(PHOTON_COUNT);
    const photonData: PhotonParticle[] = [];

    for (let i = 0; i < PHOTON_COUNT; i++) {
      const rad = Math.sqrt(Math.random()) * 0.56;
      const ang = Math.random() * Math.PI * 2;
      photonData.push({
        t: Math.random(),
        speed: 0.2 + Math.random() * 0.22,
        ry: Math.sin(ang) * rad,
        rz: Math.cos(ang) * rad * 0.75,
        scatterY: (Math.random() - 0.5) * 2.4,
        scatterZ: (Math.random() - 0.5) * 1.6,
        drop: Math.random(),
        baseSize: 4.5 + Math.random() * 11.5,
        phase: Math.random() * Math.PI * 2,
      });
      pSizes[i] = photonData[i].baseSize;
      pAlphas[i] = 1.0;
    }

    const photonGeo = trackGeo(new THREE.BufferGeometry());
    photonGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    photonGeo.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));
    photonGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pAlphas, 1));

    const photonMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uColorCore: { value: new THREE.Color(0xfffef5) },
          uColorHalo: { value: new THREE.Color(0xf5bc56) },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        },
        vertexShader: `
          attribute float aSize;
          attribute float aAlpha;
          varying float vAlpha;
          uniform float uPixelRatio;
          void main() {
            vAlpha = aAlpha;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * uPixelRatio * (9.5 / -mvPos.z);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColorCore;
          uniform vec3 uColorHalo;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float core = smoothstep(0.5, 0.0, d);
            float hot = smoothstep(0.22, 0.0, d);
            vec3 col = mix(uColorHalo, uColorCore, hot);
            gl_FragColor = vec4(col, core * core * vAlpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    eyeGroup.add(new THREE.Points(photonGeo, photonMat));

    // 11. Optic nerve impulses
    const NERVE_COUNT = 90;
    const nPos = new Float32Array(NERVE_COUNT * 3);
    const nSize = new Float32Array(NERVE_COUNT);
    const nAlpha = new Float32Array(NERVE_COUNT);
    const nerveData: NerveParticle[] = [];
    for (let i = 0; i < NERVE_COUNT; i++) {
      nerveData.push({
        t: Math.random(),
        speed: 0.45 + Math.random() * 0.45,
        r: Math.random() * 0.2,
        ang: Math.random() * Math.PI * 2,
        size: 5 + Math.random() * 8,
      });
      nSize[i] = nerveData[i].size;
    }
    const nerveGeo = trackGeo(new THREE.BufferGeometry());
    nerveGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
    nerveGeo.setAttribute('aSize', new THREE.BufferAttribute(nSize, 1));
    nerveGeo.setAttribute('aAlpha', new THREE.BufferAttribute(nAlpha, 1));

    const nerveMat = trackMat(photonMat.clone());
    nerveMat.uniforms = {
      uColorCore: { value: new THREE.Color(0xffffff) },
      uColorHalo: { value: new THREE.Color(0x8ce5ff) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };
    eyeGroup.add(new THREE.Points(nerveGeo, nerveMat));

    // 12. Ambient studio dust
    const DUST_COUNT = 280;
    const dPos = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 16;
      dPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const dustGeo = trackGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dustMat = trackMat(
      new THREE.PointsMaterial({
        color: 0xe4e4e7,
        size: 0.032,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const studioDustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(studioDustPoints);

    // 13. 3D CAD anatomical anchors
    const anchorPoints: AnchorPoint[] = [
      {
        id: '01',
        titleIOL: 'INCOMING LIGHT',
        titleCat: 'INCOMING LIGHT',
        subIOL: 'Parallel Photon Stream',
        subCat: 'Parallel Photon Stream',
        localPos: new THREE.Vector3(-4.1, -0.42, 0.2),
        offsetX: -32,
        offsetY: 112,
        dir: 1,
        accentIOL: '#ffe082',
        accentCat: '#f6bc01',
      },
      {
        id: '02',
        titleIOL: 'CORNEA',
        titleCat: 'CORNEA',
        subIOL: 'Refractive Glass Dome',
        subCat: 'Refractive Glass Dome',
        localPos: new THREE.Vector3(-2.35, 0.72, 0.15),
        offsetX: -48,
        offsetY: -96,
        dir: -1,
        accentIOL: '#e3f7ff',
        accentCat: '#e3f7ff',
      },
      {
        id: '03',
        titleIOL: 'CLEAR IOL LENS',
        titleCat: 'CATARACT LENS',
        subIOL: 'Clear Acrylic Implant',
        subCat: 'Clouded Protein Scatter',
        localPos: new THREE.Vector3(LENS_X, 0.85, 0.1),
        offsetX: 30,
        offsetY: -148,
        dir: 1,
        accentIOL: '#8ce5ff',
        accentCat: '#f6bc01',
      },
      {
        id: '04',
        titleIOL: 'FOVEAL FOCUS',
        titleCat: 'SCATTERED FOCUS',
        subIOL: 'Pin-Sharp Convergence',
        subCat: 'Diffused Retinal Haze',
        localPos: new THREE.Vector3(FOVEA_X, FOVEA_Y + 0.08, 0.12),
        offsetX: 66,
        offsetY: -124,
        dir: 1,
        accentIOL: '#ffe082',
        accentCat: '#f6bc01',
      },
      {
        id: '05',
        titleIOL: 'RETINA LAYER',
        titleCat: 'RETINA LAYER',
        subIOL: 'Photoreceptor Tissue',
        subCat: 'Photoreceptor Tissue',
        localPos: new THREE.Vector3(0.35, -1.96, 0.12),
        offsetX: -44,
        offsetY: 72,
        dir: -1,
        accentIOL: '#ffd7b0',
        accentCat: '#ffd7b0',
      },
      {
        id: '06',
        titleIOL: 'OPTIC NERVE',
        titleCat: 'OPTIC NERVE',
        subIOL: 'Neural Signal to Brain',
        subCat: 'Attenuated Signal',
        localPos: new THREE.Vector3(EYE_R * 0.92 + 1.15, -0.68, 0.0),
        offsetX: 46,
        offsetY: 96,
        dir: -1,
        accentIOL: '#8ce5ff',
        accentCat: '#f6bc01',
      },
    ];

    const calloutEls: Array<{
      line: SVGPolylineElement;
      outerDot: SVGCircleElement;
      innerDot: SVGCircleElement;
      wrap: HTMLDivElement;
      tEl: HTMLDivElement;
      sEl: HTMLDivElement;
    }> = [];

    cadSvg.innerHTML = '';
    cadLabels.innerHTML = '';
    const svgNS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < anchorPoints.length; i++) {
      const line = document.createElementNS(svgNS, 'polyline');
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke-width', '1.15');
      cadSvg.appendChild(line);

      const outerDot = document.createElementNS(svgNS, 'circle');
      outerDot.setAttribute('r', '5.5');
      cadSvg.appendChild(outerDot);

      const innerDot = document.createElementNS(svgNS, 'circle');
      innerDot.setAttribute('r', '2.4');
      innerDot.setAttribute('fill', '#ffffff');
      cadSvg.appendChild(innerDot);

      const wrap = document.createElement('div');
      wrap.className = 'mhrc3d-cad-label';
      const tEl = document.createElement('div');
      tEl.className = 'mhrc3d-cad-title';
      const sEl = document.createElement('div');
      sEl.className = 'mhrc3d-cad-sub';
      wrap.appendChild(tEl);
      wrap.appendChild(sEl);
      cadLabels.appendChild(wrap);

      calloutEls.push({ line, outerDot, innerDot, wrap, tEl, sEl });
    }

    const projVec = new THREE.Vector3();

    function updateCalloutOverlay() {
      if (!stageBox) return;
      const rect = stageBox.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w === 0 || h === 0) return;

      const isCat = state.cataractMix > 0.5;
      const compact = w < 640;
      const scaleOff = compact ? 0.62 : 1.0;
      const shelfLen = compact ? 12 : 26;

      eyeGroup.updateMatrixWorld(true);

      for (let i = 0; i < anchorPoints.length; i++) {
        const a = anchorPoints[i];
        const el = calloutEls[i];

        projVec.copy(a.localPos).applyMatrix4(eyeGroup.matrixWorld).project(camera);
        const ax = (projVec.x * 0.5 + 0.5) * w;
        const ay = (-projVec.y * 0.5 + 0.5) * h;

        let ex = ax + a.offsetX * scaleOff;
        let ey = ay + a.offsetY * scaleOff;

        const padX = compact ? 10 : 18;
        const labelReserve = compact ? 124 : 164;
        ex = Math.max(
          padX + (a.dir < 0 ? labelReserve : 0),
          Math.min(w - padX - (a.dir > 0 ? labelReserve : 0), ex),
        );
        ey = Math.max(26, Math.min(h - 26, ey));
        const sx = ex + a.dir * shelfLen;

        const accent = isCat ? a.accentCat : a.accentIOL;
        el.line.setAttribute(
          'points',
          `${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${sx.toFixed(1)},${ey.toFixed(1)}`,
        );
        el.line.setAttribute('stroke', accent);
        el.line.setAttribute('stroke-opacity', '0.68');

        el.outerDot.setAttribute('cx', ax.toFixed(1));
        el.outerDot.setAttribute('cy', ay.toFixed(1));
        el.outerDot.setAttribute('fill', accent);
        el.outerDot.setAttribute('fill-opacity', '0.28');

        el.innerDot.setAttribute('cx', ax.toFixed(1));
        el.innerDot.setAttribute('cy', ay.toFixed(1));

        el.tEl.textContent = `${a.id} / ${isCat ? a.titleCat : a.titleIOL}`;
        el.sEl.textContent = isCat ? a.subCat : a.subIOL;
        el.sEl.style.color = accent;

        el.wrap.style.top = `${ey.toFixed(1)}px`;
        if (a.dir > 0) {
          el.wrap.style.left = `${(sx + 6).toFixed(1)}px`;
          el.wrap.style.right = 'auto';
          el.wrap.style.textAlign = 'left';
        } else {
          el.wrap.style.left = 'auto';
          el.wrap.style.right = `${(w - sx + 6).toFixed(1)}px`;
          el.wrap.style.textAlign = 'right';
        }
      }
    }

    function syncEditorialHUD(cyclePos: number) {
      const isIOL = cyclePos >= 0.5;
      const localProgress = isIOL ? (cyclePos - 0.5) / 0.5 : cyclePos / 0.5;

      if (cycleBarRef.current) {
        cycleBarRef.current.style.width = `${(localProgress * 100).toFixed(1)}%`;
        cycleBarRef.current.style.backgroundColor = isIOL ? '#8ce5ff' : '#f6bc01';
      }

      if (readoutTransRef.current) {
        readoutTransRef.current.textContent = `${Math.round(98 - state.cataractMix * 52)}%`;
      }

      const key = isIOL ? 'iol' : 'cataract';
      if (state.lastPhaseKey === key) return;
      state.lastPhaseKey = key;

      const panels = footerGridRef.current?.querySelectorAll<HTMLElement>('[data-phase-panel]');
      panels?.forEach((p) => {
        p.dataset.active = p.dataset.phasePanel === key ? 'true' : 'false';
      });
      const stamps = footerStampGridRef.current?.querySelectorAll<HTMLElement>('[data-phase-stamp]');
      stamps?.forEach((s) => {
        s.dataset.active = s.dataset.phaseStamp === key ? 'true' : 'false';
      });

      if (isIOL) {
        pillIOLRef.current?.classList.add('mhrc3d-active-iol');
        pillCataractRef.current?.classList.remove('mhrc3d-active-cataract');
        if (readoutFocusRef.current) {
          readoutFocusRef.current.textContent = 'Pin-Sharp';
          readoutFocusRef.current.className = 'font-bold text-[#b8f0ff]';
        }
        if (cycleCaptionRef.current) {
          cycleCaptionRef.current.textContent = 'Clear IOL Restoration';
        }
        if (cyclePhaseTagRef.current) cyclePhaseTagRef.current.textContent = '02 / 02';
      } else {
        pillCataractRef.current?.classList.add('mhrc3d-active-cataract');
        pillIOLRef.current?.classList.remove('mhrc3d-active-iol');
        if (readoutFocusRef.current) {
          readoutFocusRef.current.textContent = 'Scattered Haze';
          readoutFocusRef.current.className = 'font-bold text-[#ffe082]';
        }
        if (cycleCaptionRef.current) {
          cycleCaptionRef.current.textContent = 'Clouded Cataract Lens';
        }
        if (cyclePhaseTagRef.current) cyclePhaseTagRef.current.textContent = '01 / 02';
      }
    }

    const colIOL = new THREE.Color(0xe3f7ff);
    const colCat = new THREE.Color(0xe8af4a);
    const emIOL = new THREE.Color(0x1ba4e3);
    const emCat = new THREE.Color(0xc97b1e);

    function update3DScene(dt: number) {
      state.elapsed += dt;
      const cyclePos = (state.elapsed % CYCLE_DURATION) / CYCLE_DURATION;
      const targetMix = cyclePos < 0.5 ? 1 : 0;
      state.cataractMix += (targetMix - state.cataractMix) * Math.min(1, dt * 2.4);

      const mix = state.cataractMix;
      syncEditorialHUD(cyclePos);

      eyeGroup.rotation.y = Math.sin(state.elapsed * 0.45) * 0.14 - 0.08;
      eyeGroup.rotation.x = Math.cos(state.elapsed * 0.34) * 0.06 + 0.04;

      lensMat.color.lerpColors(colIOL, colCat, mix);
      lensMat.emissive.lerpColors(emIOL, emCat, mix);
      lensMat.emissiveIntensity = 0.22 + mix * 0.42;
      lensMat.roughness = 0.04 + mix * 0.78;
      lensMat.opacity = 0.4 + mix * 0.54;

      mistMat.opacity = mix * 0.48;
      hapticsGroup.visible = mix < 0.94;
      hapticsGroup.children.forEach((m) => {
        const mat = (m as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
        mat.opacity = Math.max(0, 1 - mix * 1.15);
      });

      postConeMat.uniforms.uOpacity.value = 0.12 - mix * 0.04;
      postConeMesh.scale.set(1 + mix * 1.45, 1, 1 + mix * 1.1);

      const pulse = 1 + Math.sin(state.elapsed * 4.5) * 0.1;
      flareMat.opacity = Math.max(0, (1 - mix) * 1.0);
      focusFlareSprite.scale.set(1.15 * pulse, 1.15 * pulse, 1);

      washMat.opacity = mix * 0.75;
      const ringPhase = (state.elapsed * 0.85) % 1;
      focusRingMesh.scale.setScalar(0.5 + ringPhase * 2.4);
      ringMat.opacity = (1 - ringPhase) * (1 - mix) * 0.75;

      const posArr = photonGeo.attributes.position.array as Float32Array;
      const alphaArr = photonGeo.attributes.aAlpha.array as Float32Array;
      for (let i = 0; i < photonData.length; i++) {
        const p = photonData[i];
        const inLens = p.t > 0.46 && p.t < 0.56;
        p.t += p.speed * (inLens ? 1 - mix * 0.35 : 1) * dt;
        if (p.t >= 1) p.t = 0;

        let x: number;
        let y: number;
        let z: number;
        if (p.t < 0.36) {
          const u = p.t / 0.36;
          x = BEAM_START_X + (CORNEA_X - BEAM_START_X) * u;
          y = p.ry;
          z = p.rz;
        } else if (p.t < 0.52) {
          const u = (p.t - 0.36) / 0.16;
          x = CORNEA_X + (LENS_X - CORNEA_X) * u;
          y = p.ry * (1 - 0.18 * u);
          z = p.rz * (1 - 0.18 * u);
        } else {
          const u = (p.t - 0.52) / 0.48;
          const yLens = p.ry * 0.82;
          const zLens = p.rz * 0.82;
          const yTarget = FOVEA_Y + p.scatterY * mix * 0.72;
          const zTarget = p.scatterZ * mix * 0.52;
          x = LENS_X + (FOVEA_X - LENS_X) * u;
          y = yLens + (yTarget - yLens) * u;
          z = zLens + (zTarget - zLens) * u;
        }

        posArr[i * 3] = x;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = z;

        let a = 1.0;
        if (p.t < 0.08) a = p.t / 0.08;
        if (p.t > 0.92) a = (1 - p.t) / 0.08;
        if (p.t > 0.52 && p.drop < mix * 0.38) a *= 0.12;
        else if (p.t > 0.52) a *= 1 - mix * 0.32;
        a *= 0.76 + 0.24 * Math.sin(state.elapsed * 7 + p.phase);
        alphaArr[i] = a;
      }
      photonGeo.attributes.position.needsUpdate = true;
      photonGeo.attributes.aAlpha.needsUpdate = true;

      const nArr = nerveGeo.attributes.position.array as Float32Array;
      const nAlpha = nerveGeo.attributes.aAlpha.array as Float32Array;
      const nerveAngle = -0.22;
      const baseX = EYE_R * 0.92;
      const baseY = -0.44;
      const baseZ = -0.12;
      const signalStrength = 1 - mix * 0.62;

      for (let i = 0; i < nerveData.length; i++) {
        const n = nerveData[i];
        n.t += n.speed * (1 - mix * 0.35) * dt;
        if (n.t >= 1) n.t = 0;

        const dist = n.t * 2.15;
        const localY = Math.sin(n.ang) * n.r;
        const localZ = Math.cos(n.ang) * n.r;
        nArr[i * 3] = baseX + Math.cos(nerveAngle) * dist - Math.sin(nerveAngle) * localY;
        nArr[i * 3 + 1] = baseY + Math.sin(nerveAngle) * dist + Math.cos(nerveAngle) * localY;
        nArr[i * 3 + 2] = baseZ + localZ;
        nAlpha[i] = Math.sin(n.t * Math.PI) * signalStrength;
      }
      nerveGeo.attributes.position.needsUpdate = true;
      nerveGeo.attributes.aAlpha.needsUpdate = true;

      studioDustPoints.rotation.y = state.elapsed * 0.015;
    }

    function handleResize() {
      if (!stageBox || state.disposed) return;
      const rect = stageBox.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      camera.aspect = rect.width / rect.height;
      // Scale distance smoothly across phones, tablets, and desktop
      if (rect.width < 460) camera.position.z = 17.6;
      else if (rect.width < 640) camera.position.z = 15.8;
      else camera.position.z = 12.6;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      updateCalloutOverlay();
    }

    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          state.inView = entries[0]?.isIntersecting ?? false;
          if (state.inView) state.lastTs = 0;
        },
        { threshold: 0.08 },
      );
      io.observe(showcaseEl);
    }

    handleResize();
    // Render initial static frame immediately (also covers prefers-reduced-motion)
    update3DScene(0.016);
    renderer.render(scene, camera);
    updateCalloutOverlay();

    function animate(ts: number) {
      if (state.disposed) return;
      if (state.inView && !prefersReduced) {
        if (!state.lastTs) state.lastTs = ts;
        const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
        state.lastTs = ts;

        update3DScene(dt);
        renderer.render(scene, camera);
        updateCalloutOverlay();
      }
      state.rafId = requestAnimationFrame(animate);
    }

    window.addEventListener('resize', handleResize);
    if (!prefersReduced) {
      state.rafId = requestAnimationFrame(animate);
    }

    return () => {
      state.disposed = true;
      if (state.rafId !== null) cancelAnimationFrame(state.rafId);
      window.removeEventListener('resize', handleResize);
      io?.disconnect();

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      renderTargetsToDispose.forEach((rt) => rt.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div className="mhrc3d-root">
      <article ref={showcaseRef} className="mhrc3d-studio-frame overflow-hidden rounded-[1.5rem] sm:rounded-[1.75rem]">
        {/* MHRC Cerulean Optical Header */}
        <header className="mhrc3d-studio-header px-4 py-4 sm:px-7 sm:py-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="mhrc3d-font-body text-[12px] font-bold tracking-[0.16em] text-[#0E6E9E] uppercase sm:text-[12px]">
              Optical Precision Showcase
            </p>
            <div className="mhrc3d-font-body inline-flex items-center gap-2 rounded-full border border-[#C2DFF0] bg-white px-3 py-1 text-[12px] font-semibold tracking-[0.1em] text-[#0E6E9E] uppercase">
              <span className="mhrc3d-live-beacon h-1.5 w-1.5 rounded-full bg-[#1BA4E3]" />
              <span>Real-Time 3D</span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2.5 md:flex-row md:items-end">
            <h3 className="mhrc3d-font-display text-[1.7rem] leading-[1.08] font-medium tracking-tight text-[#181A1F] sm:text-[2.2rem]">
              How Light Focuses <em className="font-light text-[#0E6E9E]">Inside the Eye</em>
            </h3>
            <p className="mhrc3d-font-body max-w-sm text-[0.86rem] leading-relaxed text-[#181A1F]/70 md:text-right">
              Automatic 3D optical simulation comparing cataract light scatter with crystal-clear IOL focus.
            </p>
          </div>
        </header>

        {/* Text summary for screen readers and search engines (the 3D labels live on the canvas) */}
        <p className="sr-only">
          Interactive 3D eye model: parallel light rays enter through the cornea, scatter inside the eye when
          they pass through a clouded cataract lens, and focus to a sharp point on the retina when a clear
          intraocular lens (IOL) replaces it. Key structures shown: incoming light, cornea, cataract lens or
          clear IOL, retina, fovea and optic nerve.
        </p>

        {/* Real-Time 3D Cerulean WebGL Stage */}
        <div className="mhrc3d-webgl-viewport">
          {/* Top Telemetry Strip */}
          <div className="relative z-10 flex flex-col gap-2.5 px-3.5 pt-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pt-4">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2">
              <div
                ref={pillCataractRef}
                className="mhrc3d-stage-pill mhrc3d-font-body flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] uppercase sm:justify-start sm:px-3.5 sm:text-[12px]"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F6BC01]" />
                <span className="truncate">01 · Cataract</span>
              </div>
              <span className="hidden text-xs text-white/45 sm:inline" aria-hidden="true">
                &rarr;
              </span>
              <div
                ref={pillIOLRef}
                className="mhrc3d-stage-pill mhrc3d-active-iol mhrc3d-font-body flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] uppercase sm:justify-start sm:px-3.5 sm:text-[12px]"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8CE5FF]" />
                <span className="truncate">02 · Clear IOL</span>
              </div>
            </div>

            <div className="mhrc3d-font-body hidden items-center gap-4 text-[12px] font-medium tracking-[0.06em] text-white/80 uppercase sm:flex">
              <div>
                <span className="mr-1.5 text-white/60">Transmission</span>
                <span ref={readoutTransRef} className="font-bold text-white tabular-nums">
                  98%
                </span>
              </div>
              <span className="text-white/30">|</span>
              <div>
                <span className="mr-1.5 text-white/60">Foveal Focus</span>
                <span ref={readoutFocusRef} className="font-bold text-[#B8F0FF]">
                  Pin-Sharp
                </span>
              </div>
            </div>
          </div>

          {/* 3D WebGL Canvas + Live 3D-Projected CAD Callouts */}
          <div ref={stageBoxRef} className="relative z-[2] h-[350px] w-full sm:h-[460px] md:h-[510px]">
            <canvas
              ref={canvasRef}
              className="block h-full w-full"
              role="img"
              aria-label="Real-time 3D optical simulation comparing cataract light scattering with clear intraocular lens focus"
            />
            <svg ref={cadSvgRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden="true" />
            <div ref={cadLabelsRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden="true" />
          </div>

          {/* Clean Hairline Cycle Progress (no collision on mobile) */}
          <div className="relative z-10 px-4 pb-4 sm:px-6">
            <div className="mhrc3d-font-body mb-1.5 flex items-center justify-between gap-3 text-[12px] font-semibold tracking-[0.12em] text-white/80 uppercase sm:text-[12px]">
              <span ref={cycleCaptionRef} className="truncate">
                Clear IOL Restoration
              </span>
              <span ref={cyclePhaseTagRef} className="shrink-0 text-white tabular-nums">
                02 / 02
              </span>
            </div>
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
              <div
                ref={cycleBarRef}
                className="h-full rounded-full bg-[#8CE5FF]"
                style={{ width: '0%' }}
              />
            </div>
          </div>
        </div>

        {/* Fixed-Height Crossfade Editorial Narrative (box NEVER shifts shape) */}
        <footer className="mhrc3d-studio-footer px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex flex-col justify-between gap-3.5 md:flex-row md:items-center md:gap-6">
            <div ref={footerGridRef} className="mhrc3d-crossfade-grid min-w-0 flex-1">
              {/* Phase 02: Clear IOL */}
              <div className="mhrc3d-crossfade-panel" data-phase-panel="iol" data-active="true">
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#0E6E9E]" />
                  <span className="mhrc3d-font-body text-[12px] font-bold tracking-[0.14em] text-[#0E6E9E] uppercase">
                    After Treatment · Clear IOL Implant
                  </span>
                </div>
                <p className="mhrc3d-font-display text-[1.02rem] leading-[1.42] text-[#181A1F] sm:text-[1.12rem]">
                  A clear intraocular lens restores optical transparency, guiding incoming light to a single sharp focal point on the fovea.
                </p>
              </div>

              {/* Phase 01: Clouded Cataract */}
              <div className="mhrc3d-crossfade-panel" data-phase-panel="cataract" data-active="false">
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#D99B00]" />
                  <span className="mhrc3d-font-body text-[12px] font-bold tracking-[0.14em] text-[#A87600] uppercase">
                    Before Treatment · Cataract Lens
                  </span>
                </div>
                <p className="mhrc3d-font-display text-[1.02rem] leading-[1.42] text-[#181A1F] sm:text-[1.12rem]">
                  Clouded lens proteins scatter incoming light inside the eye, diffusing retinal focus into hazy glare and muted contrast.
                </p>
              </div>
            </div>

            <div ref={footerStampGridRef} className="mhrc3d-crossfade-grid shrink-0 self-start md:self-center">
              <div
                className="mhrc3d-crossfade-panel mhrc3d-font-body inline-flex items-center justify-center gap-2 rounded-full border border-[#B5D8EE] bg-white px-4 py-2 text-[12px] font-bold tracking-[0.12em] text-[#0E6E9E] uppercase"
                data-phase-stamp="iol"
                data-active="true"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#1BA4E3]" />
                <span>Sharp Retinal Focus</span>
              </div>

              <div
                className="mhrc3d-crossfade-panel mhrc3d-font-body inline-flex items-center justify-center gap-2 rounded-full border border-[#F2D37A] bg-[#FDF5E8] px-4 py-2 text-[12px] font-bold tracking-[0.12em] text-[#8F6500] uppercase"
                data-phase-stamp="cataract"
                data-active="false"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#F6BC01]" />
                <span>Diffused Retinal Haze</span>
              </div>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}
