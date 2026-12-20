// ===== 1) النوابض المتحركة =====
// كل نابض إله سعة (amplitude) ودور بالثواني (period) وحجم كتلة (size).
// الموضع بكل لحظة هو نفس قانون الفيزيا: x = Xmax · cos(2πt / T)
const REST = 110; // مكان مركز الاهتزاز بالرسمة

function drawSpring(svg, x) {
  const size = Number(svg.dataset.size);
  const bottom = REST + x;
  const coils = 9;
  const step = (bottom - 24) / coils;
  let path = "M80 8V16";
  for (let i = 0; i < coils; i++) {
    path += `L${i % 2 ? 66 : 94} ${16 + step * (i + 0.5)}`;
  }
  path += `L80 ${bottom - 8}V${bottom}`;
  svg.querySelector(".coil").setAttribute("d", path);
  const box = svg.querySelector(".mass");
  box.setAttribute("x", 80 - size / 2);
  box.setAttribute("y", bottom);
}

document.querySelectorAll("[data-springs]").forEach((figure) => {
  const svgs = [...figure.querySelectorAll("svg")];
  const button = figure.querySelector(".pause");
  // اللي مخفف الحركة بجهازه، بتبلش الرسمة عنده واقفة
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let time = 0;
  let last = null;

  const draw = () => svgs.forEach((svg) => {
    const { amplitude, period } = svg.dataset;
    drawSpring(svg, amplitude * Math.cos((2 * Math.PI * time) / period));
  });
  const frame = (now) => {
    if (!playing) return;
    if (last !== null) time += Math.min(now - last, 100) / 1000;
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  const label = () => { button.textContent = playing ? "وقّف الحركة" : "شغّل الحركة"; };

  button.hidden = false;
  button.addEventListener("click", () => {
    playing = !playing;
    last = null;
    label();
    if (playing) requestAnimationFrame(frame);
  });
  label();
  draw();
  if (playing) requestAnimationFrame(frame);
});

// الموجة بالصفحة الرئيسية
const sine = document.querySelector(".sine");
if (sine) {
  const drawWave = (t) => {
    let d = "";
    for (let x = 2; x <= 318; x += 4) d += `${d ? "L" : "M"}${x} ${(45 - 36 * Math.cos(x / 32 - 2 * t)).toFixed(1)}`;
    sine.setAttribute("d", d);
  };
  drawWave(0);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    requestAnimationFrame(function loop(now) { drawWave(now / 1000); requestAnimationFrame(loop); });
  }
}

// ===== 2) "فهمتها" و"بدي راجعها" =====
// بينحفظوا بجوال الطالب نفسه، وما بيوصلنا شي منهم.
const KEY = "physics-cards";
function readMarks() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
const marks = readMarks();

function saveMark(id, value) {
  marks[id] = value;
  try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* التخزين مسكر بالمتصفح */ }
}
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const markBox = document.querySelector("[data-card]");
if (markBox) {
  const id = markBox.dataset.card;
  const buttons = [...markBox.querySelectorAll("button")];
  const show = () => buttons.forEach((b) => b.setAttribute("aria-pressed", String(marks[id] === b.value)));
  const cheer = document.querySelector("#cheer");
  const review = document.querySelector("#review");
  show();

  // --- فهمتها: تهنئة، وبعدها رجعة لكروت البحث ---
  let leaving;
  const congratulate = () => {
    saveMark(id, "ok");
    show();
    const group = markBox.dataset.group.split(" ");
    const done = group.filter((x) => marks[x] === "ok").length;
    const words = ["مبروك!", "تهانينا!", "برافو عليك!", "ممتاز!"];
    cheer.querySelector("h2").textContent = words[Math.floor(Math.random() * words.length)];
    cheer.querySelector("p").textContent = done === group.length
      ? `خلصت كل الكروت الجاهزة من ${markBox.dataset.topic}!`
      : `صرت فهمان ${done} من ${group.length} من ${markBox.dataset.topic}.`;
    const confetti = cheer.querySelector(".confetti");
    confetti.replaceChildren();
    if (!calm) {
      const colors = ["#5fe3a1", "#ffd23f", "#ff8b80", "#5cb8ff", "#b79bff"];
      for (let i = 0; i < 44; i++) {
        const bit = document.createElement("i");
        bit.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 5]};--turn:${Math.random() * 900 - 450}deg;`
          + `--side:${Math.random() * 120 - 60}px;animation-delay:${Math.random() * 0.9}s;animation-duration:${2 + Math.random() * 1.4}s`;
        confetti.append(bit);
      }
    }
    cheer.showModal();
    const link = cheer.querySelector(".go");
    link.focus();
    leaving = setTimeout(() => { location.href = link.href; }, 4500);
  };
  // إذا سكر التهنئة، بيضل بالصفحة وما منرجعه غصب عنه
  cheer.addEventListener("close", () => clearTimeout(leaving));

  // --- بدي راجعها: شرح متحرك، وبعده سؤال ---
  const part = (name) => review.querySelector(name);
  const only = (name) => [".watch", ".ask", ".kept"].forEach((x) => { if (part(x)) part(x).hidden = x !== name; });
  const scenes = [...review.querySelectorAll(".scene")];
  const lengths = scenes.map((s) => Math.max(5, 2.5 + s.querySelector(".say").textContent.length * 0.065));
  const dots = part(".dots");
  scenes.forEach(() => dots.append(document.createElement("i")));
  let index = 0;
  let time = 0;
  let playing = false;
  let last = null;

  // الصوت: كل مشهد إله ملف. إذا ما في تسجيل أو ما اشتغل، المشهد بيمشي عالوقت متل العادة
  const tracks = scenes.map((s) => s.dataset.audio);
  const voice = new Audio();
  const mute = part('[data-do="mute"]');
  let speaking = false;
  let tail = 0; // سكتة صغيرة بعد كل جملة
  try { voice.muted = localStorage.getItem("cards-muted") === "1"; } catch { /* التخزين مسكر */ }
  mute.hidden = !tracks.some(Boolean);
  mute.setAttribute("aria-pressed", String(!voice.muted));
  voice.addEventListener("error", () => { speaking = false; });
  const speak = () => {
    if (speaking && !voice.ended) voice.play().catch((e) => { if (e.name !== "AbortError") speaking = false; });
  };
  const loadVoice = () => {
    voice.pause();
    tail = 0;
    speaking = Boolean(tracks[index]);
    if (speaking) voice.src = tracks[index];
    if (playing) speak();
  };

  const drawScene = () => {
    const scene = scenes[index];
    scene.querySelectorAll("svg[data-period]").forEach((svg) => {
      const { amplitude, period } = svg.dataset;
      drawSpring(svg, amplitude * Math.cos((2 * Math.PI * time) / period));
    });
    const energy = scene.querySelector(".energy");
    if (energy) {
      // x من 0 (المركز) لـ 1 (الطرف)، والكامنة هي مربعها
      const goal = Number(energy.dataset.x);
      const x = Number.isNaN(goal) ? Math.cos(time * 1.3) : goal + (1 - goal) * Math.max(0, 1 - time / 1.2) ** 3;
      const ep = Math.round(x * x * 100);
      energy.querySelector(".mass").setAttribute("x", 160 + 130 * x - 17);
      energy.querySelector("i.ep").style.width = `${ep}%`;
      energy.querySelector("span.ep b").textContent = `${ep}%`;
      energy.querySelector("span.ek b").textContent = `${100 - ep}%`;
    }
    const filled = speaking && voice.duration > 0 ? voice.currentTime / voice.duration : time / lengths[index];
    [...dots.children].forEach((d, i) => {
      d.style.setProperty("--full", i < index ? 1 : i > index ? 0 : Math.min(1, filled));
    });
  };
  const label = () => { part('[data-do="play"]').textContent = playing ? "وقّف" : "شغّل"; };
  const tick = (now) => {
    if (!playing || !review.open) return;
    const step = last === null ? 0 : Math.min(now - last, 100) / 1000;
    last = now;
    time += step;
    if (speaking && voice.ended) tail += step;
    if (speaking && !voice.currentTime && time > 6) speaking = false; // النت ما عم يجيب الصوت
    if (speaking ? tail > 0.6 : time >= lengths[index]) { go(index + 1); if (!playing) return; }
    drawScene();
    requestAnimationFrame(tick);
  };
  const play = (on) => {
    const start = on && !playing;
    playing = on;
    last = null;
    label();
    if (on) speak(); else voice.pause();
    if (start) requestAnimationFrame(tick);
  };
  const go = (n) => {
    if (n >= scenes.length) { play(false); only(".ask"); part(".yes").focus(); return; }
    index = Math.max(0, n);
    time = 0;
    scenes.forEach((s, i) => { s.hidden = i !== index; });
    loadVoice();
    drawScene();
  };
  const actions = {
    back: () => go(index - 1),
    next: () => go(index + 1),
    play: () => play(!playing),
    again: () => { only(".watch"); go(0); play(true); },
    got: () => { review.close(); congratulate(); },
    later: () => { only(".kept"); part(".kept .go").focus(); },
    close: () => review.close(),
    mute: () => {
      voice.muted = !voice.muted;
      mute.setAttribute("aria-pressed", String(!voice.muted));
      try { localStorage.setItem("cards-muted", voice.muted ? "1" : "0"); } catch { /* التخزين مسكر */ }
    },
  };
  review.addEventListener("click", (event) => {
    const button = event.target.closest("[data-do]");
    if (button) actions[button.dataset.do]();
  });
  review.addEventListener("close", () => { playing = false; voice.pause(); });

  buttons.forEach((b) => b.addEventListener("click", () => {
    if (b.value === "ok") { congratulate(); return; }
    saveMark(id, "again");
    show();
    review.showModal();
    tracks.forEach((t) => t && fetch(t).catch(() => {})); // منجهز الصوت كله من الأول
    if (scenes.length) actions.again(); else actions.later();
  }));
}

// الرجوع بزر المتصفح بيعرض نسخة قديمة من العلامات، فمنحدثها
addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); });

const waiting = Object.keys(marks).filter((id) => marks[id] === "again");
const toReview = document.querySelector(".to-review");
if (toReview && waiting.length) {
  toReview.textContent = `كروت للمراجعة: ${waiting.length}`;
  toReview.hidden = false;
}
const reviewList = document.querySelector("#review-list");
if (reviewList) {
  let count = 0;
  reviewList.querySelectorAll("li").forEach((li) => {
    li.hidden = !waiting.includes(li.querySelector("[data-mark]").dataset.mark);
    if (!li.hidden) count++;
  });
  reviewList.hidden = !count;
  if (!count) document.querySelector("#review-note").textContent = "ما عندك كروت للمراجعة هلق. الكرت اللي بتحط عليه «بدي راجعها» بيطلع هون.";
}

document.querySelectorAll("[data-mark]").forEach((el) => {
  const mark = marks[el.dataset.mark];
  if (mark) el.textContent = mark === "ok" ? "فهمتها" : "للمراجعة";
});

// ===== شريط التقدم وفرز المستويات بصفحة البحث =====
const progress = document.querySelector(".progress");
if (progress) {
  const ids = [...document.querySelectorAll("[data-mark]")].map((el) => el.dataset.mark);
  const done = ids.filter((id) => marks[id] === "ok").length;
  progress.querySelector("p").textContent = `فهمت ${done} من ${ids.length} كروت جاهزة`;
  progress.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    progress.querySelector("i").style.width = `${(100 * done) / ids.length}%`;
  }));

  const filter = document.querySelector(".filter");
  const buttons = [...filter.querySelectorAll("button")];
  const items = [...document.querySelectorAll(".list [data-level]")];
  const isWaiting = (li) => waiting.includes(li.querySelector("[data-mark]").dataset.mark);
  const mine = items.filter(isWaiting).length;
  const againButton = filter.querySelector(".again");
  againButton.textContent = `للمراجعة: ${mine}`;
  againButton.hidden = !mine;
  filter.hidden = false;
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    items.forEach((li) => {
      li.hidden = b.value === "again" ? !isWaiting(li) : Boolean(b.value) && li.dataset.level !== b.value;
    });
    document.querySelector("#none").hidden = items.some((li) => !li.hidden);
  }));
}

// ===== 3) فتح كرت برقمه، إذا الكاميرا ما قرأت الـQR =====
const form = document.querySelector("#find");
if (form) {
  const ready = JSON.parse(form.dataset.ready);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const typed = form.elements.number.value.toUpperCase()
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
    const m = typed.match(/^\s*([MEW]\d)\s*[-– ]?\s*(\d{1,2})\s*$/);
    const id = m ? `${m[1]}-${m[2].padStart(2, "0")}` : "";
    if (ready.includes(id)) { location.href = `c/${id}/index.html`; return; }
    document.querySelector("#find-error").textContent = m
      ? `شرح الكرت ${id} لسا ما نزل.`
      : "اكتب الرقم متل ما هو على الكرت، مثلاً M1-19.";
  });
}

// ===== 4) الموقع متل التطبيق: بينضاف على الشاشة وبيشتغل بدون نت =====
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register(`${document.documentElement.dataset.up}sw.js`).catch(() => {});
}
const install = document.querySelector(".install");
if (install && !matchMedia("(display-mode: standalone)").matches && !navigator.standalone) {
  const text = install.querySelector("p");
  const button = install.querySelector("button");
  // أندرويد: المتصفح بيعطينا نافذة الإضافة الجاهزة
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    text.textContent = "خلي الموقع على شاشة جوالك متل التطبيق";
    button.hidden = install.hidden = false;
    button.onclick = async () => { await event.prompt(); install.hidden = true; };
  });
  // آيفون: ما في نافذة جاهزة، فمنشرح الطريقة
  if (/iPhone|iPad/.test(navigator.userAgent)) {
    text.textContent = "لتضيف الموقع على شاشتك: اضغط زر المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية»";
    install.hidden = false;
  }
}
