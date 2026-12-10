// components/current-theme/flake3d.js
// Folded-and-cut paper snowflakes. The cut pattern lives in one wedge of the
// fold; it is mirrored around to build the flat sheet (the "texture"), and the
// sheet is then re-folded in 3D: one flat triangle per wedge, alternating
// mountain / valley creases. Each wedge is shaded by how it faces the light.

// Wedge coordinates are [radius, t] with t from 0 (one crease) to 1 (the next);
// t outside 0..1 runs across the crease into the neighbouring wedge.
export const DESIGNS = {
  // sturdy eight-point star, lots of angular windows
  star: {
    arms: 8,
    hole: 4,
    outline: [[0, 0], [52, 0], [44, 0.3], [47, 0.55], [41, 1], [0, 1]],
    holes: [
      [[12, 0], [24, 0.42], [37, 0], [24, -0.42]],
      [[14, 1], [24, 0.55], [35, 1], [24, 1.45]],
      [[40, 0.45], [44, 0.62], [40, 0.8], [37, 0.62]],
    ],
  },
  // round, ruffled six-point flake with big diamond windows
  bloom: {
    arms: 6,
    hole: 4,
    outline: [[0, 0], [50, 0], [45, 0.18], [48, 0.34], [42, 0.55], [46, 0.75], [40, 1], [0, 1]],
    holes: [
      [[10, 0], [24, 0.4], [36, 0], [24, -0.4]],
      [[14, 1], [22, 0.62], [34, 1], [22, 1.38]],
      [[38, 0.35], [42, 0.5], [39, 0.66], [35, 0.5]],
      [[41, 1], [44, 0.9], [46, 1]],
    ],
  },
  // spiky branching flake
  fern: {
    arms: 6,
    hole: 4,
    outline: [[0, 0], [52, 0], [46, 0.15], [49, 0.3], [41, 0.4], [45, 0.6], [36, 0.7], [40, 0.85], [34, 1], [0, 1]],
    holes: [
      [[11, 0], [17, 0.28], [25, 0], [17, -0.28]],
      [[30, 0], [36, 0.18], [42, 0], [36, -0.18]],
      [[12, 1], [18, 0.7], [26, 1], [18, 1.3]],
      [[28, 0.45], [32, 0.55], [29, 0.66], [25, 0.55]],
    ],
  },
};

const TEX = 512;
const TS = TEX / 108; // texture pixels per design unit
const RIM = 62; // wedge triangles reach past the paper edge (radius 52)
const textures = {};

const polar = (r, a) => [TEX / 2 + r * Math.sin(a) * TS, TEX / 2 - r * Math.cos(a) * TS];

// Flat cut sheet: mirrored wedge outlines, then holes punched out.
function makeTexture(name) {
  if (textures[name]) return textures[name];
  const { arms, hole, outline, holes } = DESIGNS[name];
  const n = arms * 2;
  const W = (Math.PI * 2) / n;
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const ctx = c.getContext("2d");

  const wedgePath = (pts, i) => {
    ctx.beginPath();
    pts.forEach(([r, t], k) => {
      // even wedges run crease->crease; odd ones are mirrored across theirs
      const a = i % 2 ? (i + 1 - t) * W : (i + t) * W;
      const [x, y] = polar(r, a);
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
  };

  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.5; // overlap so no hairline seams show at the creases
  for (let i = 0; i < n; i++) {
    wedgePath(outline, i);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < n; i++) {
    for (const h of holes) {
      wedgePath(h, i);
      ctx.fill();
    }
    wedgePath([[0, 0], [hole, 0], [hole, 1]], i);
    ctx.fill();
  }
  textures[name] = c;
  return c;
}

const LIGHT = (() => {
  const l = [-0.35, -0.55, 0.76];
  const m = Math.hypot(...l);
  return l.map((v) => v / m);
})();
const FOCAL = 300;
const FOLD = 5.5; // how far the creases rise and fall
const DISH = -3; // rim sags back a little, like a shallow bowl

// rx, ry in degrees. Paints into `canvas`, sized by its CSS box.
export function drawFlake(canvas, design, rx, ry) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = canvas.clientWidth;
  if (!size) return;
  if (canvas.width !== Math.round(size * dpr)) {
    canvas.width = canvas.height = Math.round(size * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const tex = makeTexture(design);
  const n = DESIGNS[design].arms * 2;
  const W = (Math.PI * 2) / n;
  const scale = canvas.width / 108;
  const mid = canvas.width / 2;

  const ax = (rx * Math.PI) / 180, ay = (ry * Math.PI) / 180;
  const cxr = Math.cos(ax), sxr = Math.sin(ax), cyr = Math.cos(ay), syr = Math.sin(ay);
  const rot = (x, y, z) => {
    const x1 = x * cyr + z * syr;
    const z1 = -x * syr + z * cyr;
    return [x1, y * cxr - z1 * sxr, y * sxr + z1 * cxr];
  };
  const proj = ([x, y, z]) => {
    const p = FOCAL / (FOCAL - z);
    return [mid + x * p * scale, mid + y * p * scale];
  };

  // rim points of the folded sheet: alternating creases up and down
  const rim = [];
  for (let j = 0; j < n; j++) {
    const a = j * W;
    rim.push(rot(Math.sin(a) * RIM, -Math.cos(a) * RIM, DISH + (j % 2 ? FOLD : -FOLD)));
  }
  const centre = rot(0, 0, 0);

  const wedges = [];
  for (let j = 0; j < n; j++) {
    const v0 = rim[j], v1 = rim[(j + 1) % n];
    const e1 = [v0[0] - centre[0], v0[1] - centre[1], v0[2] - centre[2]];
    const e2 = [v1[0] - centre[0], v1[1] - centre[1], v1[2] - centre[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1];
    let ny = e1[2] * e2[0] - e1[0] * e2[2];
    let nz = e1[0] * e2[1] - e1[1] * e2[0];
    const nl = Math.hypot(nx, ny, nz) || 1;
    const diffuse = Math.abs((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nl);
    wedges.push({ j, diffuse, depth: (centre[2] + v0[2] + v1[2]) / 3 });
  }
  wedges.sort((a, b) => a.depth - b.depth);

  const dc = proj(centre);
  const sc = polar(0, 0);
  for (const { j, diffuse } of wedges) {
    const k = (j + 1) % n;
    const d1 = proj(rim[j]), d2 = proj(rim[k]);
    const s1 = polar(RIM, j * W), s2 = polar(RIM, (j + 1) * W);
    // affine map: texture triangle -> screen triangle
    const sx1 = s1[0] - sc[0], sy1 = s1[1] - sc[1], sx2 = s2[0] - sc[0], sy2 = s2[1] - sc[1];
    const det = sx1 * sy2 - sx2 * sy1;
    const dx1 = d1[0] - dc[0], dy1 = d1[1] - dc[1], dx2 = d2[0] - dc[0], dy2 = d2[1] - dc[1];
    const a = (dx1 * sy2 - dx2 * sy1) / det;
    const c = (dx2 * sx1 - dx1 * sx2) / det;
    const b = (dy1 * sy2 - dy2 * sy1) / det;
    const d = (dy2 * sx1 - dy1 * sx2) / det;
    const e = dc[0] - a * sc[0] - c * sc[1];
    const f = dc[1] - b * sc[0] - d * sc[1];

    // clip a hair larger than the wedge so neighbours overlap, not gap
    const grow = (p) => {
      const vx = p[0] - dc[0], vy = p[1] - dc[1], l = Math.hypot(vx, vy) || 1;
      return [p[0] + (vx / l) * 0.8, p[1] + (vy / l) * 0.8];
    };
    const g1 = grow(d1), g2 = grow(d2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dc[0], dc[1]);
    ctx.lineTo(g1[0], g1[1]);
    ctx.lineTo(g2[0], g2[1]);
    ctx.closePath();
    ctx.clip();
    ctx.setTransform(a, b, c, d, e, f);
    ctx.drawImage(tex, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // shade the wedge: facing the light stays white, turned away goes blue-grey
    ctx.globalCompositeOperation = "source-atop";
    const dark = Math.min(0.3, Math.max(0, (0.96 - diffuse) * 0.5));
    ctx.fillStyle = `rgba(86,112,156,${dark.toFixed(3)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  // creases: soft light on the ridges, soft shadow in the valleys
  ctx.globalCompositeOperation = "source-atop";
  ctx.lineWidth = Math.max(0.7, scale * 0.35);
  for (let j = 0; j < n; j++) {
    const p = proj(rim[j]);
    ctx.beginPath();
    ctx.moveTo(dc[0], dc[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.strokeStyle = j % 2 ? "rgba(255,255,255,0.7)" : "rgba(70,95,140,0.35)";
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
}
