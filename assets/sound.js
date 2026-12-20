// ===== المؤثرات الصوتية =====
// المتصفح بيعمل الأصوات بنفسه وقت اللزوم، فما في ولا ملف صوت بالموقع.
// المتصفحات ما بتسمح بالصوت إلا بعد أول كبسة من الطالب.
const sound = (() => {
  const KEY = "cards-sound-off";
  let off = false;
  try { off = localStorage.getItem(KEY) === "1"; } catch { /* التخزين مسكر */ }
  let ctx = null;
  let out = null;
  let hiss = null;
  const voices = new Map();

  const wake = () => {
    if (off) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      out = ctx.createDynamicsCompressor(); // حتى ما يعلى الصوت كتير إذا اجتمعوا كم صوت
      out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  };
  const ready = () => ctx && !off;

  const place = (node, pan) => {
    if (!pan || !ctx.createStereoPanner) return node.connect(out);
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    return node.connect(side).connect(out);
  };
  // شكل الصوت: بيطلع بسرعة وبيخف لحاله
  const shape = (source, { at = 0, length = 0.15, volume = 0.2, pan = 0 }) => {
    const start = ctx.currentTime + at;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain);
    place(gain, pan);
    return start;
  };
  const note = (from, options = {}) => {
    if (!ready()) return;
    const { to = from, length = 0.15, type = "sine" } = options;
    const osc = ctx.createOscillator();
    osc.type = type;
    const start = shape(osc, options);
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    osc.start(start);
    osc.stop(start + length + 0.02);
  };
  const noise = (from, options = {}) => {
    if (!ready()) return;
    const { to = from, length = 0.15 } = options;
    const source = ctx.createBufferSource();
    source.buffer = hiss;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    source.connect(filter);
    const start = shape(filter, options);
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    source.start(start, Math.random() * 0.5);
    source.stop(start + length + 0.02);
  };

  // صوت مستمر بيمشي مع الحركة. إذا وقفت الحركة وما حدا ناداه، بيسكت لحاله.
  const move = (key, frequency, volume, pan = 0) => {
    if (!ready()) return;
    let v = voices.get(key);
    if (!v) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = frequency;
      gain.gain.value = 0;
      osc.connect(gain);
      place(gain, pan);
      osc.start();
      v = { osc, gain };
      voices.set(key, v);
    }
    const now = ctx.currentTime;
    v.osc.frequency.setTargetAtTime(frequency, now, 0.02);
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(volume, now, 0.03);
    v.gain.gain.setTargetAtTime(0, now + 0.15, 0.04);
  };

  const effects = {
    click: () => note(640, { to: 420, length: 0.07, volume: 0.16, type: "triangle" }),
    // الميكانيك: مسننات بتلف. الكهرباء: شرارة. الأمواج: موجة بتطلع وبتنزل
    M: () => {
      [0, 0.05, 0.1].forEach((at) => note(1300, { to: 700, at, length: 0.035, volume: 0.12, type: "square" }));
      note(240, { to: 150, at: 0.14, length: 0.16, volume: 0.35, type: "triangle" });
    },
    E: () => {
      noise(5200, { to: 1800, length: 0.12, volume: 0.35 });
      note(1500, { to: 260, length: 0.13, volume: 0.11, type: "sawtooth" });
      note(1760, { at: 0.1, length: 0.2, volume: 0.16 });
    },
    W: () => {
      note(380, { to: 920, length: 0.14, volume: 0.24 });
      note(920, { to: 480, at: 0.11, length: 0.2, volume: 0.22 });
    },
    // كل ما كان الكرت أصعب، الصوت أعمق
    card: (level) => {
      noise(1600, { to: 4200, length: 0.09, volume: 0.3 });
      note([880, 660, 440][level - 1] || 660, { at: 0.06, length: 0.18, volume: 0.2, type: "triangle" });
    },
    soon: () => note(210, { to: 140, length: 0.16, volume: 0.3, type: "triangle" }),
    open: () => note(380, { to: 900, length: 0.16, volume: 0.2 }),
    shut: () => note(700, { to: 320, length: 0.13, volume: 0.16 }),
    scene: () => noise(500, { to: 2600, length: 0.28, volume: 0.28 }),
    law: () => [1047, 1568].forEach((f, i) => note(f, { at: 0.2 + i * 0.1, length: 0.45, volume: 0.13 })),
    arrive: () => note(740, { length: 0.25, volume: 0.16 }),
    ask: () => [523, 784].forEach((f, i) => note(f, { at: i * 0.15, length: 0.3, volume: 0.2, type: "triangle" })),
    later: () => [440, 349].forEach((f, i) => note(f, { at: i * 0.16, length: 0.3, volume: 0.18, type: "triangle" })),
    cheer: () => {
      [523, 659, 784].forEach((f, i) => note(f, { at: 0.08 + i * 0.12, length: 0.22, volume: 0.24, type: "triangle" }));
      [523, 784, 1047, 1319].forEach((f) => note(f, { at: 0.46, length: 0.95, volume: 0.15, type: "triangle" }));
      for (let i = 0; i < 12; i++) { // فرقعة القصاصات
        noise(1500 + Math.random() * 3000, { at: 0.5 + Math.random() * 1.3, length: 0.05, volume: 0.2, pan: Math.random() * 1.6 - 0.8 });
      }
    },
  };

  const buttons = [...document.querySelectorAll(".sound")];
  const label = () => buttons.forEach((b) => b.setAttribute("aria-pressed", String(!off)));
  buttons.forEach((b) => {
    b.hidden = false;
    b.addEventListener("click", () => {
      off = !off;
      try { localStorage.setItem(KEY, off ? "1" : "0"); } catch { /* التخزين مسكر */ }
      if (off) ctx?.suspend(); else { wake(); effects.open(); }
      label();
    });
  });
  label();

  document.addEventListener("visibilitychange", () => {
    if (!ctx || off) return;
    if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {});
  });

  // الصوت بده لحظة ليطلع، فمنستنى شوي قبل ما نروح للصفحة الجديدة
  const leave = (url) => {
    if (ready()) setTimeout(() => { location.href = url; }, 230); else location.href = url;
  };

  // صوت لكل كبسة بالموقع
  document.addEventListener("pointerdown", wake, true);
  document.addEventListener("click", (event) => {
    wake();
    const el = event.target.closest("a[href], button, summary, .tile");
    if (!el || el.matches(".sound")) return;
    const section = (el.closest('[class*="sec-"]')?.className.match(/sec-([MEW])/) || [])[1];
    if (el.matches(".row")) effects.card(Number(el.closest("[data-level]").dataset.level));
    else if (el.matches("a.tile")) effects[section || "click"]();
    else if (el.matches(".tile")) effects.soon();
    else if (el.matches("summary")) effects[el.parentElement.open ? "shut" : "open"]();
    else effects.click();
    const plain = event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
    if (el.matches("a") && plain && el.origin === location.origin) {
      event.preventDefault();
      leave(el.href);
    }
  });

  return { play: (name) => effects[name](), note, move, leave };
})();
