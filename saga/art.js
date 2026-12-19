/* Painted-storybook / Norse woodcut scene renderer. One tailored plate per page. */
(function (root) {
  let raf = 0;
  let current = null;

  function fit(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * dpr));
    const h = Math.max(180, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(w / 400, 0, 0, h / 250, 0, 0);
    return ctx;
  }

  function sky(ctx, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, 250);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 400, 250);
  }

  function hatch(ctx, x, y, w, h, color, step) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.6;
    for (let i = -h; i < w + h; i += step || 7) {
      ctx.beginPath();
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i + h, y + h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function stars(ctx, t) {
    ctx.fillStyle = "rgba(244,230,196,0.85)";
    for (let i = 0; i < 28; i++) {
      const x = (i * 73 + 19) % 390 + 5;
      const y = (i * 41 + 11) % 78 + 6;
      const tw = 0.55 + 0.45 * Math.sin(t * 0.003 + i);
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(x, y, i % 5 === 0 ? 1.3 : 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function sun(ctx, x, y, r, c) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r * 2.4);
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(240,192,112,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function moon(ctx, x, y) {
    ctx.fillStyle = "#efe6c8";
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#15202c";
    ctx.beginPath();
    ctx.arc(x + 6, y - 3, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  function aurora(ctx, t) {
    ctx.save();
    ctx.globalAlpha = 0.45 + 0.12 * Math.sin(t * 0.002);
    const bands = [
      ["#5ad0a0", 28, 18],
      ["#7a6cff", 48, 22],
      ["#4ec4d4", 68, 16],
    ];
    bands.forEach((b, i) => {
      ctx.fillStyle = b[0];
      ctx.beginPath();
      ctx.moveTo(0, b[1]);
      for (let x = 0; x <= 400; x += 20) {
        const y = b[1] + Math.sin(x * 0.02 + t * 0.0015 + i) * b[2];
        ctx.lineTo(x, y);
      }
      ctx.lineTo(400, b[1] + 36);
      ctx.lineTo(0, b[1] + 36);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function mountains(ctx, y, fill, snow) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 250);
    ctx.lineTo(0, y + 20);
    ctx.lineTo(36, y - 28);
    ctx.lineTo(70, y + 8);
    ctx.lineTo(118, y - 48);
    ctx.lineTo(162, y + 6);
    ctx.lineTo(208, y - 26);
    ctx.lineTo(248, y + 12);
    ctx.lineTo(302, y - 54);
    ctx.lineTo(348, y + 4);
    ctx.lineTo(400, y - 18);
    ctx.lineTo(400, 250);
    ctx.closePath();
    ctx.fill();
    hatch(ctx, 0, y - 50, 400, 90, "rgba(0,0,0,0.12)", 8);
    if (snow) {
      ctx.fillStyle = snow;
      ctx.beginPath();
      ctx.moveTo(104, y - 22);
      ctx.lineTo(118, y - 48);
      ctx.lineTo(136, y - 20);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(286, y - 28);
      ctx.lineTo(302, y - 54);
      ctx.lineTo(320, y - 24);
      ctx.fill();
    }
  }

  function sea(ctx, y, deep, foam, t, storm) {
    const g = ctx.createLinearGradient(0, y, 0, 250);
    g.addColorStop(0, foam);
    g.addColorStop(1, deep);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 400, 250 - y);
    ctx.strokeStyle = "rgba(220,234,238,0.45)";
    ctx.lineWidth = storm ? 2 : 1.2;
    const amp = storm ? 8 : 4;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      const yy = y + 10 + row * 16;
      ctx.moveTo(0, yy);
      for (let x = 0; x <= 400; x += 16) {
        ctx.lineTo(x, yy + Math.sin(x * 0.04 + t * 0.003 + row) * amp);
      }
      ctx.stroke();
    }
  }

  function cliffs(ctx) {
    ctx.fillStyle = "#243038";
    ctx.beginPath();
    ctx.moveTo(0, 70);
    ctx.lineTo(0, 250);
    ctx.lineTo(78, 250);
    ctx.lineTo(62, 150);
    ctx.lineTo(28, 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1e2a32";
    ctx.beginPath();
    ctx.moveTo(400, 58);
    ctx.lineTo(400, 250);
    ctx.lineTo(318, 250);
    ctx.lineTo(336, 142);
    ctx.lineTo(372, 98);
    ctx.closePath();
    ctx.fill();
  }

  function hallExt(ctx, x, y, s, glow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "#5a3a24";
    ctx.strokeStyle = "#1a100c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(52, 0);
    ctx.lineTo(104, 42);
    ctx.lineTo(104, 82);
    ctx.lineTo(0, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3a2416";
    ctx.beginPath();
    ctx.moveTo(-8, 44);
    ctx.lineTo(52, -8);
    ctx.lineTo(112, 44);
    ctx.lineTo(104, 42);
    ctx.lineTo(52, 0);
    ctx.lineTo(0, 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glow || "#e2a14a";
    ctx.fillRect(42, 50, 20, 32);
    ctx.fillStyle = "#c9843a";
    ctx.fillRect(14, 52, 14, 12);
    ctx.fillRect(76, 52, 14, 12);
    ctx.strokeStyle = "#2a1810";
    ctx.strokeRect(42, 50, 20, 32);
    ctx.restore();
  }

  function hallInt(ctx) {
    ctx.fillStyle = "#24160f";
    ctx.fillRect(0, 0, 400, 250);
    ctx.fillStyle = "#3a2418";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(400, 0);
    ctx.lineTo(400, 62);
    ctx.lineTo(200, 34);
    ctx.lineTo(0, 62);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? "#2e1c12" : "#342216";
      ctx.fillRect(8 + i * 43, 62, 40, 128);
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.strokeRect(8 + i * 43, 62, 40, 128);
    }
    ctx.strokeStyle = "#4a3020";
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(30 + i * 80, 70);
      ctx.lineTo(55 + i * 80, 28);
      ctx.lineTo(80 + i * 80, 70);
      ctx.stroke();
    }
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(0, 188, 400, 62);
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(16, 168, 78, 22);
    ctx.fillRect(306, 168, 78, 22);
    hatch(ctx, 0, 188, 400, 62, "rgba(0,0,0,0.12)", 9);
  }

  function fire(ctx, x, y, t) {
    ctx.fillStyle = "#1a100c";
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const flick = 1 + 0.08 * Math.sin(t * 0.02);
    ctx.fillStyle = "#e07030";
    ctx.beginPath();
    ctx.moveTo(x, y - 30 * flick);
    ctx.quadraticCurveTo(x - 18, y, x, y + 8);
    ctx.quadraticCurveTo(x + 18, y, x, y - 30 * flick);
    ctx.fill();
    ctx.fillStyle = "#f0d070";
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * flick);
    ctx.quadraticCurveTo(x - 8, y + 2, x, y + 8);
    ctx.quadraticCurveTo(x + 8, y + 2, x, y - 16 * flick);
    ctx.fill();
    ctx.fillStyle = "rgba(240,180,70,0.18)";
    ctx.beginPath();
    ctx.arc(x, y, 48, 0, Math.PI * 2);
    ctx.fill();
  }

  function ship(ctx, x, y, s, sail, flip, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 0.003) * 2);
    ctx.scale(flip ? -s : s, s);
    ctx.fillStyle = "#6b4428";
    ctx.strokeStyle = "#1a100c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, 30);
    ctx.quadraticCurveTo(40, 52, 90, 50);
    ctx.quadraticCurveTo(130, 48, 148, 24);
    ctx.lineTo(132, 16);
    ctx.lineTo(18, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(230,210,168,0.45)";
    ctx.beginPath();
    ctx.moveTo(24, 28);
    ctx.quadraticCurveTo(80, 40, 128, 26);
    ctx.stroke();
    ctx.fillStyle = "#d7c4a4";
    ctx.beginPath();
    ctx.moveTo(132, 20);
    ctx.quadraticCurveTo(158, 8, 150, -6);
    ctx.quadraticCurveTo(160, 6, 148, 16);
    ctx.quadraticCurveTo(140, 20, 132, 20);
    ctx.fill();
    ctx.strokeStyle = "#1a100c";
    ctx.stroke();
    ctx.fillStyle = "#1a100c";
    ctx.beginPath();
    ctx.arc(150, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1a100c";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(74, 18);
    ctx.lineTo(74, -34);
    ctx.stroke();
    ctx.fillStyle = sail || "#a33b32";
    ctx.beginPath();
    ctx.moveTo(74, -32);
    ctx.lineTo(118, 6);
    ctx.lineTo(74, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(82, -18, 18, 3);
    const shields = ["#8d2d32", "#c9a24a", "#1f5278", "#2f6a52", "#8d2d32"];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = shields[i];
      ctx.beginPath();
      ctx.arc(34 + i * 16, 20, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f3e6cf";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.strokeStyle = "#c4a574";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 20, 34);
      ctx.lineTo(28 + i * 20, 50);
      ctx.stroke();
    }
    ctx.restore();
  }

  function person(ctx, x, y, s, opt) {
    const o = opt || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(o.flip ? -s : s, s);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 40, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(-11, 18, 8, 20);
    ctx.fillRect(3, 18, 8, 20);
    ctx.fillStyle = o.cloak || "#7c2432";
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(14, 6);
    ctx.lineTo(18, 28);
    ctx.lineTo(-18, 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1a100c";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = o.skin || "#d7a07a";
    ctx.fillRect(-5, -2, 10, 12);
    ctx.beginPath();
    ctx.arc(0, -10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = o.hair || "#3a2416";
    ctx.beginPath();
    ctx.arc(0, -13, 9, Math.PI, 0);
    ctx.fill();
    if (o.helm !== false) {
      ctx.fillStyle = "#8d97a1";
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.quadraticCurveTo(0, -24, 10, -10);
      ctx.lineTo(8, -8);
      ctx.quadraticCurveTo(0, -18, -8, -8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d5dbe1";
      ctx.fillRect(-1.2, -18, 2.4, 9);
    }
    ctx.fillStyle = "#1a120e";
    ctx.beginPath();
    ctx.arc(-3, -10, 1.1, 0, Math.PI * 2);
    ctx.arc(3.2, -10, 1.1, 0, Math.PI * 2);
    ctx.fill();
    if (o.beard) {
      ctx.fillStyle = o.hair || "#3a2416";
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.quadraticCurveTo(0, 8, 6, -6);
      ctx.fill();
    }
    if (o.shield) {
      ctx.fillStyle = o.shield;
      ctx.beginPath();
      ctx.arc(-18, 12, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f3e6cf";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#c9a24a";
      ctx.beginPath();
      ctx.arc(-18, 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (o.axe) {
      ctx.strokeStyle = "#6b4428";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(10, 8);
      ctx.lineTo(20, -18);
      ctx.stroke();
      ctx.fillStyle = "#c5cdd4";
      ctx.beginPath();
      ctx.moveTo(16, -22);
      ctx.lineTo(30, -16);
      ctx.lineTo(18, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
    }
    if (o.spear) {
      ctx.strokeStyle = "#c4a574";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(12, 30);
      ctx.lineTo(18, -30);
      ctx.stroke();
      ctx.fillStyle = "#d5dbe1";
      ctx.beginPath();
      ctx.moveTo(18, -34);
      ctx.lineTo(14, -24);
      ctx.lineTo(22, -24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function raven(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 0.004) * 1.5);
    ctx.scale(s, s);
    ctx.fillStyle = "#121014";
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, -3, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9a24a";
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.lineTo(22, -1);
    ctx.lineTo(13, 1.5);
    ctx.fill();
    ctx.fillStyle = "#1a181c";
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.quadraticCurveTo(-20, -12, -4, 2);
    ctx.fill();
    ctx.fillStyle = "#f4e6c4";
    ctx.beginPath();
    ctx.arc(11, -4, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function wolf(ctx, x, y, s, flip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -s : s, s);
    ctx.fillStyle = "#8a8680";
    ctx.beginPath();
    ctx.ellipse(0, 8, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.lineTo(28, -1);
    ctx.lineTo(24, 9);
    ctx.lineTo(14, 11);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -2);
    ctx.lineTo(26, -12);
    ctx.lineTo(29, -1);
    ctx.fill();
    ctx.fillStyle = "#e2c14a";
    ctx.beginPath();
    ctx.arc(25, 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6a6660";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(-20, 20);
    ctx.moveTo(-6, 14);
    ctx.lineTo(-8, 22);
    ctx.moveTo(6, 14);
    ctx.lineTo(8, 22);
    ctx.moveTo(14, 12);
    ctx.lineTo(16, 20);
    ctx.stroke();
    ctx.restore();
  }

  function birch(ctx, x, y, h) {
    ctx.fillStyle = "#e8e0d0";
    ctx.fillRect(x, y - h, 7, h);
    ctx.strokeStyle = "#2a241c";
    ctx.lineWidth = 1.4;
    for (let i = 12; i < h - 8; i += 16) {
      ctx.beginPath();
      ctx.moveTo(x, y - h + i);
      ctx.lineTo(x + 7, y - h + i);
      ctx.stroke();
    }
    ctx.strokeStyle = "#3d4a32";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, y - h);
    ctx.quadraticCurveTo(x - 20, y - h + 22, x - 8, y - h + 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 3, y - h + 10);
    ctx.quadraticCurveTo(x + 26, y - h + 24, x + 12, y - h + 44);
    ctx.stroke();
  }

  function barrow(ctx, x, y) {
    ctx.fillStyle = "#3d4a32";
    ctx.beginPath();
    ctx.ellipse(x, y + 20, 78, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a5a38";
    ctx.beginPath();
    ctx.moveTo(x - 78, y + 20);
    ctx.quadraticCurveTo(x, y - 42, x + 78, y + 20);
    ctx.fill();
    ctx.fillStyle = "#1a1814";
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 18);
    ctx.lineTo(x - 18, y - 2);
    ctx.quadraticCurveTo(x, y - 18, x + 18, y - 2);
    ctx.lineTo(x + 18, y + 18);
    ctx.fill();
    runes(ctx, x - 30, y - 6);
  }

  function runes(ctx, x, y, t) {
    ctx.save();
    ctx.strokeStyle = "rgba(125,255,200," + (0.55 + 0.35 * Math.sin(t * 0.004)) + ")";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 16);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x + 16, y);
    ctx.lineTo(x + 24, y + 16);
    ctx.moveTo(x + 24, y);
    ctx.lineTo(x + 16, y + 16);
    ctx.moveTo(x + 34, y);
    ctx.lineTo(x + 34, y + 16);
    ctx.moveTo(x + 34, y);
    ctx.lineTo(x + 42, y);
    ctx.moveTo(x + 34, y + 8);
    ctx.lineTo(x + 40, y + 8);
    ctx.stroke();
    ctx.restore();
  }

  function draugr(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#3a4038";
    ctx.fillRect(-18, 12, 36, 42);
    ctx.fillStyle = "#8a9080";
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7dffc8";
    ctx.beginPath();
    ctx.arc(-4.5, -1, 2.4, 0, Math.PI * 2);
    ctx.arc(5, -1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2a3028";
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(0, 14, 8, 8);
    ctx.stroke();
    ctx.strokeStyle = "#8a9080";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-16, 18);
    ctx.lineTo(-30, 34);
    ctx.moveTo(16, 18);
    ctx.lineTo(32, 32);
    ctx.stroke();
    ctx.restore();
  }

  function valkyrie(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 0.003) * 3);
    ctx.fillStyle = "rgba(232,224,208,0.94)";
    ctx.beginPath();
    ctx.moveTo(-58, 18);
    ctx.quadraticCurveTo(-28, -8, -8, 10);
    ctx.quadraticCurveTo(-30, -30, -54, 4);
    ctx.quadraticCurveTo(-40, 8, -58, 18);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(58, 18);
    ctx.quadraticCurveTo(28, -8, 8, 10);
    ctx.quadraticCurveTo(30, -30, 54, 4);
    ctx.quadraticCurveTo(40, 8, 58, 18);
    ctx.fill();
    ctx.fillStyle = "#c4a574";
    ctx.beginPath();
    ctx.ellipse(0, 40, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8d97a1";
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(12, 8);
    ctx.lineTo(14, 34);
    ctx.lineTo(-14, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e7c2a0";
    ctx.beginPath();
    ctx.arc(0, -2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9a24a";
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(0, -20, 10, -4);
    ctx.lineTo(8, 0);
    ctx.quadraticCurveTo(0, -12, -8, 0);
    ctx.fill();
    ctx.strokeStyle = "#f0d7a4";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(14, 12);
    ctx.lineTo(24, -28);
    ctx.stroke();
    ctx.fillStyle = "#d5dbe1";
    ctx.beginPath();
    ctx.moveTo(24, -32);
    ctx.lineTo(20, -22);
    ctx.lineTo(28, -22);
    ctx.fill();
    ctx.restore();
  }

  function snow(ctx, t, n) {
    ctx.fillStyle = "rgba(244,240,230,0.85)";
    for (let i = 0; i < n; i++) {
      const x = (i * 47 + t * 0.02) % 400;
      const y = (i * 29 + t * 0.04) % 250;
      ctx.beginPath();
      ctx.arc(x, y, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function rain(ctx, t) {
    ctx.strokeStyle = "rgba(197,212,220,0.5)";
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 34; i++) {
      const x = (i * 29 + 8) % 400;
      const y = (i * 17 + t * 0.18) % 250;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  }

  function mist(ctx, t) {
    ctx.fillStyle = "rgba(215,224,228,0.18)";
    ctx.beginPath();
    ctx.ellipse(90 + Math.sin(t * 0.001) * 8, 176, 100, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(270 + Math.cos(t * 0.001) * 8, 192, 120, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function torch(ctx, x, y, t) {
    ctx.fillStyle = "#6b4428";
    ctx.fillRect(x, y, 3.5, 24);
    fire(ctx, x + 2, y - 2, t);
  }

  function highSeat(ctx, x, y) {
    ctx.fillStyle = "#5a3a22";
    ctx.strokeStyle = "#1a100c";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 34);
    ctx.lineTo(x - 20, y);
    ctx.lineTo(x + 20, y);
    ctx.lineTo(x + 24, y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#6b4428";
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x, y - 20);
    ctx.lineTo(x + 18, y);
    ctx.fill();
  }

  function deadJarl(ctx, x, y) {
    highSeat(ctx, x, y);
    ctx.fillStyle = "#6b4428";
    ctx.fillRect(x - 16, y + 16, 32, 22);
    ctx.fillStyle = "#c4b09a";
    ctx.beginPath();
    ctx.arc(x, y + 8, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2416";
    ctx.beginPath();
    ctx.arc(x, y + 4, 11, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = "#5a4030";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 8);
    ctx.lineTo(x - 1, y + 8);
    ctx.moveTo(x + 2, y + 8);
    ctx.lineTo(x + 6, y + 8);
    ctx.stroke();
    ctx.fillStyle = "#4a3020";
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 16);
    ctx.quadraticCurveTo(x, y + 28, x + 6, y + 16);
    ctx.fill();
    ctx.strokeStyle = "#e2b15a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + 16, y + 24, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#8d2d32";
    ctx.fillRect(x - 5, y + 18, 10, 3);
  }

  function woodcutFrame(ctx) {
    ctx.strokeStyle = "rgba(226,177,90,0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 392, 242);
    ctx.strokeStyle = "rgba(20,12,8,0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, 384, 234);
  }

  const painters = {
    title(ctx, t) {
      sky(ctx, ["#0b1420", "#1c3044", "#c4784a"]);
      sun(ctx, 78, 48, 16, "#f0c070");
      mountains(ctx, 92, "#24343c", "#dfe8ea");
      sea(ctx, 150, "#1a3a4a", "#2a5a68", t, false);
      cliffs(ctx);
      hallExt(ctx, 42, 112, 0.95, "#e2a14a");
      ship(ctx, 148, 168, 1.2, "#a33b32", false, t);
      raven(ctx, 304, 62, 1.35, t);
      mist(ctx, t);
    },
    dawn(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 198, t);
      deadJarl(ctx, 200, 112);
      raven(ctx, 278, 48, 1.2, t);
      person(ctx, 72, 168, 1.15, { cloak: "#2c5b46", spear: true, beard: true });
      person(ctx, 328, 168, 1.15, { cloak: "#1d4e72", shield: "#8d2d32", flip: true });
      mist(ctx, t);
    },
    oath(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 204, t);
      person(ctx, 200, 148, 1.35, { cloak: "#7c2432", axe: true });
      ctx.strokeStyle = "#e2b15a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(216, 168, 10, 0, Math.PI * 2);
      ctx.stroke();
      person(ctx, 78, 176, 1, { cloak: "#2c5b46", spear: true });
      person(ctx, 118, 180, 1, { cloak: "#1d4e72", shield: "#c9a24a" });
      person(ctx, 300, 178, 1, { cloak: "#6d4a28", spear: true, flip: true });
      person(ctx, 342, 174, 1, { cloak: "#3c3564", shield: "#8d2d32", flip: true });
    },
    axe(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 204, t);
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(146, 150, 110, 16);
      ctx.strokeStyle = "#6b4428";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(164, 156);
      ctx.lineTo(240, 126);
      ctx.stroke();
      ctx.fillStyle = "#c5cdd4";
      ctx.beginPath();
      ctx.moveTo(232, 116);
      ctx.lineTo(266, 128);
      ctx.lineTo(236, 144);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(250, 124);
      ctx.lineTo(256, 132);
      ctx.stroke();
      person(ctx, 88, 168, 1.2, { cloak: "#7c2432" });
      raven(ctx, 318, 46, 1.05, t);
    },
    raven(ctx, t) {
      sky(ctx, ["#1c3044", "#3a5870", "#d7c4a4"]);
      mountains(ctx, 88, "#2a3c44", "#e8eef0");
      sea(ctx, 148, "#1e4454", "#2f6470", t, false);
      ship(ctx, 118, 162, 1.25, "#1f5278", false, t);
      raven(ctx, 252, 112, 1.5, t);
      person(ctx, 68, 188, 1.15, { cloak: "#7c2432" });
      mist(ctx, t);
    },
    skald(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 204, t);
      person(ctx, 188, 148, 1.25, { cloak: "#6d4a28", helm: false, hair: "#c9a24a" });
      ctx.fillStyle = "#c9a24a";
      ctx.beginPath();
      ctx.ellipse(228, 168, 16, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(228, 156);
      ctx.lineTo(228, 180);
      ctx.stroke();
      person(ctx, 78, 176, 1, { cloak: "#2c5b46" });
      deadJarl(ctx, 322, 116);
    },
    fjord_sail(ctx, t) {
      sky(ctx, ["#3a5870", "#7aa0b0", "#d7c4a4"]);
      mountains(ctx, 80, "#2f4450", "#e8eef0");
      sea(ctx, 140, "#1e4a5c", "#2f6a78", t, false);
      ship(ctx, 28, 158, 1.05, "#a33b32", false, t);
      ship(ctx, 148, 172, 1.2, "#1f5278", false, t);
      ship(ctx, 268, 160, 1, "#2f6a52", false, t);
      hallExt(ctx, 304, 92, 0.55, "#e2a14a");
    },
    volva(ctx, t) {
      sky(ctx, ["#1a2830", "#2a4038", "#6a7a58"]);
      ctx.fillStyle = "#2a3328";
      ctx.fillRect(0, 170, 400, 80);
      birch(ctx, 36, 196, 128);
      birch(ctx, 88, 206, 148);
      birch(ctx, 322, 200, 136);
      birch(ctx, 362, 192, 116);
      fire(ctx, 200, 190, t);
      person(ctx, 200, 148, 1.2, { cloak: "#3c3564", helm: false, hair: "#d7c4a4" });
      ctx.strokeStyle = "#c4a574";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(216, 150);
      ctx.lineTo(234, 108);
      ctx.stroke();
      mist(ctx, t);
    },
    riders(ctx, t) {
      sky(ctx, ["#6a7a88", "#a8b4b8", "#d7c4a4"]);
      mountains(ctx, 70, "#4a5560", "#f0f4f6");
      ctx.fillStyle = "#dfe6ea";
      ctx.beginPath();
      ctx.moveTo(0, 180);
      ctx.quadraticCurveTo(120, 150, 220, 176);
      ctx.quadraticCurveTo(320, 198, 400, 160);
      ctx.lineTo(400, 250);
      ctx.lineTo(0, 250);
      ctx.fill();
      person(ctx, 120, 166, 1.15, { cloak: "#7c2432", spear: true });
      person(ctx, 172, 172, 1.05, { cloak: "#1d4e72", spear: true });
      person(ctx, 224, 168, 1.05, { cloak: "#2c5b46", spear: true });
      snow(ctx, t, 22);
    },
    hunt(ctx, t) {
      sky(ctx, ["#0e1620", "#1a2830", "#2a3840"]);
      moon(ctx, 332, 38);
      stars(ctx, t);
      ctx.fillStyle = "#dfe6ea";
      ctx.fillRect(0, 176, 400, 74);
      birch(ctx, 46, 204, 136);
      birch(ctx, 138, 214, 156);
      birch(ctx, 282, 208, 146);
      birch(ctx, 352, 200, 124);
      ctx.strokeStyle = "rgba(141,45,50,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(80, 214);
      ctx.quadraticCurveTo(140, 200, 180, 216);
      ctx.quadraticCurveTo(230, 228, 268, 210);
      ctx.stroke();
      person(ctx, 200, 174, 1.15, { cloak: "#7c2432", axe: true });
      torch(ctx, 216, 166, t);
    },
    challenge(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 208, t);
      highSeat(ctx, 200, 104);
      ctx.strokeStyle = "#c5cdd4";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(166, 128);
      ctx.lineTo(234, 128);
      ctx.stroke();
      person(ctx, 200, 156, 1.25, { cloak: "#7c2432", axe: true });
      person(ctx, 68, 176, 1, { cloak: "#2c5b46", shield: "#8d2d32" });
      person(ctx, 108, 180, 1, { cloak: "#1d4e72" });
      person(ctx, 302, 178, 1, { cloak: "#6d4a28", flip: true });
      person(ctx, 342, 174, 1, { cloak: "#3c3564", shield: "#c9a24a", flip: true });
    },
    lone_sea(ctx, t) {
      sky(ctx, ["#4a6070", "#8aa0aa", "#d0c4b0"]);
      sea(ctx, 118, "#1a4050", "#2a6070", t, true);
      ctx.fillStyle = "#6b4428";
      ctx.strokeStyle = "#1a100c";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(148, 168 + Math.sin(t * 0.004) * 2);
      ctx.quadraticCurveTo(200, 190, 262, 166);
      ctx.lineTo(248, 156);
      ctx.lineTo(160, 158);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      person(ctx, 204, 138, 0.95, { cloak: "#7c2432" });
      ctx.fillStyle = "#2a3338";
      ctx.beginPath();
      ctx.ellipse(58, 152, 26, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(344, 160, 32, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      rain(ctx, t);
    },
    raven_ship(ctx, t) {
      sky(ctx, ["#243848", "#4a6880", "#c4b090"]);
      sea(ctx, 138, "#1c4656", "#2c6874", t, false);
      ship(ctx, 78, 158, 1.5, "#a33b32", false, t);
      raven(ctx, 268, 100, 1.55, t);
      person(ctx, 64, 190, 1, { cloak: "#1d4e72", spear: true });
      person(ctx, 108, 194, 1, { cloak: "#2c5b46" });
    },
    tide(ctx, t) {
      sky(ctx, ["#c4784a", "#e0b070", "#f0d7a4"]);
      sun(ctx, 58, 48, 15, "#f0c070");
      sea(ctx, 150, "#2a5a68", "#3a7080", t, false);
      ctx.fillStyle = "#8a7a58";
      ctx.beginPath();
      ctx.moveTo(0, 168);
      ctx.quadraticCurveTo(80, 150, 160, 172);
      ctx.quadraticCurveTo(260, 190, 400, 160);
      ctx.lineTo(400, 250);
      ctx.lineTo(0, 250);
      ctx.fill();
      ship(ctx, 176, 166, 1.15, "#1f5278", false, t);
      raven(ctx, 304, 116, 1.25, t);
      ctx.fillStyle = "#3a4a38";
      ctx.beginPath();
      ctx.ellipse(88, 204, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    believe(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 206, t);
      person(ctx, 138, 156, 1.15, { cloak: "#6d4a28", helm: false, hair: "#c9a24a" });
      person(ctx, 252, 154, 1.2, { cloak: "#7c2432", axe: true });
      ctx.fillStyle = "#c9a24a";
      ctx.fillRect(188, 176, 24, 14);
      person(ctx, 68, 180, 1, { cloak: "#2c5b46", spear: true });
      person(ctx, 332, 178, 1, { cloak: "#1d4e72", spear: true, flip: true });
    },
    accuse(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 206, t);
      person(ctx, 156, 154, 1.2, { cloak: "#6d4a28", helm: false, hair: "#c9a24a" });
      person(ctx, 250, 152, 1.25, { cloak: "#7c2432", axe: true });
      person(ctx, 332, 170, 1, { cloak: "#3c3564", helm: false });
      ctx.fillStyle = "#c9a24a";
      ctx.fillRect(318, 188, 16, 10);
    },
    witness(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 206, t);
      person(ctx, 78, 168, 1, { cloak: "#5a4a38", helm: false });
      person(ctx, 200, 158, 1.2, { cloak: "#7c2432" });
      person(ctx, 314, 166, 1.05, { cloak: "#2c5b46", spear: true, beard: true });
      ctx.fillStyle = "#8d2d32";
      ctx.fillRect(188, 188, 16, 12);
    },
    dark_sail(ctx, t) {
      sky(ctx, ["#2a3848", "#4a6070", "#8a9090"]);
      sea(ctx, 130, "#163848", "#245868", t, true);
      ship(ctx, 18, 158, 1.2, "#a33b32", false, t);
      ship(ctx, 214, 148, 1.3, "#1a1a1e", true, t);
      person(ctx, 312, 124, 0.9, { cloak: "#3a3028", flip: true });
      rain(ctx, t);
    },
    skerries(ctx, t) {
      sky(ctx, ["#4a6878", "#8ab0b8", "#d7e0d0"]);
      sea(ctx, 128, "#1e5060", "#2f7080", t, false);
      ctx.fillStyle = "#2a3338";
      ctx.beginPath();
      ctx.ellipse(70, 170, 52, 24, 0, 0, Math.PI * 2);
      ctx.ellipse(152, 188, 38, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(332, 178, 56, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6a7068";
      ctx.beginPath();
      ctx.ellipse(204, 202, 11, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(232, 210, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ship(ctx, 176, 148, 0.95, "#a33b32", false, t);
    },
    open_sea(ctx, t) {
      sky(ctx, ["#1c3048", "#3a5878", "#88a0b0"]);
      sea(ctx, 118, "#123848", "#1e5464", t, true);
      ship(ctx, 132, 148, 1.25, "#a33b32", false, t);
      ctx.fillStyle = "#1a1a1e";
      ctx.beginPath();
      ctx.moveTo(304, 130);
      ctx.lineTo(324, 126);
      ctx.lineTo(316, 140);
      ctx.fill();
      mist(ctx, t);
    },
    wood_omen(ctx, t) {
      sky(ctx, ["#142028", "#243830", "#4a5a40"]);
      ctx.fillStyle = "#243028";
      ctx.fillRect(0, 174, 400, 76);
      birch(ctx, 28, 200, 126);
      birch(ctx, 352, 204, 134);
      fire(ctx, 200, 192, t);
      raven(ctx, 200, 148, 1.15, t);
      person(ctx, 148, 168, 1.05, { cloak: "#3c3564", helm: false, hair: "#d7c4a4" });
      person(ctx, 252, 170, 1.05, { cloak: "#7c2432" });
    },
    barrow_mouth(ctx, t) {
      sky(ctx, ["#1a2430", "#2a3840", "#5a6860"]);
      moon(ctx, 58, 40);
      stars(ctx, t);
      ctx.fillStyle = "#2a3328";
      ctx.fillRect(0, 180, 400, 70);
      barrow(ctx, 214, 148);
      person(ctx, 88, 176, 1.15, { cloak: "#7c2432" });
      torch(ctx, 104, 166, t);
      mist(ctx, t);
    },
    mountain_camp(ctx, t) {
      sky(ctx, ["#2a3848", "#6a7880", "#c4b8a0"]);
      mountains(ctx, 64, "#4a5560", "#f4f7f8");
      ctx.fillStyle = "#dfe6ea";
      ctx.fillRect(0, 176, 400, 74);
      ctx.fillStyle = "#6a5a48";
      ctx.beginPath();
      ctx.moveTo(148, 176);
      ctx.lineTo(200, 126);
      ctx.lineTo(252, 176);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
      fire(ctx, 200, 190, t);
      person(ctx, 118, 176, 1.05, { cloak: "#1d4e72", spear: true });
      person(ctx, 282, 174, 1.05, { cloak: "#6d4a28", beard: true, flip: true });
      snow(ctx, t, 16);
    },
    night_wolves(ctx, t) {
      sky(ctx, ["#0c1218", "#1a2430", "#2a3438"]);
      moon(ctx, 322, 34);
      stars(ctx, t);
      ctx.fillStyle = "#dfe6ea";
      ctx.fillRect(0, 178, 400, 72);
      birch(ctx, 36, 204, 136);
      birch(ctx, 98, 214, 154);
      birch(ctx, 302, 210, 144);
      birch(ctx, 362, 200, 122);
      wolf(ctx, 162, 188, 1.15);
      wolf(ctx, 232, 196, 1.05, true);
      wolf(ctx, 284, 186, 0.95);
      person(ctx, 68, 176, 1.1, { cloak: "#7c2432", axe: true });
    },
    hall_blood(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 208, t);
      ctx.strokeStyle = "rgba(141,45,50,0.8)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(78, 202);
      ctx.quadraticCurveTo(140, 188, 200, 206);
      ctx.quadraticCurveTo(270, 220, 324, 196);
      ctx.stroke();
      person(ctx, 200, 156, 1.2, { cloak: "#7c2432" });
      person(ctx, 88, 176, 1, { cloak: "#5a4a38", helm: false });
      highSeat(ctx, 322, 114);
    },
    feast(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 210, t);
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(64, 168, 272, 18);
      ctx.fillStyle = "#8d2d32";
      ctx.beginPath();
      ctx.ellipse(118, 166, 11, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(282, 166, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c9a24a";
      ctx.beginPath();
      ctx.ellipse(200, 164, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      person(ctx, 88, 148, 1.05, { cloak: "#2c5b46", helm: false });
      person(ctx, 200, 144, 1.15, { cloak: "#7c2432" });
      person(ctx, 314, 148, 1.05, { cloak: "#6d4a28", helm: false, flip: true });
    },
    board_fight(ctx, t) {
      sky(ctx, ["#3a4850", "#6a7878", "#a09080"]);
      sea(ctx, 150, "#1a4050", "#2a6070", t, true);
      ship(ctx, 24, 168, 1.25, "#a33b32", false, t);
      ship(ctx, 196, 164, 1.25, "#1a1a1e", true, t);
      person(ctx, 150, 148, 1, { cloak: "#7c2432", shield: "#8d2d32", axe: true });
      person(ctx, 236, 146, 1, { cloak: "#3a3028", shield: "#1d4e72", spear: true, flip: true });
      rain(ctx, t);
    },
    parley_sea(ctx, t) {
      sky(ctx, ["#4a6878", "#88a8b0", "#d0c8b0"]);
      sea(ctx, 140, "#1e4a5c", "#2f6a78", t, false);
      ship(ctx, 8, 162, 1.1, "#a33b32", false, t);
      ship(ctx, 226, 156, 1.15, "#1a1a1e", true, t);
      ctx.fillStyle = "#f4f0e6";
      ctx.beginPath();
      ctx.arc(200, 126, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
      person(ctx, 118, 138, 0.9, { cloak: "#7c2432" });
      person(ctx, 284, 134, 0.9, { cloak: "#3a3028", flip: true });
    },
    beach_land(ctx, t) {
      sky(ctx, ["#c4784a", "#e0a060", "#f0d0a0"]);
      sea(ctx, 150, "#2a5a68", "#3a7080", t, false);
      ctx.fillStyle = "#7a6a50";
      ctx.beginPath();
      ctx.moveTo(0, 170);
      ctx.quadraticCurveTo(100, 150, 200, 174);
      ctx.quadraticCurveTo(310, 190, 400, 158);
      ctx.lineTo(400, 250);
      ctx.lineTo(0, 250);
      ctx.fill();
      ship(ctx, 28, 166, 1.1, "#a33b32", false, t);
      person(ctx, 220, 166, 1, { cloak: "#3a3028", shield: "#8d2d32", spear: true });
      person(ctx, 262, 170, 1, { cloak: "#1d4e72", shield: "#c9a24a", spear: true });
      person(ctx, 304, 166, 1, { cloak: "#2c5b46", shield: "#8d2d32", spear: true });
      hallExt(ctx, 304, 92, 0.62, "#e2a14a");
    },
    gale(ctx, t) {
      sky(ctx, ["#1a2228", "#2a343c", "#4a5458"]);
      sea(ctx, 108, "#0e2834", "#1a4050", t, true);
      ship(ctx, 112, 148, 1.3, "#5a3030", false, t);
      rain(ctx, t);
      ctx.strokeStyle = "rgba(138,160,170,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 42);
      ctx.quadraticCurveTo(80, 12, 160, 52);
      ctx.quadraticCurveTo(260, 8, 400, 46);
      ctx.stroke();
    },
    barrow_deep(ctx, t) {
      ctx.fillStyle = "#141810";
      ctx.fillRect(0, 0, 400, 250);
      ctx.fillStyle = "#1c2218";
      ctx.beginPath();
      ctx.moveTo(36, 40);
      ctx.quadraticCurveTo(200, 8, 364, 40);
      ctx.lineTo(364, 224);
      ctx.lineTo(36, 224);
      ctx.closePath();
      ctx.fill();
      runes(ctx, 68, 68, t);
      runes(ctx, 282, 78, t);
      ctx.fillStyle = "#3a4030";
      ctx.fillRect(168, 118, 64, 78);
      draugr(ctx, 200, 108);
      ctx.fillStyle = "#c9a24a";
      ctx.beginPath();
      ctx.arc(148, 190, 6, 0, Math.PI * 2);
      ctx.arc(168, 196, 5, 0, Math.PI * 2);
      ctx.arc(252, 192, 6, 0, Math.PI * 2);
      ctx.fill();
      torch(ctx, 88, 148, t);
      person(ctx, 78, 176, 1, { cloak: "#7c2432" });
    },
    ridge(ctx, t) {
      sky(ctx, ["#8aa0b0", "#c5d0d4", "#e8eef0"]);
      mountains(ctx, 50, "#6a7880", "#ffffff");
      ctx.fillStyle = "#e8eef0";
      ctx.beginPath();
      ctx.moveTo(0, 140);
      ctx.lineTo(80, 120);
      ctx.lineTo(160, 150);
      ctx.lineTo(240, 110);
      ctx.lineTo(320, 146);
      ctx.lineTo(400, 124);
      ctx.lineTo(400, 250);
      ctx.lineTo(0, 250);
      ctx.fill();
      person(ctx, 200, 148, 1.1, { cloak: "#7c2432" });
      snow(ctx, t, 40);
      mist(ctx, t);
    },
    wolf_fight(ctx, t) {
      sky(ctx, ["#1a2430", "#2a3840", "#4a5450"]);
      ctx.fillStyle = "#dfe6ea";
      ctx.fillRect(0, 176, 400, 74);
      birch(ctx, 36, 204, 126);
      birch(ctx, 352, 200, 130);
      fire(ctx, 200, 202, t);
      wolf(ctx, 256, 186, 1.3, true);
      person(ctx, 136, 166, 1.2, { cloak: "#7c2432", axe: true });
      snow(ctx, t, 18);
    },
    traitor(ctx, t) {
      ctx.fillStyle = "#1a120e";
      ctx.fillRect(0, 0, 400, 250);
      ctx.fillStyle = "#2a1c14";
      ctx.fillRect(36, 28, 328, 204);
      ctx.fillStyle = "#120c0a";
      ctx.fillRect(168, 68, 64, 148);
      torch(ctx, 78, 88, t);
      person(ctx, 138, 158, 1.15, { cloak: "#7c2432" });
      person(ctx, 254, 162, 1.05, { cloak: "#3c3564", helm: false });
      ctx.fillStyle = "#c9a24a";
      ctx.fillRect(264, 186, 14, 10);
    },
    mead_poison(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 208, t);
      person(ctx, 200, 148, 1.3, { cloak: "#7c2432" });
      ctx.fillStyle = "#c9a24a";
      ctx.beginPath();
      ctx.moveTo(214, 168);
      ctx.quadraticCurveTo(232, 148, 250, 168);
      ctx.quadraticCurveTo(232, 186, 214, 168);
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
      person(ctx, 78, 176, 1, { cloak: "#2c5b46", helm: false });
      person(ctx, 322, 174, 1, { cloak: "#6d4a28", helm: false, flip: true });
    },
    skarde_deck(ctx, t) {
      sky(ctx, ["#3a4048", "#6a7070", "#a09078"]);
      sea(ctx, 156, "#1a4050", "#2a6070", t, true);
      ship(ctx, 68, 168, 1.45, "#1a1a1e", false, t);
      person(ctx, 148, 146, 1.2, { cloak: "#7c2432", axe: true });
      person(ctx, 246, 144, 1.2, { cloak: "#3a3028", beard: true, spear: true, flip: true });
    },
    shield_wall(ctx, t) {
      sky(ctx, ["#6a5848", "#a08060", "#d0b080"]);
      ctx.fillStyle = "#7a6a50";
      ctx.beginPath();
      ctx.moveTo(0, 158);
      ctx.quadraticCurveTo(80, 140, 160, 164);
      ctx.quadraticCurveTo(280, 184, 400, 154);
      ctx.lineTo(400, 250);
      ctx.lineTo(0, 250);
      ctx.fill();
      sea(ctx, 206, "#2a5a68", "#3a7080", t, false);
      for (let i = 0; i < 6; i++) {
        person(ctx, 42 + i * 34, 154, 0.95, { cloak: "#7c2432", shield: i % 2 ? "#8d2d32" : "#c9a24a", spear: true });
      }
      for (let i = 0; i < 5; i++) {
        person(ctx, 248 + i * 30, 146, 0.92, { cloak: "#3a3028", shield: "#1d4e72", spear: true, flip: true });
      }
    },
    storm_mast(ctx, t) {
      sky(ctx, ["#141c22", "#243038", "#3a484c"]);
      sea(ctx, 150, "#0e2834", "#1a4050", t, true);
      ctx.strokeStyle = "#2a1810";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(200, 16);
      ctx.lineTo(200, 204);
      ctx.stroke();
      ctx.fillStyle = "rgba(90,48,48,0.85)";
      ctx.beginPath();
      ctx.moveTo(200, 36);
      ctx.lineTo(286, 92);
      ctx.lineTo(200, 104);
      ctx.closePath();
      ctx.fill();
      person(ctx, 200, 118, 1.1, { cloak: "#7c2432" });
      rain(ctx, t);
    },
    draugr_rise(ctx, t) {
      ctx.fillStyle = "#10140e";
      ctx.fillRect(0, 0, 400, 250);
      runes(ctx, 56, 48, t);
      runes(ctx, 304, 54, t);
      draugr(ctx, 236, 96);
      person(ctx, 118, 158, 1.2, { cloak: "#7c2432", axe: true });
      torch(ctx, 76, 138, t);
      ctx.fillStyle = "rgba(125,255,200,0.12)";
      ctx.beginPath();
      ctx.ellipse(236, 204, 54, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    ice_choice(ctx, t) {
      sky(ctx, ["#6a88a0", "#a8c0d0", "#e0eef4"]);
      mountains(ctx, 40, "#5a7080", "#ffffff");
      ctx.fillStyle = "#c5e0ea";
      ctx.beginPath();
      ctx.moveTo(158, 78);
      ctx.lineTo(202, 68);
      ctx.lineTo(244, 90);
      ctx.lineTo(232, 250);
      ctx.lineTo(168, 250);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8ab0c0";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(176, 120);
      ctx.lineTo(226, 130);
      ctx.moveTo(174, 160);
      ctx.lineTo(228, 168);
      ctx.moveTo(172, 200);
      ctx.lineTo(230, 206);
      ctx.stroke();
      person(ctx, 200, 148, 1, { cloak: "#7c2432" });
      snow(ctx, t, 22);
    },
    hall_knives(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 210, t);
      ctx.save();
      ctx.translate(100, 184);
      ctx.rotate(-0.3);
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(-40, -7, 80, 14);
      ctx.restore();
      ctx.save();
      ctx.translate(300, 188);
      ctx.rotate(0.28);
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(-40, -7, 80, 14);
      ctx.restore();
      person(ctx, 200, 148, 1.25, { cloak: "#7c2432", axe: true });
      person(ctx, 86, 168, 1, { cloak: "#3a3028", spear: true });
      person(ctx, 138, 174, 1, { cloak: "#1d4e72", shield: "#8d2d32" });
      person(ctx, 282, 170, 1, { cloak: "#6d4a28", spear: true, flip: true });
      person(ctx, 334, 166, 1, { cloak: "#3c3564", axe: true, flip: true });
    },
    end_drown(ctx, t) {
      sky(ctx, ["#0c1418", "#1a2830", "#2a3840"]);
      sea(ctx, 70, "#061820", "#0e3040", t, true);
      ctx.fillStyle = "rgba(14,40,52,0.55)";
      ctx.beginPath();
      ctx.moveTo(0, 118);
      ctx.quadraticCurveTo(80, 70, 160, 120);
      ctx.quadraticCurveTo(250, 168, 400, 96);
      ctx.lineTo(400, 250);
      ctx.lineTo(0, 250);
      ctx.fill();
      ctx.save();
      ctx.translate(168, 156);
      ctx.rotate(-0.45);
      ctx.fillStyle = "#6b4428";
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.quadraticCurveTo(50, 40, 110, 16);
      ctx.lineTo(98, 8);
      ctx.lineTo(12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
      ctx.restore();
      person(ctx, 214, 188, 0.95, { cloak: "#7c2432", helm: false });
      rain(ctx, t);
    },
    end_shieldwall(ctx, t) {
      sky(ctx, ["#4a4038", "#6a5848", "#8a7058"]);
      ctx.fillStyle = "#6a5a48";
      ctx.fillRect(0, 170, 400, 80);
      person(ctx, 200, 176, 1.25, { cloak: "#7c2432" });
      ctx.fillStyle = "#8d2d32";
      ctx.beginPath();
      ctx.arc(158, 202, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f3e6cf";
      ctx.lineWidth = 2;
      ctx.stroke();
      person(ctx, 78, 158, 1, { cloak: "#3a3028", spear: true });
      person(ctx, 324, 156, 1, { cloak: "#1d4e72", spear: true, flip: true });
    },
    end_freeze(ctx, t) {
      sky(ctx, ["#8aa0b0", "#c5d0d4", "#eef2f4"]);
      mountains(ctx, 60, "#7a8890", "#ffffff");
      ctx.fillStyle = "#eef2f4";
      ctx.fillRect(0, 150, 400, 100);
      person(ctx, 200, 176, 1.15, { cloak: "#7c2432" });
      snow(ctx, t, 44);
    },
    end_betray(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 210, t);
      person(ctx, 200, 168, 1.2, { cloak: "#7c2432" });
      ctx.strokeStyle = "#c9a24a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(214, 176);
      ctx.quadraticCurveTo(232, 158, 250, 176);
      ctx.stroke();
      person(ctx, 88, 158, 1.05, { cloak: "#3a3028", axe: true });
      person(ctx, 314, 156, 1.05, { cloak: "#6d4a28", axe: true, flip: true });
    },
    end_draugr(ctx, t) {
      ctx.fillStyle = "#0c100c";
      ctx.fillRect(0, 0, 400, 250);
      draugr(ctx, 226, 86);
      person(ctx, 148, 168, 1.1, { cloak: "#7c2432" });
      runes(ctx, 48, 38, t);
      ctx.strokeStyle = "rgba(125,255,200,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(180, 202);
      ctx.quadraticCurveTo(220, 180, 264, 206);
      ctx.stroke();
    },
    end_wolf(ctx, t) {
      sky(ctx, ["#101820", "#1a2430", "#2a3438"]);
      moon(ctx, 58, 38);
      stars(ctx, t);
      ctx.fillStyle = "#dfe6ea";
      ctx.fillRect(0, 180, 400, 70);
      birch(ctx, 46, 208, 134);
      birch(ctx, 342, 204, 128);
      wolf(ctx, 178, 188, 1.25);
      wolf(ctx, 244, 196, 1.15, true);
      ctx.fillStyle = "rgba(141,45,50,0.55)";
      ctx.beginPath();
      ctx.ellipse(212, 216, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    end_valhalla(ctx, t) {
      sky(ctx, ["#1a1428", "#3a2848", "#c4784a"]);
      aurora(ctx, t);
      ctx.fillStyle = "#3a3028";
      ctx.fillRect(0, 180, 400, 70);
      person(ctx, 200, 178, 1.35, { cloak: "#7c2432", axe: true });
      valkyrie(ctx, 200, 58, t);
      raven(ctx, 70, 52, 1.2, t);
      raven(ctx, 330, 62, 1.2, t);
    },
    end_survive(ctx, t) {
      sky(ctx, ["#c4784a", "#e0b070", "#f0d7a4"]);
      sun(ctx, 322, 46, 15, "#f0c070");
      mountains(ctx, 90, "#2a3c44", "#e8eef0");
      sea(ctx, 150, "#1e4454", "#2f6470", t, false);
      hallExt(ctx, 52, 112, 0.9, "#e2a14a");
      person(ctx, 222, 176, 1.2, { cloak: "#7c2432" });
      ship(ctx, 248, 166, 0.85, "#1f5278", false, t);
    },
    end_jarl(ctx, t) {
      hallInt(ctx);
      fire(ctx, 200, 210, t);
      highSeat(ctx, 200, 104);
      person(ctx, 200, 138, 1.35, { cloak: "#7c2432", axe: true });
      ctx.strokeStyle = "#e2b15a";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(216, 158, 8, 0, Math.PI * 2);
      ctx.stroke();
      person(ctx, 68, 176, 1, { cloak: "#2c5b46", spear: true });
      person(ctx, 108, 180, 1, { cloak: "#1d4e72", shield: "#c9a24a" });
      person(ctx, 302, 178, 1, { cloak: "#6d4a28", spear: true, flip: true });
      person(ctx, 342, 174, 1, { cloak: "#3c3564", shield: "#8d2d32", flip: true });
    },
    end_legend(ctx, t) {
      sky(ctx, ["#1c3044", "#3a5870", "#e0b070"]);
      aurora(ctx, t);
      mountains(ctx, 88, "#24343c", "#dfe8ea");
      sea(ctx, 150, "#1a3a4a", "#2a5a68", t, false);
      ship(ctx, 124, 162, 1.35, "#a33b32", false, t);
      person(ctx, 86, 180, 1.2, { cloak: "#7c2432", axe: true });
      raven(ctx, 304, 66, 1.25, t);
      raven(ctx, 344, 84, 1.05, t);
    },
    end_peace(ctx, t) {
      sky(ctx, ["#3a5870", "#7aa0b0", "#d7c4a4"]);
      sea(ctx, 150, "#1e4a5c", "#2f6a78", t, false);
      hallExt(ctx, 24, 108, 0.72, "#e2a14a");
      hallExt(ctx, 286, 108, 0.72, "#c9843a");
      person(ctx, 158, 176, 1.05, { cloak: "#7c2432" });
      person(ctx, 234, 176, 1.05, { cloak: "#3a3028", flip: true });
      ctx.fillStyle = "#f4f0e6";
      ctx.beginPath();
      ctx.arc(200, 148, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1a100c";
      ctx.stroke();
    },
    end_seaking(ctx, t) {
      sky(ctx, ["#1c3044", "#4a6880", "#e0b070"]);
      sun(ctx, 48, 44, 13, "#f0c070");
      sea(ctx, 140, "#1e4a5c", "#2f6a78", t, false);
      ctx.fillStyle = "#2a3338";
      ctx.beginPath();
      ctx.ellipse(78, 178, 54, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(324, 186, 58, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ship(ctx, 132, 156, 1.2, "#a33b32", false, t);
      person(ctx, 204, 176, 1.1, { cloak: "#7c2432" });
    },
  };

  function draw(canvas, sceneId, t) {
    const ctx = fit(canvas);
    ctx.clearRect(0, 0, 400, 250);
    const painter = painters[sceneId] || painters.title;
    painter(ctx, t || 0);
    woodcutFrame(ctx);
  }

  function paint(container, sceneId) {
    if (raf) cancelAnimationFrame(raf);
    container.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.className = "scene-canvas";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Illustration of this moment in the saga");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);
    container.setAttribute("data-scene", sceneId);
    current = { canvas, sceneId };
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now) => {
      if (!current || current.canvas !== canvas) return;
      draw(canvas, sceneId, reduce ? 0 : now);
      if (!reduce) raf = requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  root.SagaArt = { paint, scenes: Object.keys(painters) };
})(window);
