import * as THREE from 'three';

export function asset(path) {
  return new URL(`${import.meta.env.BASE_URL}art/${path}`, document.baseURI).href;
}
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function fireflies() {
  const number = 54;
  const positions = new Float32Array(number * 3);
  for (let i = 0; i < number; i++) {
    positions[i * 3] = Math.random();
    positions[i * 3 + 1] = Math.random();
    positions[i * 3 + 2] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, ratio: { value: 1 }, opacity: { value: 0.68 } },
    vertexShader: `
      uniform float time;
      uniform float ratio;
      varying float shimmer;
      void main() {
        float x = position.x * 2.0 - 1.0 + sin(time * 0.34 + position.z * 60.0) * 0.045;
        float y = mod(position.y + time * (0.009 + position.z * 0.012), 1.0) * 2.0 - 1.0;
        shimmer = (0.55 + 0.45 * sin(time * 2.0 + position.z * 60.0)) * (0.5 + position.z * 0.5);
        gl_PointSize = (3.0 + position.z * 7.0) * ratio;
        gl_Position = vec4(x, y, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float shimmer;
      void main() {
        float radius = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(1.0, 0.69, 0.30, pow(max(0.0, 1.0 - radius), 2.3) * shimmer * opacity);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}

function floorTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 10000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(248,203,135,.05)' : 'rgba(0,0,0,.09)';
    ctx.fillRect(Math.random() * 512, Math.random() * 768, 2, 1);
  }
  ctx.strokeStyle = 'rgba(231,196,139,.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(13, 13, 486, 742);
  ctx.strokeStyle = 'rgba(231,196,139,.12)';
  ctx.strokeRect(20, 20, 472, 728);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStage(host) {
  if (!window.WebGL2RenderingContext) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return null;
  }
  host.appendChild(renderer.domElement);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2500);
  camera.position.z = 1000;
  const particles = fireflies();
  scene.add(particles);
  const board = new THREE.Group();
  const planes = ['#2c3128', '#302c27', '#29342f'].map(color => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: floorTexture(color), transparent: true, opacity: 0.85 }));
    board.add(plane);
    return plane;
  });
  scene.add(board);

  let mode = 'town';
  let width;
  let height;
  let lastLayout = 0;
  let started = performance.now();

  function fit() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height);
    particles.material.uniforms.ratio.value = ratio;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    lastLayout = 0;
  }

  function anchor() {
    const hostRect = host.getBoundingClientRect();
    function position(object, rect) {
      object.position.x = rect.left - hostRect.left + rect.width / 2 - width / 2;
      object.position.y = height / 2 - (rect.top - hostRect.top + rect.height / 2);
    }
    board.visible = mode === 'match';
    if (board.visible) {
      document.querySelectorAll('.lane').forEach((node, i) => {
        const rect = node.getBoundingClientRect();
        position(planes[i], rect);
        planes[i].scale.set(rect.width - 2, rect.height - 2, 1);
      });
    }
  }

  function tick(now) {
    if (!width || !height) return;
    if (now - lastLayout > 120 || !lastLayout) {
      lastLayout = now;
      anchor();
    }
    particles.material.uniforms.time.value = reducedMotion.matches ? 0 : (now - started) / 1000;
    particles.material.uniforms.opacity.value = mode === 'town' ? 0.8 : 0.45;
    renderer.render(scene, camera);
  }

  fit();
  window.addEventListener('resize', fit);
  renderer.setAnimationLoop(tick);
  return {
    show(screen) {
      if (mode === screen) return;
      mode = screen;
      lastLayout = 0;
    },
  };
}
