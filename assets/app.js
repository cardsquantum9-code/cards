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

// النابض بيتحرك وبيطلع صوته معه: بيطلع الجسم بيعلى الصوت، وبينزل بيوطى.
// وكل ما كان أسرع صوته أوضح، وعند الطرف بيسكت لأن السرعة صفر.
function moveSpring(svg, time, loud) {
  const { amplitude, period, size } = svg.dataset;
  const angle = (2 * Math.PI * time) / period;
  const x = amplitude * Math.cos(angle);
  drawSpring(svg, x);
  const cycle = Math.floor(time / period);
  if (loud) {
    const all = [...svg.closest(".springs").querySelectorAll("svg")];
    const order = all.indexOf(svg);
    const pan = all.length > 1 ? 0.6 - 1.2 * order : 0; // الأول عاليمين والتاني عالشمال
    const speed = Math.abs((amplitude * 2 * Math.PI * Math.sin(angle)) / period);
    const base = Math.sqrt(36 / size); // الجسم التقيل صوته أعمق
    sound.move(`spring${order}`, "spring", base * 2 ** (-x / 160), 0.45 * Math.min(1, speed / 110), pan);
    // دقة مع كل دور كامل، فالطالب بيقدر يعد
    if (cycle > (svg.cycle ?? 0)) sound.tock(size, pan);
  }
  svg.cycle = cycle;
}

document.querySelectorAll("[data-springs]").forEach((figure) => {
  const svgs = [...figure.querySelectorAll("svg")];
  const button = figure.querySelector(".pause");
  // اللي مخفف الحركة بجهازه، بتبلش الرسمة عنده واقفة
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let time = 0;
  let last = null;

  // الرسمة بتضل تتحرك، بس صوتها بيطلع 8 ثواني حتى ما يزعج
  let loudUntil = 0;
  const reveal = figure.closest("details");
  reveal?.addEventListener("toggle", () => { loudUntil = reveal.open ? time + 8 : 0; });
  const draw = () => {
    const loud = playing && time < loudUntil && !document.querySelector("dialog[open]");
    svgs.forEach((svg) => moveSpring(svg, time, loud));
  };
  const frame = (now) => {
    if (!playing) return;
    if (last !== null) time += Math.min(now - last, 100) / 1000;
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  const label = () => { button.textContent = playing ? "إيقاف الحركة" : "تشغيل الحركة"; };

  button.hidden = false;
  button.addEventListener("click", () => {
    playing = !playing;
    last = null;
    loudUntil = time + 8;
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

// ===== اختيار الإجابة =====
const quiz = document.querySelector(".quiz");
if (quiz) {
  const options = [...quiz.querySelectorAll("button")];
  const note = quiz.querySelector("p");
  options.forEach((b, i) => b.addEventListener("click", () => {
    const right = i === Number(quiz.dataset.correct);
    b.classList.add(right ? "right" : "wrong");
    if (right) options.forEach((x) => { x.disabled = true; }); else b.disabled = true;
    note.textContent = right
      ? "إجابة صحيحة! اقرأ خطوات الحل لتتأكد من طريقتك."
      : "ليست هذه الإجابة الصحيحة. اقرأ فكرة الحل، ثم حاول مرة أخرى.";
    note.className = right ? "good" : "bad";
    sound.play(right ? "arrive" : "later");
  }));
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
    const words = ["أحسنت!", "تهانينا!", "رائع!", "ممتاز!"];
    cheer.querySelector("h2").textContent = words[Math.floor(Math.random() * words.length)];
    cheer.querySelector("p").textContent = done === group.length
      ? `أتممتَ جميع البطاقات الجاهزة من بحث ${markBox.dataset.topic}!`
      : `فهمتَ ${done} من ${group.length} من بطاقات ${markBox.dataset.topic}.`;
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
    sound.play("cheer");
    const link = cheer.querySelector(".go");
    link.focus();
    leaving = setTimeout(() => { location.href = link.href; }, 4500);
  };
  // إذا سكر التهنئة، بيضل بالصفحة وما منرجعه غصب عنه
  cheer.addEventListener("close", () => { clearTimeout(leaving); sound.play("hush"); });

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

  let energyX = 0;
  const drawScene = (step = 0) => {
    const scene = scenes[index];
    scene.querySelectorAll("svg[data-period]").forEach((svg) => moveSpring(svg, time, playing));
    const energy = scene.querySelector(".energy");
    if (energy) {
      // x من 0 (المركز) لـ 1 (الطرف)، والكامنة هي مربعها
      const goal = Number(energy.dataset.x);
      const x = Number.isNaN(goal) ? Math.cos(time * 1.3) : goal + (1 - goal) * Math.max(0, 1 - time / 1.2) ** 3;
      // صوت الجسم وهو عم يتزحلق: بيعلى كل ما بعد عن المركز
      if (playing && step) sound.move("energy", "rub", 0.9 + 0.25 * Math.abs(x), 0.45 * Math.min(1, Math.abs(x - energyX) / step / 1.3));
      if (playing && step && time >= 1.2 && time - step < 1.2 && !Number.isNaN(goal)) sound.play("arrive");
      energyX = x;
      const ep = Math.round(x * x * 100);
      energy.querySelector(".mass").setAttribute("x", 160 + 130 * x - 17);
      energy.querySelector("i.ep").style.width = `${ep}%`;
      energy.querySelector("span.ep b").textContent = `${ep}%`;
      energy.querySelector("span.ek b").textContent = `${100 - ep}%`;
    }
    [...dots.children].forEach((d, i) => {
      d.style.setProperty("--full", i < index ? 1 : i > index ? 0 : Math.min(1, time / lengths[index]));
    });
  };
  const label = () => { part('[data-do="play"]').textContent = playing ? "إيقاف" : "تشغيل"; };
  const tick = (now) => {
    if (!playing || !review.open) return;
    const step = last === null ? 0 : Math.min(now - last, 100) / 1000;
    last = now;
    time += step;
    if (time >= lengths[index]) { go(index + 1); if (!playing) return; }
    drawScene(step);
    requestAnimationFrame(tick);
  };
  const play = (on) => {
    const start = on && !playing;
    playing = on;
    last = null;
    label();
    if (start) requestAnimationFrame(tick);
  };
  const go = (n) => {
    if (n >= scenes.length) { play(false); only(".ask"); sound.play("ask"); part(".yes").focus(); return; }
    index = Math.max(0, n);
    time = 0;
    scenes.forEach((s, i) => { s.hidden = i !== index; });
    sound.play("scene");
    if (scenes[index].querySelector(".law")) sound.play("law");
    drawScene();
  };
  const actions = {
    back: () => go(index - 1),
    next: () => go(index + 1),
    play: () => play(!playing),
    again: () => { only(".watch"); go(0); play(true); },
    got: () => { review.close(); congratulate(); },
    later: () => { only(".kept"); sound.play("later"); part(".kept .go").focus(); },
    close: () => review.close(),
  };
  review.addEventListener("click", (event) => {
    const button = event.target.closest("[data-do]");
    if (button) actions[button.dataset.do]();
  });
  review.addEventListener("close", () => { playing = false; });

  buttons.forEach((b) => b.addEventListener("click", () => {
    if (b.value === "ok") { congratulate(); return; }
    saveMark(id, "again");
    show();
    review.showModal();
    if (scenes.length) actions.again(); else actions.later();
  }));
}

// الرجوع بزر المتصفح بيعرض نسخة قديمة من العلامات، فمنحدثها
addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); });

const waiting = Object.keys(marks).filter((id) => marks[id] === "again");
const toReview = document.querySelector(".to-review");
if (toReview && waiting.length) {
  toReview.textContent = `بطاقات للمراجعة: ${waiting.length}`;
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
  if (!count) document.querySelector("#review-note").textContent = "لا توجد بطاقات للمراجعة الآن. تظهر هنا كل بطاقة تختار لها «أريد مراجعتها».";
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
  progress.querySelector("p").textContent = `البطاقات التي فهمتها: ${done} من ${ids.length}`;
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
    if (ready.includes(id)) { sound.play("open"); sound.leave(`c/${id}/index.html`); return; }
    document.querySelector("#find-error").textContent = m
      ? `شرح البطاقة ${id} غير متوفر بعد.`
      : "اكتب الرقم كما هو على البطاقة، مثل M1-19.";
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
    text.textContent = "أضف الموقع إلى شاشة هاتفك ليعمل كالتطبيق";
    button.hidden = install.hidden = false;
    button.onclick = async () => { await event.prompt(); install.hidden = true; };
  });
  // آيفون: ما في نافذة جاهزة، فمنشرح الطريقة
  if (/iPhone|iPad/.test(navigator.userAgent)) {
    text.textContent = "لإضافة الموقع إلى شاشتك: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»";
    install.hidden = false;
  }
}
