/* global ART, LANG, TIME */
// The film. Everything is an animation with a start time, so any moment can be drawn exactly.
// ART (drawings), LANG and TIME (from voice.py) are put in the page by render.mjs.
const { scenes, length } = TIME;
const bn = LANG === "bn";
const pick = (en, bangla) => (bn ? bangla : en);
const num = (n) => {
  const s = Math.round(n).toLocaleString("en-IN");
  return bn ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : s;
};
const taka = (n) => "৳" + num(n);
const NAME = { rahim: pick("Rahim", "রহিম"), karim: pick("Karim", "করিম"), nusrat: pick("Nusrat", "নুসরাত") };
const face = (who) => `<div class="face">${ART[who]}</div>`;
const spring = "linear(0, 0.36 12%, 0.82 26%, 1.03 38%, 1.07 46%, 1.03 60%, 1 78%, 1)";
const smooth = "cubic-bezier(0.2, 0.8, 0.2, 1)";

const all = [];
const ticks = [];
const sfx = [];
const sound = (t, name) => sfx.push([+t.toFixed(3), name]);
const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];

/** Plays from `t` for `d` seconds. `fill` is "forwards" for anything after an entrance. */
function play(q, frames, t, d = 0.6, easing = spring, fill = "both") {
  for (const el of typeof q === "string" ? $$(q) : [q]) {
    const a = el.animate(frames, { delay: t * 1000, duration: d * 1000, easing, fill });
    a.persist();
    a.pause();
    all.push(a);
  }
}
const pop = (q, t, name = "pop") => {
  play(q, { scale: [0, 1], opacity: [0, 1] }, t);
  sound(t, name);
};
const rise = (q, t, d = 0.7) => play(q, { translate: ["0 60px", "0 0"], opacity: [0, 1] }, t, d, smooth);
const bump = (q, t) => play(q, { scale: [1, 1.18, 1] }, t, 0.5, "ease-out", "forwards");
/** A finger that comes in, presses at `t` and leaves. */
function tap(scene, x, y, t) {
  const el = document.createElement("div");
  el.className = "tap at";
  el.style.cssText = `left:${x - 30}px;top:${y - 30}px`;
  $(scene).append(el);
  const here = { opacity: 1, translate: "0 0" };
  play(
    el,
    [{ opacity: 0, translate: "90px 110px" }, { ...here, offset: 0.55 }, { ...here, offset: 0.8 }, { opacity: 0, translate: "30px 40px" }],
    t - 0.75,
    1.35,
    "ease-in-out",
  );
  play(el, { scale: [1, 0.7, 1.1] }, t, 0.3, "ease-out", "forwards");
  sound(t, "click");
}
const swap = (off, on, t) => {
  play(off, { opacity: [1, 0] }, t, 0.12, "linear");
  play(on, { opacity: [0, 1], scale: [0.6, 1] }, t, 0.4);
};
/** A spoken line. `at(0.5)` is halfway through it. */
const line = (s, n = 0) => {
  const l = scenes[s].lines[n];
  return { ...l, at: (part) => l.start + (l.end - l.start) * part };
};
const count = (q, to, t, d) =>
  ticks.push((now) => {
    const p = Math.min(1, Math.max(0, (now - t) / d));
    $(q).textContent = taka(to * (1 - (1 - p) ** 3));
  });

const doodles = `<div class="doodles" style="color:#4a2618">${ART.doodles}</div>`;
const note = (name, style) =>
  `<div class="card note" style="${style};padding:20px 28px"><div class="muted">${name}</div><div class="display" style="font-size:44px">৳ ???</div></div>`;
const mealCard = (a, name, tint, x) =>
  `<div class="card" id="c-${a}" style="left:${x}px;top:145px;width:310px;height:440px;background:${tint};text-align:center;padding-top:22px">
    <div id="a-${a}" style="width:230px;height:230px;margin:0 auto">${ART[a]}</div>
    <div class="display" style="font-size:40px;margin-top:6px">${name}</div>
    <div class="stack" style="margin-top:8px"><span class="pill on" style="background:#2c7336;color:#fff">${pick("Eating", "খাচ্ছি")}</span><span class="pill off" style="background:#6b5e53;color:#fff;opacity:0">${pick("Skipping", "খাব না")}</span></div>
  </div>`;
const calendarDay = (i) =>
  `<div style="background:${i === 16 ? "#ffd9bd" : "#fcefdd"};border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:19px;${i === 16 ? "outline:4px solid #c8410b" : ""}">${num(i + 1)}<div class="day" style="width:46px;height:46px;border-radius:13px;overflow:hidden">${ART[["rahim", "karim", "nusrat"][Math.floor(i / 2) % 3]]}</div></div>`;
const bought = (a, name, amount) =>
  `<div class="row item" style="margin-top:22px"><div style="width:62px;height:62px">${ART[a]}</div><div style="flex:1"><div class="row" style="justify-content:space-between"><span>${name}</span><span class="display" style="font-size:30px">${taka(amount)}</span></div><div style="height:14px;border-radius:9px;background:#fcefdd;margin-top:5px"><div class="bar" style="height:100%;border-radius:9px;background:#2c7336;width:${amount / 42}%;transform-origin:left"></div></div></div></div>`;
const balance = (who, amount, i) =>
  `<div class="card row" id="w${i}" style="left:610px;top:${290 + i * 101}px;width:600px;height:88px;padding:0 24px 0 13px;background:${amount < 0 ? "#ffe6d3" : "#e1f3d8"}">${face(who)}<span class="display" style="font-size:32px;flex:1">${NAME[who]}</span><span class="muted">${amount < 0 ? pick("Needs to pay", "দেবেন") : pick("Gets back", "পাবেন")}</span><span class="display" style="font-size:40px">${taka(Math.abs(amount))}</span></div>`;

const html = [
  // 1. The problem
  `<div style="inset:0;background:#fff8ed"></div>${doodles}
   <div id="people" style="left:335px;top:205px;width:610px;height:394px">${ART.table}</div>
   <svg id="khata" viewBox="0 0 220 260" style="left:70px;top:70px;width:230px;height:272px">
     <rect x="8" y="8" width="204" height="244" rx="16" fill="#f0654a" stroke="#4a2618" stroke-width="5"/>
     <rect x="30" y="20" width="172" height="220" rx="8" fill="#fff" stroke="#4a2618" stroke-width="4"/>
     <g fill="none" stroke="#4a2618" stroke-width="5" stroke-linecap="round">
       <path class="scribble" d="M48 58q18-16 34 0t34 0 34 0 30-4"/><path class="scribble" d="M48 98q14-14 26 0t26 0 40-2"/>
       <path class="scribble" d="M48 138q18-16 34 0t34 0 34 0 30-4"/><path class="scribble" stroke="#b3123f" d="M44 78l140 34"/>
       <path class="scribble" stroke="#b3123f" d="M50 146l120-54"/><path class="scribble" d="M48 190q14-14 26 0t26 0"/>
       <path class="scribble" stroke="#b3123f" stroke-width="7" d="M136 176q4-22 24-16t2 32v8"/>
     </g></svg>
   ${note(pick("Rice", "চাল"), "right:80px;top:80px;rotate:6deg")}${note(pick("Fish", "মাছ"), "right:130px;top:235px;rotate:-5deg")}
   <div class="bubble" id="q0" style="left:200px;top:165px">${pick("Who ate?", "কে খেয়েছে?")}</div>
   <div class="bubble" id="q1" style="left:640px;top:70px;translate:-50% 0">${pick("Who paid?", "কে টাকা দিয়েছে?")}</div>
   <div class="bubble" id="q2" style="right:${pick(60, 130)}px;top:165px">${pick("Whose bazar tomorrow?", "কাল বাজার কার?")}</div>`,
  // 2. The name
  `<div style="inset:0;background:linear-gradient(135deg,#ffb676,#ff9152)"></div>${doodles}
   <div id="glow" style="left:440px;top:20px;width:400px;height:400px;border-radius:50%;background:#ffe1a6"></div>
   <div id="pot" style="left:510px;top:80px;width:260px;height:260px">${ART.pot}</div>
   <h1 id="name" style="left:0;right:0;top:360px;text-align:center;font-size:96px;line-height:1.3;color:#3a1a08">ব্যাচেলর ডেরা</h1>
   <div id="tag" style="left:0;right:0;top:500px;text-align:center;font-size:38px;color:#3a1a08">${pick("Bachelor Dera: your mess, in one place", "মেসের সবকিছু, এক জায়গায়")}</div>`,
  // 3. Joining
  `<div style="inset:0;background:#e1f3d8"></div>${doodles}
   <div id="house" style="left:70px;top:95px;width:290px;height:290px">${ART.house}</div>
   <div id="sign" class="card" style="left:75px;top:415px;width:285px;padding:16px;text-align:center"><div class="display" style="font-size:36px">${pick("Green House", "সবুজ নিবাস")}</div><div class="muted" style="font-size:23px">${pick("Your mess", "আপনার মেস")}</div></div>
   <div id="join" class="card row" style="left:430px;top:80px;width:770px;padding:26px 32px"><div style="width:74px;height:74px;flex:none">${ART.house}</div><div style="flex:1"><h2>${pick("Green House", "সবুজ নিবাস")}</h2><div class="muted">${pick("2 members", "২ জন সদস্য")}</div></div><div class="stack"><div class="btn" id="joinb">${pick("Join", "যোগ দিন")}</div><div class="btn" id="asking" style="background:#6b5e53;box-shadow:0 6px 0 #463d35">${pick("Asking…", "জানানো হচ্ছে…")}</div></div></div>
   <div id="door" class="card" style="left:430px;top:255px;width:770px;padding:20px 32px 26px;background:#fff0bd"><div class="muted" style="margin-bottom:8px">${pick("Manager", "ম্যানেজার")}</div><div class="row">${face("nusrat")}<h2 style="flex:1;font-size:34px">${pick("Nusrat wants to join", "নুসরাত যোগ দিতে চান")}</h2><div class="btn" id="accept">${pick("Accept", "নিন")}</div></div></div>
   <div class="row" style="left:430px;top:475px;width:770px;gap:20px;justify-content:center">${["rahim", "karim", "nusrat"].map((w) => `<div class="card row" style="padding:12px 24px 12px 12px;gap:14px" id="m-${w}">${face(w)}<span class="display" style="font-size:30px">${NAME[w]}</span></div>`).join("")}</div>`,
  // 4. Meals
  `<div style="inset:0;background:#fff0bd"></div>${doodles}
   <h1 id="mealq" style="left:80px;top:44px">${pick("Are you eating today?", "আজ খাবেন?")}</h1>
   ${mealCard("plate", pick("Lunch", "দুপুর"), "#fff", 80)}${mealCard("bowl", pick("Dinner", "রাত"), "#ffe6d3", 420)}
   <div id="cook" class="card" style="left:790px;top:145px;width:410px;height:440px;background:linear-gradient(135deg,#ffb676,#ff9152);color:#3a1a08;padding:24px 32px"><h2>${pick("Cook for today", "আজকের রান্না")}</h2><div class="row" style="gap:64px;margin-top:4px"><div><div class="display" style="font-size:84px;line-height:1.1">${num(3)}</div>${pick("Lunch", "দুপুর")}</div><div><div id="dinner" class="display" style="font-size:84px;line-height:1.1"></div>${pick("Dinner", "রাত")}</div></div><div style="width:180px;height:180px;margin:0 auto">${ART.pot}</div></div>`,
  // 5. Bazar days
  `<div style="inset:0;background:#ffe6d3"></div>${doodles}
   <h1 id="whose" style="left:80px;top:40px">${pick("Whose bazar day?", "কার বাজারের দিন?")}</h1>
   <div id="cal" class="card" style="left:80px;top:140px;width:690px;height:446px;padding:26px;display:grid;grid-template-columns:repeat(7,1fr);gap:10px">${Array.from({ length: 28 }, (_, i) => calendarDay(i)).join("")}</div>
   <div id="phone" class="phone" style="left:865px;top:50px;width:300px;height:545px"><div class="screen"><div class="display at" style="left:0;right:0;top:60px;text-align:center;font-size:74px">${pick("8:00", "৮:০০")}</div><div class="at muted" style="left:0;right:0;top:156px;text-align:center;font-size:22px">${pick("in the morning", "সকাল")}</div><div class="at" style="left:46px;bottom:20px;width:180px;height:180px">${ART.basket}</div></div></div>
   <div id="notice" class="card row" style="left:795px;top:255px;width:440px;padding:16px 22px;gap:16px"><div style="width:58px;height:58px;flex:none">${ART.pot}</div><div style="line-height:1.25"><div class="display" style="font-size:27px">${pick("It's your bazar day today", "আজ আপনার বাজারের দিন")}</div><div class="muted" style="font-size:20px">${pick("Tap to write down what you buy.", "কী কিনলেন লিখতে চাপ দিন।")}</div></div></div>`,
  // 6. The hisab: 60, 70 and 50 meals at 50 taka, less what each paid for bazar
  `<div style="inset:0;background:#fff8ed"></div>${doodles}
   <div id="spent" class="card" style="left:70px;top:60px;width:500px;height:525px;padding:28px 34px"><h2>${pick("This month's bazar", "এই মাসের বাজার")}</h2>${bought("rice", pick("Rice", "চাল"), 4200)}${bought("fish", pick("Fish", "মাছ"), 3000)}${bought("vegetables", pick("Vegetables", "সবজি"), 1800)}<div class="row" style="justify-content:space-between;margin-top:30px;border-top:4px solid #f0dfc9;padding-top:16px"><h2>${pick("Total", "মোট")}</h2><span id="total" class="display" style="font-size:50px;color:#c8410b"></span></div></div>
   <div id="rate" class="card" style="left:610px;top:60px;width:600px;height:205px;padding:24px 34px;background:linear-gradient(135deg,#ffb676,#ff9152);color:#3a1a08"><div style="font-size:30px">${taka(9000)} ÷ ${num(180)} ${pick("meals", "মিল")}</div><div class="row" style="gap:26px"><h2 style="font-size:42px">${pick("Meal rate", "মিল রেট")}</h2><span id="ratev" class="display" style="font-size:92px"></span></div></div>
   ${balance("rahim", -400, 0)}${balance("nusrat", -500, 1)}${balance("karim", 900, 2)}`,
  // 7. The end
  `<div style="inset:0;background:linear-gradient(135deg,#ffb676,#ff9152)"></div>${doodles}
   <div id="end" style="left:650px;top:130px;width:570px;height:368px">${ART.table}</div>
   <h1 id="endname" style="left:80px;top:130px;font-size:88px;line-height:1.3;color:#3a1a08">ব্যাচেলর ডেরা</h1>
   <h2 id="endtag" style="left:80px;top:262px;font-size:44px;color:#3a1a08">${pick("Good food, fair hisab.", "ভালো খাবার, সঠিক হিসাব।")}</h2>
   <div id="endbtn" class="btn" style="left:80px;top:365px;font-size:36px;padding:18px 40px">${pick("Create an account", "অ্যাকাউন্ট খুলুন")}</div>`,
];
html.forEach((content, i) => {
  const el = document.createElement("div");
  el.className = "scene";
  el.id = "s" + i;
  el.innerHTML = content;
  document.body.append(el);
});
const subtitle = document.createElement("div");
subtitle.id = "subtitle";
document.body.append(subtitle);

// Scenes open in a circle over the one before.
const OPEN = 0.65;
scenes.forEach(({ start }, i) => {
  if (!i) return;
  // A mask, because with clip-path Chrome stops drawing the corners of the scene behind too early.
  ticks.push((now) => {
    const p = Math.min(1, Math.max(0, (now - start) / OPEN + 0.5));
    const r = 760 * p * p * (3 - 2 * p);
    $("#s" + i).style.maskImage = p === 1 ? "none" : `radial-gradient(circle at 640px 360px, #000 ${r - 1}px, transparent ${r}px)`;
  });
  sound(start - OPEN / 2, "whoosh");
});

{
  const a = line(0);
  const b = line(0, 1);
  rise("#people", 0.1);
  pop("#khata", a.at(0.45));
  $$(".scribble").forEach((el, i) => {
    const size = el.getTotalLength();
    el.style.strokeDasharray = `${size} 999`;
    play(el, { strokeDashoffset: [size, 0] }, a.at(0.55) + i * 0.14, 0.4, "linear");
  });
  $$(".note").forEach((el, i) => pop(el, a.at(0.62) + i * 0.25));
  play("#khata, .note", { opacity: [1, 0], scale: [1, 0.5] }, b.start - 0.4, 0.3, "ease-in", "forwards");
  [0, 0.31, 0.62].forEach((p, i) => pop("#q" + i, b.at(p), "boing"));
}
{
  const a = line(1);
  const s = scenes[1].start;
  play("#glow", { scale: [0, 1] }, s + 0.1, 0.9);
  play("#pot", { translate: ["0 -420px", "0 0"], scale: ["0.8 1.2", "1 1"] }, s + 0.2, 0.9);
  sound(s + 0.45, "boing");
  pop("#name", a.at(0.12), "chime");
  rise("#tag", a.at(0.45));
}
{
  const a = line(2);
  pop("#house", scenes[2].start + 0.25);
  rise("#sign", a.at(0.05));
  pop("#m-rahim", a.at(0.1));
  pop("#m-karim", a.at(0.1) + 0.2);
  rise("#join", a.at(0.22));
  tap("#s2", 1110, 145, a.at(0.5));
  swap("#joinb", "#asking", a.at(0.5) + 0.1);
  rise("#door", a.at(0.5) + 0.35);
  sound(a.at(0.5) + 0.4, "ding");
  tap("#s2", 1125, 370, a.at(0.86));
  pop("#m-nusrat", a.at(0.86) + 0.2, "chime");
}
{
  const a = line(3);
  const b = line(3, 1);
  const s = scenes[3].start;
  const off = a.at(0.8);
  rise("#mealq", s + 0.2);
  rise("#c-plate", s + 0.3);
  rise("#c-bowl", s + 0.42);
  pop("#a-plate .serve", s + 0.6);
  pop("#a-bowl .serve", s + 0.75);
  tap("#s3", 575, 320, off);
  play("#a-bowl .serve", { scale: [1, 0], opacity: [1, 0] }, off + 0.05, 0.3, "ease-in", "forwards");
  swap("#c-bowl .on", "#c-bowl .off", off + 0.05);
  play("#c-bowl", { backgroundColor: ["#ffe6d3", "#fcefdd"] }, off, 0.3);
  rise("#cook", s + 0.6);
  ticks.push((now) => ($("#dinner").textContent = num(now >= off + 0.15 ? 2 : 3)));
  bump("#dinner", off + 0.15);
  sound(off + 0.2, "pop");
  play("#cook", { scale: [1, 1.07, 1] }, b.at(0.35), 0.7, "ease-in-out", "forwards");
}
{
  const a = line(4);
  const s = scenes[4].start;
  const ring = line(4, 1).at(0.3);
  rise("#whose", s + 0.2);
  rise("#cal", s + 0.3);
  $$(".day").forEach((el, i) => {
    play(el, { scale: [0, 1] }, a.start + i * 0.075, 0.45);
    if (i % 2 === 0) sound(a.start + i * 0.075, "tick");
  });
  rise("#phone", a.at(0.55));
  play("#notice", { translate: ["0 -70px", "0 0"], scale: [0.6, 1], opacity: [0, 1] }, ring, 0.6);
  play("#phone", { rotate: ["0deg", "-3deg", "3deg", "-3deg", "3deg", "-2deg", "0deg"] }, ring, 0.6, "linear", "forwards");
  sound(ring, "bell");
}
{
  const a = line(5);
  const b = line(5, 1);
  rise("#spent", scenes[5].start + 0.2);
  $$(".item").forEach((el, i) => {
    const t = a.start + i * 0.35;
    play(el, { translate: ["-50px 0", "0 0"], opacity: [0, 1] }, t, 0.5, smooth);
    play(el.querySelector(".bar"), { scale: ["0 1", "1 1"] }, t + 0.15, 0.7, smooth);
    sound(t, "coin");
  });
  count("#total", 9000, a.start + 0.1, 1.3);
  rise("#rate", a.at(0.45));
  count("#ratev", 50, a.at(0.5), 0.9);
  bump("#ratev", a.at(0.5) + 0.85);
  sound(a.at(0.5) + 0.85, "chime");
  [0.4, 0.5, 0.8].forEach((p, i) => {
    play("#w" + i, { translate: ["80px 0", "0 0"], opacity: [0, 1] }, b.at(p), 0.55);
    sound(b.at(p), i === 2 ? "coin" : "pop");
  });
}
{
  const a = line(6);
  rise("#end", scenes[6].start + 0.2);
  pop("#endname", a.start - 0.15, "chime");
  rise("#endtag", a.at(0.3));
  pop("#endbtn", a.at(0.66));
  play("#endbtn", { scale: [1, 1.07, 1, 1.07, 1] }, a.end + 0.1, 1.6, "ease-in-out", "forwards");
}

const css = document.getAnimations().filter((a) => a instanceof CSSAnimation);
css.forEach((a) => a.pause());
/** Draws the film as it looks `t` seconds in. */
window.seek = (t) => {
  for (const a of [...all, ...css]) a.currentTime = t * 1000;
  scenes.forEach(({ start }, i) => {
    const end = scenes[i + 1]?.start ?? length;
    $("#s" + i).style.visibility = t >= start - OPEN && t <= end + OPEN ? "visible" : "hidden";
  });
  ticks.forEach((tick) => tick(t));
  const said = scenes.flatMap((s) => s.lines).find((l) => t >= l.start - 0.1 && t <= l.end + 0.3);
  subtitle.textContent = said?.text ?? "";
  subtitle.style.visibility = said ? "visible" : "hidden";
};
window.sfx = sfx;
