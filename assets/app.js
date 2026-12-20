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

const markBox = document.querySelector("[data-card]");
if (markBox) {
  const id = markBox.dataset.card;
  const buttons = [...markBox.querySelectorAll("button")];
  const show = () => buttons.forEach((b) => b.setAttribute("aria-pressed", String(marks[id] === b.value)));
  buttons.forEach((b) => b.addEventListener("click", () => {
    if (marks[id] === b.value) delete marks[id]; else marks[id] = b.value;
    try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* التخزين مسكر بالمتصفح */ }
    show();
  }));
  show();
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
  filter.hidden = false;
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    items.forEach((li) => { li.hidden = Boolean(b.value) && li.dataset.level !== b.value; });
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
