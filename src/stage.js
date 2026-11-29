import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function asset(path) {
  return new URL(`${import.meta.env.BASE_URL}art/${path}`, document.baseURI).href;
}
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const DIE_FACES = [3, 4, 1, 6, 2, 5];
const NORMALS = [
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
];
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

function dieMaterial(value, pale) {
  const face = document.createElement('canvas');
  face.width = face.height = 128;
  const ctx = face.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 128, 128);
  gradient.addColorStop(0, pale ? '#f4daa6' : '#4a8a7d');
  gradient.addColorStop(1, pale ? '#b67d51' : '#23453c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = pale ? '#92633d' : '#b69b68';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12, 12, 104, 104);
  ctx.fillStyle = pale ? '#4a3025' : '#f4daa6';
  for (const pip of PIPS[value]) {
    ctx.beginPath();
    ctx.arc(36 + (pip % 3) * 28, 36 + Math.floor(pip / 3) * 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(face);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.43, metalness: 0.14 });
}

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
  document.documentElement.classList.add('has-three');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2500);
  camera.position.z = 1000;
  const ambient = new THREE.HemisphereLight(0xffefcc, 0x56746a, 1.75);
  const light = new THREE.DirectionalLight(0xffe2b1, 2.0);
  light.position.set(-2, 4, 6);
  scene.add(ambient, light);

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

  const diceGroup = new THREE.Group();
  const diceGeometry = new RoundedBoxGeometry(1, 1, 1, 4, 0.09);
  const mats = [true, false, true].map(pale => DIE_FACES.map(value => dieMaterial(value, pale)));
  const dice = mats.map((material, index) => {
    const model = new THREE.Mesh(diceGeometry, material);
    model.rotation.set(0.22, index === 1 ? 0.52 : -0.45, -0.18 + index * 0.15);
    diceGroup.add(model);
    return model;
  });
  scene.add(diceGroup);

  let mode = 'town';
  let roll = null;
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
    diceGroup.visible = mode === 'expedition';
    if (board.visible) {
      document.querySelectorAll('.lane').forEach((node, i) => {
        const rect = node.getBoundingClientRect();
        position(planes[i], rect);
        planes[i].scale.set(rect.width - 2, rect.height - 2, 1);
      });
    }
    if (diceGroup.visible) {
      const target = document.querySelector('.dice-stage');
      diceGroup.visible = Boolean(target);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      position(diceGroup, rect);
      const size = Math.min(91, rect.width * 0.2, rect.height * 0.48);
      dice.forEach((die, i) => {
        die.position.x = (i - 1) * size * 1.42;
        die.scale.setScalar(size);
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
    if (roll) {
      const elapsed = (now - roll.start) / roll.duration;
      dice.forEach((die, i) => {
        if (elapsed < 0.78) {
          const t = elapsed / 0.78;
          const spin = 2 + i * 0.7;
          die.rotation.set(t * 6 * spin, t * 5 * spin, t * 3 * spin);
          die.position.y = Math.sin(t * Math.PI) * 19;
          roll.from[i].copy(die.quaternion);
        } else {
          const t = Math.min(1, (elapsed - 0.78) / 0.22);
          die.quaternion.copy(roll.from[i]).slerp(roll.to[i], t);
          die.position.y *= 0.65;
        }
      });
      if (elapsed >= 1) {
        dice.forEach(die => { die.position.y = 0; });
        roll = null;
      }
    }
    renderer.render(scene, camera);
  }

  fit();
  window.addEventListener('resize', fit);
  renderer.setAnimationLoop(tick);
  return {
    show(screen) {
      if (mode === screen) return;
      mode = screen;
      if (screen === 'expedition') {
        roll = null;
        dice.forEach((die, i) => { die.rotation.set(0.22, i === 1 ? 0.52 : -0.45, -0.18 + i * 0.15); });
      }
      lastLayout = 0;
    },
    roll(values, duration) {
      const front = new THREE.Vector3(0, 0, 1);
      const to = values.map((value, i) => {
        const face = new THREE.Quaternion().setFromUnitVectors(NORMALS[DIE_FACES.indexOf(value)], front);
        const turn = new THREE.Quaternion().setFromAxisAngle(front, (i - 1) * 0.14);
        return turn.multiply(face);
      });
      roll = { start: performance.now(), duration, to, from: dice.map(die => die.quaternion.clone()) };
    },
  };
}
