(function (root) {
  "use strict";

  var ctx = null;
  var muted = false;

  function ac() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slide) {
    if (muted) return;
    var c = ac();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.05, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }

  function noise(dur, gain, hp) {
    if (muted) return;
    var c = ac();
    if (!c) return;
    var n = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    var d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource();
    src.buffer = n;
    var f = c.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp || 400;
    var g = c.createGain();
    g.gain.setValueAtTime(gain || 0.04, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start();
  }

  var Sfx = {
    setMuted: function (v) { muted = !!v; },
    isMuted: function () { return muted; },
    unlock: function () { ac(); },
    step: function () { noise(0.07, 0.03, 700); tone(90, 0.06, "triangle", 0.02); },
    alert: function () { tone(520, 0.12, "square", 0.04, 180); tone(180, 0.22, "sawtooth", 0.03); },
    suspicious: function () { tone(340, 0.1, "triangle", 0.035, 260); },
    takedown: function () { noise(0.12, 0.05, 200); tone(70, 0.16, "sine", 0.05, 40); },
    shadow: function () { tone(420, 0.18, "sine", 0.04, 90); noise(0.16, 0.03, 900); },
    dart: function () { tone(880, 0.08, "triangle", 0.03, 420); },
    shot: function () { noise(0.1, 0.07, 300); tone(140, 0.12, "square", 0.04, 60); },
    bottle: function () { tone(620, 0.09, "sine", 0.04, 240); noise(0.08, 0.03, 1200); },
    ui: function () { tone(240, 0.05, "triangle", 0.025); },
    win: function () { tone(330, 0.16, "sine", 0.04); tone(494, 0.22, "sine", 0.035); },
    fail: function () { tone(160, 0.28, "sawtooth", 0.04, 70); }
  };

  root.AshmarkAudio = Sfx;
  if (typeof module !== "undefined" && module.exports) module.exports = Sfx;
})(typeof window !== "undefined" ? window : globalThis);
