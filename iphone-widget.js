// NexForm widget. Paste this in the Scriptable app. Keep it private: it holds your own widget code.
const URL0 = "__URL__", KEY = "__KEY__", CODE = "__CODE__", APP = "__APP__";
const C = __COLORS__; // background, panel, text, soft text, empty ring, steps, calories
const pad = n => String(n).padStart(2, "0"), now = new Date();
const today = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
let d = null, off = false;
try {
  const r = new Request(URL0 + "/rest/v1/rpc/nf_widget");
  r.method = "POST"; r.timeoutInterval = 15;
  r.headers = { apikey: KEY, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_code: CODE, p_today: today });
  const j = await r.loadJSON();
  if (j && j.off) off = true;
  else if (j && j.day) { d = j; Keychain.set("nexform-widget", JSON.stringify(j)); }
} catch (e) {}
if (off && Keychain.contains("nexform-widget")) Keychain.remove("nexform-widget");
if (!d && !off && Keychain.contains("nexform-widget")) {
  d = JSON.parse(Keychain.get("nexform-widget"));
  if (d.day !== today) d = { ...d, kcal: null, steps: null }; // yesterday's numbers are not today's
}
const ar = (d ? d.lang : Device.language()) === "ar", T = (en, a) => ar ? a : en;
const skin = d && d.skin, P = i => skin === "auto" ? Color.dynamic(new Color(C.light[i]), new Color(C.night[i])) : new Color((C[skin] || C.night)[i]);
const [BG, PANEL, INK, SOFT, OFF, STEPS, KCAL] = [0, 1, 2, 3, 4, 5, 6].map(P);
const f0 = n => n == null ? "–" : Math.round(n).toLocaleString("en-US");

function arc(g, c, r, w, part, col) {
  const dot = (a, q) => new Rect(c + r * Math.sin(a) - q / 2, c - r * Math.cos(a) - q / 2, q, q);
  g.setStrokeColor(OFF); g.setLineWidth(w); g.strokeEllipse(new Rect(c - r, c - r, 2 * r, 2 * r));
  if (!(part > 0)) return;
  const end = Math.min(1, part) * 2 * Math.PI, n = Math.max(2, Math.ceil(end * 30)), p = new Path();
  for (let i = 0; i <= n; i++) { const a = end * i / n, q = new Point(c + r * Math.sin(a), c - r * Math.cos(a)); i ? p.addLine(q) : p.move(q); }
  g.setStrokeColor(col); g.addPath(p); g.strokePath();
  g.setFillColor(col); g.fillEllipse(dot(0, w)); g.fillEllipse(dot(end, w));
}
function rings(size) {
  const g = new DrawContext(), k = size / 100;
  g.size = new Size(size, size); g.opaque = false; g.respectScreenScale = true;
  arc(g, size / 2, 45 * k, 8 * k, d.kcalGoal ? d.kcal / d.kcalGoal : 0, KCAL);
  arc(g, size / 2, 34 * k, 8 * k, d.stepsGoal ? d.steps / d.stepsGoal : 0, STEPS);
  return g.getImage();
}
function text(s, t, size, col, bold) {
  const x = s.addText(t); x.font = bold ? Font.boldRoundedSystemFont(size) : Font.mediumSystemFont(size);
  x.textColor = col; x.lineLimit = 1; x.minimumScaleFactor = 0.6; return x;
}
// puts parts in reading order: from the left in English, from the right in Arabic
function row(s, parts, gap) {
  const r = s.addStack(); r.layoutHorizontally(); r.centerAlignContent();
  if (ar) r.addSpacer();
  (ar ? [...parts].reverse() : parts).forEach((p, i) => { if (i) r.addSpacer(gap); p(r); });
  if (!ar) r.addSpacer();
  return r;
}
const gain = d && d.bulk ? d.lost <= 0 : d && d.lost < 0;
const lostT = gain ? T("Gained so far", "زدت حتى الآن") : T("Lost so far", "خسرت حتى الآن");
const lostN = d && d.lost != null ? Math.abs(d.lost).toFixed(1) : "–";
function ringBox(s, size) {
  const b = s.addStack(); b.size = new Size(size, size); b.backgroundImage = rings(size);
  b.layoutVertically(); b.addSpacer();
  const line = (t, z, c, bold) => { const r = b.addStack(); r.layoutHorizontally(); r.addSpacer(); text(r, t, z, c, bold); r.addSpacer(); };
  line(lostN, size * 0.2, INK, true); line(T("kg", "كجم"), size * 0.1, SOFT);
  b.addSpacer();
}
const dot = col => r => { const x = r.addStack(); x.size = new Size(8, 8); x.cornerRadius = 4; x.backgroundColor = col; };
const say = (t, z, c, b) => r => text(r, t, z, c, b);

const w = new ListWidget(), small = config.widgetFamily === "small";
const bg = new LinearGradient(); bg.colors = [PANEL, BG]; bg.locations = [0, 1];
w.backgroundColor = BG; w.backgroundGradient = bg; w.url = APP;
w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 6e4, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1).getTime()));
if (!d) {
  w.setPadding(14, 16, 14, 16);
  row(w, [say("NexForm", 16, INK, true)]); w.addSpacer(6);
  const x = w.addText(off ? T("This widget is off. Copy it again from NexForm, Settings.", "هذه الأداة متوقفة. انسخها مرة أخرى من إعدادات NexForm.") : T("No internet yet. It will try again.", "لا يوجد إنترنت بعد. ستتم إعادة المحاولة."));
  x.font = Font.systemFont(13); x.textColor = SOFT; if (ar) x.rightAlignText();
} else if (small) {
  w.setPadding(12, 14, 12, 14);
  const top = w.addStack(); top.layoutHorizontally(); top.addSpacer(); ringBox(top, 78); top.addSpacer();
  w.addSpacer(3);
  const mid = w.addStack(); mid.layoutHorizontally(); mid.addSpacer(); text(mid, lostT, 10, SOFT); mid.addSpacer();
  w.addSpacer(5);
  row(w, [dot(KCAL), say(f0(d.kcal), 14, INK, true), say(T("kcal", "سعرة"), 11, SOFT)], 5);
  w.addSpacer(2);
  row(w, [dot(STEPS), say(f0(d.steps), 14, INK, true), say(T("steps", "خطوة"), 11, SOFT)], 5);
} else {
  w.setPadding(14, 16, 14, 16);
  const m = w.addStack(); m.layoutHorizontally(); m.centerAlignContent();
  const left = s => { const b = s.addStack(); b.layoutVertically(); b.size = new Size(116, 0);
    ringBox(b, 108); b.addSpacer(5);
    const r = b.addStack(); r.size = new Size(108, 0); r.layoutHorizontally(); r.addSpacer(); text(r, lostT, 12, SOFT); r.addSpacer(); };
  const right = s => { const b = s.addStack(); b.layoutVertically();
    const part = (col, name, v, goal) => {
      row(b, [dot(col), say(name, 13, SOFT)], 6); b.addSpacer(1);
      row(b, [say(f0(v), 26, INK, true), ...(goal ? [say(T("of ", "من ") + f0(goal), 13, SOFT)] : [])], 6);
    };
    part(KCAL, T("Calories today", "سعرات اليوم"), d.kcal, d.kcalGoal); b.addSpacer(10);
    part(STEPS, T("Steps", "الخطوات"), d.steps, d.stepsGoal); };
  if (ar) { right(m); m.addSpacer(14); left(m); } else { left(m); m.addSpacer(14); right(m); }
}
if (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
Script.complete();
