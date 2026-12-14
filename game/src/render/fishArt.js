// Drawing a fish so it looks like its species: eight body families (perch, bream, pike, eel, tuna,
// puffer, angler, hatchet), each with its own outline, fins and tail, painted back-to-belly with
// the species' pattern, a warm ink outline and a living eye. Deep fish glow.

const OUTLINE = '#2a1a14';

/** Body half-height as a share of length, per family. */
const DEPTH = { perch: 0.21, bream: 0.31, pike: 0.12, eel: 0.07, tuna: 0.17, puffer: 0.36, angler: 0.26, hatchet: 0.28 };

function bodyPath(ctx, family, L, wag) {
  const h = DEPTH[family] * L;
  const nose = L / 2;
  const tail = -L / 2 + L * 0.16;
  ctx.beginPath();
  if (family === 'eel') {
    ctx.moveTo(nose, 0);
    const segs = 8;
    for (let i = 0; i <= segs; i += 1) {
      const x = nose - (i / segs) * L;
      ctx.lineTo(x, -h * (1 - i / (segs + 2)) + Math.sin(i * 0.9 + wag * 3) * h * 0.9 * (i / segs));
    }
    for (let i = segs; i >= 0; i -= 1) {
      const x = nose - (i / segs) * L;
      ctx.lineTo(x, h * (1 - i / (segs + 2)) + Math.sin(i * 0.9 + wag * 3) * h * 0.9 * (i / segs));
    }
    ctx.closePath();
    return;
  }
  if (family === 'angler') {
    ctx.moveTo(nose, -h * 0.2);
    ctx.bezierCurveTo(nose, -h * 1.5, -L * 0.05, -h * 1.3, tail, -h * 0.3);
    ctx.lineTo(tail, h * 0.3);
    ctx.bezierCurveTo(-L * 0.05, h * 1.1, nose * 0.9, h * 1.2, nose, h * 0.25);
    ctx.closePath();
    return;
  }
  const snout = family === 'pike' ? 0.03 : family === 'puffer' ? 0.5 : 0.25;
  ctx.moveTo(nose, h * 0.1);
  ctx.bezierCurveTo(nose, -h * snout - h * 0.4, nose * 0.4, -h * 1.15, 0, -h);
  ctx.bezierCurveTo(-L * 0.25, -h * 0.85, tail + L * 0.04, -h * 0.35, tail, -h * 0.18);
  ctx.lineTo(tail, h * 0.18);
  ctx.bezierCurveTo(tail + L * 0.04, h * 0.35, -L * 0.25, h * 0.85, 0, h);
  ctx.bezierCurveTo(nose * 0.4, h * 1.05, nose, h * 0.6, nose, h * 0.1);
  ctx.closePath();
}

function tailPath(ctx, family, L, wag) {
  const h = DEPTH[family] * L;
  const base = -L / 2 + L * 0.16;
  const sway = Math.sin(wag) * 0.28;
  ctx.save();
  ctx.translate(base, 0);
  ctx.rotate(sway);
  ctx.beginPath();
  const t = L * (family === 'tuna' ? 0.2 : family === 'puffer' ? 0.12 : 0.18);
  const spread = family === 'tuna' ? h * 1.6 : family === 'bream' ? h * 0.9 : family === 'pike' ? h * 1.4 : h * 1.15;
  ctx.moveTo(4, 0);
  if (family === 'tuna') {
    ctx.quadraticCurveTo(-t * 0.4, -spread * 0.2, -t, -spread);
    ctx.quadraticCurveTo(-t * 0.55, 0, -t, spread);
    ctx.quadraticCurveTo(-t * 0.4, spread * 0.2, 4, 0);
  } else {
    ctx.quadraticCurveTo(-t * 0.5, -spread * 0.3, -t, -spread);
    ctx.quadraticCurveTo(-t * 0.7, 0, -t, spread);
    ctx.quadraticCurveTo(-t * 0.5, spread * 0.3, 4, 0);
  }
  ctx.restore();
}

/** Thin rays fanning through the tail, drawn while the tail path is still current. */
function finRays(ctx, baseX, wag, L, family) {
  const h = DEPTH[family] * L;
  ctx.save();
  ctx.clip();
  ctx.translate(baseX, 0);
  ctx.rotate(Math.sin(wag) * 0.28);
  ctx.strokeStyle = 'rgba(42,26,20,0.35)';
  ctx.lineWidth = Math.max(0.8, L / 220);
  for (let i = -3; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-L * 0.22, (i / 3) * h * 1.6);
    ctx.stroke();
  }
  ctx.restore();
}

function finPaths(ctx, family, L, wag, colors) {
  const h = DEPTH[family] * L;
  ctx.fillStyle = colors.fin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1, L / 110);
  // Dorsal fin.
  ctx.beginPath();
  if (family === 'perch') {
    ctx.moveTo(L * 0.18, -h * 0.95);
    for (let i = 0; i < 6; i += 1) {
      ctx.lineTo(L * (0.15 - i * 0.06), -h * 1.55);
      ctx.lineTo(L * (0.12 - i * 0.06), -h * 1.0);
    }
    ctx.lineTo(-L * 0.24, -h * 0.8);
  } else if (family === 'pike') {
    ctx.moveTo(-L * 0.12, -h * 0.9);
    ctx.quadraticCurveTo(-L * 0.2, -h * 2.2, -L * 0.3, -h * 0.6);
  } else if (family === 'eel') {
    ctx.moveTo(L * 0.2, -h);
    ctx.quadraticCurveTo(-L * 0.1, -h * 2.2, -L * 0.48, -h * 0.3);
  } else if (family === 'tuna') {
    ctx.moveTo(L * 0.1, -h * 0.95);
    ctx.lineTo(-L * 0.02, -h * 1.9);
    ctx.lineTo(-L * 0.08, -h * 0.95);
    for (let i = 0; i < 4; i += 1) {
      ctx.moveTo(-L * (0.16 + i * 0.05), -h * (0.7 - i * 0.1));
      ctx.lineTo(-L * (0.18 + i * 0.05), -h * (1.0 - i * 0.1));
      ctx.lineTo(-L * (0.2 + i * 0.05), -h * (0.62 - i * 0.1));
    }
  } else if (family === 'puffer') {
    ctx.moveTo(-L * 0.12, -h * 0.8);
    ctx.quadraticCurveTo(-L * 0.2, -h * 1.25, -L * 0.28, -h * 0.55);
  } else if (family === 'angler') {
    ctx.moveTo(-L * 0.05, -h * 1.0);
    ctx.quadraticCurveTo(-L * 0.18, -h * 1.5, -L * 0.3, -h * 0.4);
  } else {
    ctx.moveTo(L * 0.12, -h * 0.98);
    ctx.quadraticCurveTo(-L * 0.05, -h * 1.85, -L * 0.26, -h * 0.72);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Belly / anal fin.
  if (family !== 'eel') {
    ctx.beginPath();
    ctx.moveTo(-L * 0.06, h * 0.92);
    ctx.quadraticCurveTo(-L * 0.16, h * 1.6, -L * 0.26, h * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Pectoral fin, flapping.
  ctx.beginPath();
  const px = L * 0.18;
  const flap = Math.sin(wag * 1.7) * 0.35;
  ctx.moveTo(px, h * 0.15);
  ctx.quadraticCurveTo(px - L * 0.1, h * (0.55 + flap), px - L * 0.16, h * (0.35 + flap));
  ctx.quadraticCurveTo(px - L * 0.08, h * 0.2, px, h * 0.15);
  ctx.fillStyle = colors.fin;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
}

function paintPattern(ctx, pattern, family, L, colors) {
  const h = DEPTH[family] * L;
  ctx.fillStyle = colors.back;
  ctx.globalAlpha = 0.55;
  if (pattern === 'stripes') {
    for (let i = 0; i < 6; i += 1) {
      const x = L * 0.3 - i * L * 0.12;
      ctx.beginPath();
      ctx.ellipse(x, -h * 0.1, L * 0.022, h * 1.1, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'spots') {
    for (let i = 0; i < 16; i += 1) {
      const x = L * 0.32 - ((i * 37) % 100) / 100 * L * 0.7;
      const y = -h * 0.7 + ((i * 53) % 100) / 100 * h * 1.0;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.5, L * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'bands') {
    ctx.fillRect(-L / 2, -h * 0.25, L, h * 0.22);
  } else if (pattern === 'scales') {
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = colors.back;
    ctx.lineWidth = Math.max(1, L / 160);
    const s = Math.max(5, L * 0.05);
    for (let x = L * 0.25; x > -L * 0.35; x -= s) {
      for (let y = -h; y < h; y += s * 0.8) {
        ctx.beginPath();
        ctx.arc(x, y, s * 0.6, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * Draw a fish of `species` centred at (x, y), `len` pixels long, facing `dir` (1 right, -1 left).
 * `wag` animates tail and fins. opts: glow (halo strength 0..1), mouth (0..1 open), hooked (bool).
 */
export function drawFish(ctx, species, x, y, len, dir, wag, opts = {}) {
  const L = len;
  const family = species.family;
  const colors = species.colors;
  const h = DEPTH[family] * L;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.tilt ?? 0);
  if (opts.glow) {
    const halo = ctx.createRadialGradient(0, 0, L * 0.1, 0, 0, L * 0.85);
    const glowColor = colors.glow ?? 'hsl(45 100% 70%)';
    halo.addColorStop(0, glowColor.replace('hsl(', 'hsla(').replace(')', ` / ${0.55 * opts.glow})`));
    halo.addColorStop(1, glowColor.replace('hsl(', 'hsla(').replace(')', ' / 0)'));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.85, Math.max(h * 3, L * 0.5), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.2, L / 90);
  ctx.strokeStyle = OUTLINE;
  // Tail.
  if (family !== 'eel') {
    tailPath(ctx, family, L, wag);
    ctx.fillStyle = colors.fin;
    ctx.fill();
    if (L > 60 && !opts.silhouette) {
      finRays(ctx, -L / 2 + L * 0.16, wag, L, family);
      tailPath(ctx, family, L, wag);
    }
    ctx.lineWidth = Math.max(1.2, L / 90);
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
  finPaths(ctx, family, L, wag, colors);
  // Body with back-to-belly shading.
  bodyPath(ctx, family, L, wag);
  const shade = ctx.createLinearGradient(0, -h * 1.1, 0, h * 1.1);
  shade.addColorStop(0, colors.back);
  shade.addColorStop(0.45, colors.body);
  shade.addColorStop(1, colors.belly);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.save();
  ctx.clip();
  paintPattern(ctx, species.pattern, family, L, colors);
  // Sheen along the back.
  const sheen = ctx.createLinearGradient(0, -h, 0, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.25)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-L / 2, -h * 1.2, L, h * 0.9);
  // Gill line.
  ctx.strokeStyle = 'rgba(42,26,20,0.55)';
  ctx.lineWidth = Math.max(1, L / 120);
  ctx.beginPath();
  ctx.arc(L * 0.42, 0, h * 0.75, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  // Lateral line, gill to tail.
  if (L > 50 && family !== 'puffer') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.setLineDash([Math.max(2, L / 60), Math.max(2, L / 70)]);
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -h * 0.25);
    ctx.quadraticCurveTo(0, -h * 0.42, -L * 0.32, -h * 0.05);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  bodyPath(ctx, family, L, wag);
  ctx.lineWidth = Math.max(1.2, L / 90);
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();

  if (opts.silhouette) {
    ctx.restore();
    return;
  }
  if (family === 'puffer') {
    ctx.strokeStyle = OUTLINE;
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const r = h * 0.98;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 1.0, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
      ctx.stroke();
    }
  }
  // Photophores on deep fish.
  if (colors.glow) {
    ctx.fillStyle = colors.glow;
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(L * 0.25 - i * L * 0.09, h * 0.62, Math.max(1.5, L * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Mouth.
  const mouth = opts.mouth ?? 0;
  const nose = L / 2;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1.2, L / 100);
  if (family === 'angler' || family === 'hatchet') {
    ctx.fillStyle = '#3a1020';
    ctx.beginPath();
    ctx.moveTo(nose, h * 0.05);
    ctx.lineTo(nose - L * 0.16, h * (0.3 + mouth * 0.2));
    ctx.lineTo(nose, h * (0.45 + mouth * 0.4));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    for (let i = 0; i < 5; i += 1) {
      const tx = nose - i * L * 0.03;
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.12);
      ctx.lineTo(tx - L * 0.012, h * 0.28);
      ctx.lineTo(tx - L * 0.024, h * 0.12);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(nose - 1, h * 0.12);
    ctx.quadraticCurveTo(nose - L * 0.05, h * (0.22 + mouth * 0.3), nose - L * 0.08, h * 0.16);
    ctx.stroke();
  }
  // Angler's lure.
  if (family === 'angler') {
    const lx = nose + L * 0.12;
    const ly = -h * 1.6 + Math.sin(wag) * 4;
    ctx.beginPath();
    ctx.moveTo(L * 0.25, -h * 1.0);
    ctx.quadraticCurveTo(L * 0.45, -h * 2.0, lx, ly);
    ctx.stroke();
    const bulb = ctx.createRadialGradient(lx, ly, 1, lx, ly, L * 0.12);
    bulb.addColorStop(0, 'rgba(255,250,200,1)');
    bulb.addColorStop(0.3, 'rgba(255,210,110,0.8)');
    bulb.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.arc(lx, ly, L * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  const ex = nose - L * (family === 'pike' ? 0.1 : family === 'eel' ? 0.06 : 0.13);
  const ey = -h * (family === 'angler' ? 0.55 : 0.3);
  const er = Math.max(2.5, L * (family === 'hatchet' ? 0.065 : 0.042));
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#140c0a';
  ctx.beginPath();
  ctx.arc(ex + er * 0.25, ey, er * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ex + er * 0.05, ey - er * 0.3, er * 0.22, 0, Math.PI * 2);
  ctx.fill();
  if (opts.hooked) {
    // The hook in its lip.
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = Math.max(1.5, L / 120);
    ctx.beginPath();
    ctx.arc(nose - L * 0.03, h * 0.28, Math.max(3, L * 0.03), Math.PI * 0.2, Math.PI * 1.3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Pixel length a fish of `cm` is drawn at: real size squeezed so minnows show and giants fit. */
export function fishPixels(cm, big = false) {
  const px = 26 + Math.sqrt(cm) * (big ? 26 : 10);
  return Math.min(big ? 460 : 170, px);
}
