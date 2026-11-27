import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js';
import { cosine, type Vector } from './math';
import { features } from './movies';

export interface PlotVector {
  label: string;
  legendLabel?: string;
  vector: Vector;
  color: string;
  dim?: boolean;
}

const origin = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const point = ([x, y, z]: Vector) => new THREE.Vector3(x, z, -y);

function line(points: THREE.Vector3[], color: string, opacity = 1) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: opacity !== 1, opacity }));
}

function arrow(color: string, width: number, opacity = 1) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color, opacity, transparent: opacity !== 1 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(width, width, 1, 8), material);
  const head = new THREE.Mesh(new THREE.ConeGeometry(width * 3.3, 1, 10), material);
  group.add(shaft, head);
  const set = (end: THREE.Vector3) => {
    const length = end.length();
    group.visible = length > 0;
    if (!length) return;
    const tip = Math.min(length * .32, width * 8);
    group.quaternion.setFromUnitVectors(up, end.clone().normalize());
    shaft.position.y = (length - tip) / 2;
    shaft.scale.y = length - tip;
    head.position.y = length - tip / 2;
    head.scale.y = tip;
  };
  return { group, set };
}

export function createPlot(container: HTMLElement, id: string) {
  container.innerHTML = `
    <div class="plot-viewport" tabindex="0" role="group" aria-label="Interactive 3D vector plot" aria-describedby="${id}-controls">
      <div class="plot-labels" aria-hidden="true"></div>
    </div>
    <div class="plot-footer">
      <span id="${id}-controls">Drag or use arrow keys to orbit.</span>
      <div class="plot-buttons">
        <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
        <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
        <button type="button" data-reset>Reset view</button>
      </div>
    </div>
    <div class="plot-legend" aria-label="Plotted vectors"></div>`;
  const viewport = container.querySelector<HTMLElement>('.plot-viewport')!;
  const labels = container.querySelector<HTMLElement>('.plot-labels')!;
  const legend = container.querySelector<HTMLElement>('.plot-legend')!;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .01, 40);
  camera.position.set(-2.1, 1.65, 2.35);

  let renderer: THREE.WebGLRenderer | SVGRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  } catch {
    renderer = new SVGRenderer();
    renderer.setClearColor(new THREE.Color('#1c2026'), 0);
  }
  renderer.domElement.setAttribute('aria-hidden', 'true');
  viewport.prepend(renderer.domElement);

  const controls = new OrbitControls(camera, viewport);
  controls.target.set(.43, .46, -.43);
  controls.enablePan = false;
  controls.minDistance = 1.35;
  controls.maxDistance = 9;
  controls.update();
  controls.saveState();
  viewport.addEventListener('wheel', event => {
    if (document.activeElement !== viewport) event.stopImmediatePropagation();
  }, { capture: true, passive: true });

  const staticLabels: { el: HTMLElement; p: THREE.Vector3 }[] = [];
  let vectorLabels: typeof staticLabels = [];
  function tag(value: string, color: string, p: THREE.Vector3, className = '') {
    const el = document.createElement('span');
    el.className = 'plot-tag ' + className;
    el.textContent = value;
    el.style.color = color;
    labels.append(el);
    return { el, p };
  }

  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    scene.add(line([point([t, 0, 0]), point([t, 1, 0]), point([t, 1, 1])], '#626c7b', .55));
    scene.add(line([point([0, t, 0]), point([1, t, 0]), point([1, t, 1])], '#626c7b', .55));
    scene.add(line([point([1, 0, t]), point([1, 1, t]), point([0, 1, t])], '#626c7b', .55));
  }
  const axes = features.map((feature, i) => {
    const axisEnd = (value: number) => point([i === 0 ? value : 0, i === 1 ? value : 0, i === 2 ? value : 0]);
    const axis = arrow(feature.color, .006);
    scene.add(axis.group);
    const end = axisEnd(1.17);
    axis.set(end);
    const label = tag(`${feature.axis} · ${feature.name}`, feature.color, axisEnd(1.27), 'axis-tag');
    staticLabels.push(label);
    for (const tick of [.5, 1]) {
      const p = axisEnd(tick);
      const offset = i === 2 ? new THREE.Vector3(.025, 0, 0) : new THREE.Vector3(0, -.023, 0);
      scene.add(line([p.clone().sub(offset), p.clone().add(offset)], feature.color, .65));
      staticLabels.push(tag(String(tick), '#a6b0bf', p.clone().addScaledVector(offset, 2.4), 'tick-tag'));
    }
    return { axis, end, label };
  });
  staticLabels.push(tag('0', '#a6b0bf', new THREE.Vector3(-.025, -.055, .035), 'tick-tag'));
  const data = new THREE.Group();
  scene.add(data);
  let width = 1;
  let height = 1;
  let start = -Infinity;
  let shapes: { arrow: ReturnType<typeof arrow>; end: THREE.Vector3; label?: HTMLElement }[] = [];

  function render() {
    renderer.render(scene, camera);
    const placed: { x: number; y: number; width: number }[] = [];
    for (const { el, p } of [...staticLabels, ...vectorLabels]) {
      const projected = p.clone().project(camera);
      const w = el.textContent!.length * 6.9;
      const px = (projected.x + 1) * width / 2;
      const py = (1 - projected.y) * height / 2;
      const x = THREE.MathUtils.clamp(px, w / 2 + 5, width - w / 2 - 5);
      const y = [0, -15, 15, -30, 30, -45, 45].map(offset => py + offset)
        .find(candidate => candidate >= 9 && candidate <= height - 9 &&
          !placed.some(other => Math.abs(other.y - candidate) < 14 && Math.abs(other.x - x) < (other.width + w) / 2 + 3));
      el.hidden = y === undefined || Math.abs(projected.x) > 1.12 || Math.abs(projected.y) > 1.1 ||
        projected.z < -1 || projected.z > 1;
      if (!el.hidden) {
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        placed.push({ x, y: y!, width: w });
      }
    }
  }

  function introduce(now: number) {
    const progress = (delay: number) => THREE.MathUtils.smoothstep(now - start, delay, delay + 340);
    axes.forEach(({ axis, end, label }, i) => {
      axis.set(end.clone().multiplyScalar(progress(i * 85)));
      label.el.style.opacity = String(progress(i * 85));
    });
    shapes.forEach(({ arrow: shape, end, label }, i) => {
      shape.set(end.clone().multiplyScalar(progress(260 + 75 * i)));
      if (label) label.style.opacity = String(progress(260 + 75 * i));
    });
    render();
    if (!motion.matches && now - start < 600 + 75 * shapes.length) requestAnimationFrame(introduce);
  }

  const entrance = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    entrance.disconnect();
    if (!motion.matches) {
      start = performance.now();
      introduce(start);
    }
  }, { threshold: .25 });
  entrance.observe(viewport);

  new ResizeObserver(() => {
    width = viewport.clientWidth || 1;
    height = viewport.clientHeight || 1;
    camera.aspect = width / height;
    camera.fov = width < height ? 43 : 34;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    render();
  }).observe(viewport);

  controls.addEventListener('change', render);
  container.querySelector('[data-reset]')!.addEventListener('click', () => controls.reset());
  const zoom = (factor: number) => {
    const direction = camera.position.clone().sub(controls.target);
    direction.setLength(THREE.MathUtils.clamp(direction.length() * factor, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(direction);
    controls.update();
  };
  container.querySelector('[data-zoom="in"]')!.addEventListener('click', () => zoom(.82));
  container.querySelector('[data-zoom="out"]')!.addEventListener('click', () => zoom(1.22));
  viewport.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const angle = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, -.14], ArrowDown: [0, .14] }[event.key];
    if (!angle && !['+', '=', '-'].includes(event.key)) return;
    event.preventDefault();
    if (!angle) return zoom(event.key === '-' ? 1.22 : .82);
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    spherical.theta += angle[0];
    spherical.phi += angle[1];
    spherical.makeSafe();
    camera.position.setFromSpherical(spherical).add(controls.target);
    controls.update();
  });

  return (vectors: PlotVector[], options: { guides?: Vector; arcs?: boolean } = {}) => {
    for (const object of [...data.children]) {
      const materials = new Set<THREE.Material>();
      object.traverse(child => {
        if (!(child instanceof THREE.Mesh || child instanceof THREE.Line)) return;
        child.geometry.dispose();
        materials.add(child.material as THREE.Material);
      });
      materials.forEach(material => material.dispose());
      data.remove(object);
    }
    vectorLabels.forEach(({ el }) => el.remove());
    vectorLabels = [];
    legend.replaceChildren();
    shapes = vectors.map(({ label, legendLabel, vector, color, dim }, i) => {
      const end = point(vector);
      const shape = arrow(color, dim ? .007 : .012, dim ? .4 : 1);
      shape.set(end);
      data.add(shape.group);
      const entry = document.createElement('span');
      entry.innerHTML = `<i style="--dot:${color}"></i>${legendLabel ?? label} <small>(${vector.map(value => Number(value.toFixed(2))).join(', ')})</small>`;
      legend.append(entry);
      const marker = !dim && end.lengthSq() ? tag(label, color, end.clone().add(new THREE.Vector3(0, .065 + .035 * (i % 2), 0)), 'vector-tag') : undefined;
      if (marker) vectorLabels.push(marker);
      return { arrow: shape, end, label: marker?.el };
    });
    if (options.guides) {
      const [x, y, z] = options.guides;
      const guide = new THREE.LineDashedMaterial({ color: '#aeb4bf', dashSize: .033, gapSize: .025, transparent: true, opacity: .65 });
      const points = [point([x, y, z]), point([x, y, 0]), point([x, 0, 0])];
      data.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), guide).computeLineDistances());
      data.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([points[1], point([0, y, 0])]), guide.clone()).computeLineDistances());
    }
    if (options.arcs && vectors.length) {
      const u = point(vectors[0].vector).normalize();
      vectors.slice(1).forEach((movie, i) => {
        const sim = cosine(vectors[0].vector, movie.vector);
        if (sim === null || sim >= 1 - 1e-12) return;
        const theta = Math.acos(sim);
        const v = point(movie.vector).normalize().addScaledVector(u, -sim).normalize();
        const radius = .34 + .09 * i;
        const points = Array.from({ length: 25 }, (_, j) => {
          const t = theta * j / 24;
          return u.clone().multiplyScalar(radius * Math.cos(t)).addScaledVector(v, radius * Math.sin(t));
        });
        data.add(line(points, movie.color, movie.dim ? .35 : 1));
        if (!movie.dim) vectorLabels.push(tag(`${(theta * 180 / Math.PI).toFixed(1)}°`, movie.color, points[12].clone().multiplyScalar(.83), 'vector-tag'));
      });
    }
    render();
  };
}
