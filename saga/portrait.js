/* Live dark-Norse portrait for the character creator and gear sheet. */
(function (root) {
  const HAIR = {
    black: "#1a1412",
    copper: "#8a3a22",
    blonde: "#c8b48a",
    grey: "#8a8680",
    chestnut: "#5a3420",
  };

  function draw(canvas, look) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 280;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const L = look || {};
    const maiden = L.build === "maiden";
    const hair = HAIR[L.hairColor] || HAIR.black;

    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#2a2118");
    bg.addColorStop(1, "#0e0b09");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // cloak / mantle
    ctx.fillStyle = L.cloak === "bear" ? "#4a3424" : L.cloak === "wool" ? "#2c3340" : L.cloak === "iron" ? "#4a5058" : "#3a322c";
    ctx.beginPath();
    ctx.moveTo(40, 250);
    ctx.quadraticCurveTo(140, 150, 240, 250);
    ctx.lineTo(260, 280);
    ctx.lineTo(20, 280);
    ctx.fill();
    if (L.cloak === "wolf") {
      ctx.fillStyle = "#6a6258";
      ctx.beginPath();
      ctx.ellipse(78, 188, 28, 16, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (L.cloak === "iron") {
      ctx.fillStyle = "#8d97a1";
      ctx.beginPath();
      ctx.ellipse(86, 176, 22, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(194, 176, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // neck and face
    const skin = maiden ? "#c99578" : "#b88462";
    ctx.fillStyle = skin;
    ctx.fillRect(124, 148, 32, 28);
    const face = ctx.createRadialGradient(128, 104, 8, 140, 120, 58);
    face.addColorStop(0, maiden ? "#e0b394" : "#d0a07e");
    face.addColorStop(1, skin);
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.ellipse(140, 118, maiden ? 42 : 46, maiden ? 52 : 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(90,50,36,0.28)";
    ctx.beginPath();
    ctx.ellipse(140, 132, 16, 10, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(70,40,30,0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(140, 118);
    ctx.lineTo(136, 132);
    ctx.lineTo(144, 132);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(128, 142);
    ctx.quadraticCurveTo(140, 148, 152, 142);
    ctx.stroke();

    // hair back
    ctx.fillStyle = hair;
    if (L.hairStyle === "wild") {
      ctx.beginPath();
      ctx.ellipse(140, 108, 58, 62, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(86, 108, 18, 70);
      ctx.fillRect(176, 108, 18, 78);
    } else if (L.hairStyle === "shaved") {
      ctx.beginPath();
      ctx.ellipse(140, 92, 40, 28, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(132, 70, 16, 36);
    } else if (L.hairStyle === "knot") {
      ctx.beginPath();
      ctx.ellipse(140, 100, 48, 40, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(140, 62, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(140, 104, 52, 50, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(92, 110, 14, 64);
      ctx.fillRect(174, 110, 14, 64);
      ctx.strokeStyle = hair;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(100, 150);
      ctx.lineTo(96, 188);
      ctx.moveTo(180, 150);
      ctx.lineTo(184, 188);
      ctx.stroke();
    }

    // eyes
    ctx.fillStyle = "#1a120e";
    ctx.beginPath();
    ctx.ellipse(124, 116, 4, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(156, 116, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // beard
    if (!maiden && L.beard && L.beard !== "clean") {
      ctx.fillStyle = hair;
      if (L.beard === "trim") {
        ctx.beginPath();
        ctx.ellipse(140, 150, 22, 14, 0, 0, Math.PI);
        ctx.fill();
      } else if (L.beard === "forked") {
        ctx.beginPath();
        ctx.moveTo(118, 142);
        ctx.lineTo(128, 188);
        ctx.lineTo(140, 156);
        ctx.lineTo(152, 188);
        ctx.lineTo(162, 142);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(112, 138);
        ctx.quadraticCurveTo(140, 198, 168, 138);
        ctx.fill();
        ctx.strokeStyle = "#2a2118";
        ctx.beginPath();
        ctx.moveTo(140, 150);
        ctx.lineTo(140, 186);
        ctx.stroke();
      }
    }

    // scars and paint
    ctx.strokeStyle = "#f0d2c4";
    ctx.lineWidth = 2;
    if (L.scar === "eye") {
      ctx.beginPath();
      ctx.moveTo(150, 100);
      ctx.lineTo(164, 128);
      ctx.stroke();
    } else if (L.scar === "cheek") {
      ctx.beginPath();
      ctx.moveTo(112, 124);
      ctx.lineTo(128, 146);
      ctx.stroke();
    }
    if (L.scar === "charcoal") {
      ctx.fillStyle = "rgba(20,16,14,0.55)";
      ctx.fillRect(112, 108, 18, 8);
      ctx.fillRect(150, 108, 18, 8);
    } else if (L.scar === "blood") {
      ctx.strokeStyle = "#8d2d32";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(118, 96);
      ctx.lineTo(112, 150);
      ctx.moveTo(162, 96);
      ctx.lineTo(168, 150);
      ctx.stroke();
    } else if (L.scar === "runes") {
      ctx.strokeStyle = "#c9a24a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(132, 92);
      ctx.lineTo(132, 104);
      ctx.moveTo(132, 96);
      ctx.lineTo(140, 92);
      ctx.moveTo(148, 92);
      ctx.lineTo(148, 104);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(226,177,90,0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, size - 12, size - 12);
  }

  root.SagaPortrait = { draw: draw };
})(window);
