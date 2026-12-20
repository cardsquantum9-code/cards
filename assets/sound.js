// ===== المؤثرات الصوتية =====
// تسجيلات حقيقية قصيرة من مجلد sfx، ومصادرها بملف "مصادر الأصوات.txt".
// المتصفحات ما بتسمح بالصوت إلا بعد أول كبسة من الطالب.
const sound = (() => {
  const KEY = "cards-sound-off";
  let off = false;
  try { off = localStorage.getItem(KEY) === "1"; } catch { /* التخزين مسكر */ }
  let ctx = null;
  let out = null;
  const voices = new Map();

  const wake = () => {
    if (off) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      out = ctx.createDynamicsCompressor(); // حتى ما يعلى الصوت كتير إذا اجتمعوا كم صوت
      out.connect(ctx.destination);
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
  // بنجهز التسجيلات أول ما تفتح الصفحة، حتى يطلع الصوت فوراً مع الكبسة
  const [folder, version] = document.currentScript.src.split("sound.js");
  const samples = {};
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (Offline) {
    const decoder = new Offline(1, 1, 44100);
    ["spring", "rub", "tock", "gears", "spark", "water", "card", "fan", "place", "shove", "knock", "chip", "stop", "click", "applause"]
      .forEach(async (name) => {
        try {
          const data = await (await fetch(`${folder}sfx/${name}.m4a${version}`)).arrayBuffer();
          decoder.decodeAudioData(data, (buffer) => { samples[name] = buffer; }, () => {});
        } catch { /* بدون نت، وما انحفظ قبل */ }
      });
  }
  const hit = (name, { at = 0, volume = 1, rate = 1, pan = 0 } = {}) => {
    if (!ready() || !samples[name]) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = samples[name];
    source.playbackRate.value = rate;
    gain.gain.value = volume * 0.55; // حتى ما تغطي الكبسات على صوت الحركة
    source.connect(gain);
    place(gain, pan);
    source.start(ctx.currentTime + at);
    return gain;
  };

  // صوت مستمر بيمشي مع الحركة. إذا وقفت الحركة وما حدا ناداه، بيسكت لحاله.
  const move = (key, name, rate, volume, pan = 0) => {
    if (!ready() || !samples[name]) return;
    let v = voices.get(key);
    if (!v) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = samples[name];
      source.loop = true; // أول التسجيل وآخره نفس الشي، فما بيبين مكان الإعادة
      source.loopStart = 0.1;
      source.loopEnd = 0.1 + (name === "spring" ? 4 : 3);
      source.playbackRate.value = rate;
      gain.gain.value = 0;
      source.connect(gain);
      place(gain, pan);
      source.start(0, Math.random() * 2);
      v = { source, gain };
      voices.set(key, v);
    }
    const now = ctx.currentTime;
    v.source.playbackRate.setTargetAtTime(rate, now, 0.02);
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(volume, now, 0.03);
    v.gain.gain.setTargetAtTime(0, now + 0.15, 0.04);
  };

  let clapping;
  const effects = {
    click: () => hit("click", { volume: 0.7 }),
    // الميكانيك: تعبئة ساعة. الكهرباء: مفتاح وشرارة. الأمواج: رشة مي
    M: () => hit("gears"),
    E: () => hit("spark"),
    W: () => hit("water"),
    // سحبة كرت، وكل ما كان أصعب صوته أعمق
    card: (level) => hit("card", { rate: [1.15, 1, 0.82][level - 1] || 1 }),
    soon: () => hit("knock"),
    open: () => hit("fan"),
    shut: () => hit("place"),
    scene: () => hit("shove", { volume: 0.7 }),
    law: () => { hit("chip", { at: 0.3 }); hit("chip", { at: 0.42, rate: 1.12 }); },
    arrive: () => hit("stop", { volume: 0.8 }),
    ask: () => hit("fan", { volume: 0.8 }),
    later: () => hit("place"),
    cheer: () => { clapping = hit("applause"); },
    // إذا سكر التهنئة، التصفيق بيخف وبيوقف
    hush: () => { if (clapping) clapping.gain.setTargetAtTime(0, ctx.currentTime, 0.12); clapping = null; },
  };
  // دقة خشب مع كل دور: الجسم التقيل دقته أعمق
  const tock = (size, pan) => hit("tock", { rate: Math.sqrt(36 / size), volume: 0.8, pan });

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
  const leave = (url, wait = 160) => {
    if (ready()) setTimeout(() => { location.href = url; }, wait); else location.href = url;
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
      leave(el.href, el.matches("a.tile") ? 420 : el.matches(".row") ? 260 : 120);
    }
  });

  return { play: (name) => effects[name](), move, tock, leave };
})();
