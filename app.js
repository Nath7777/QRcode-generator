{
const $ = id => document.getElementById(id);
const MODULES = ["Carrés","Arrondis","Points","Carrés espacés","Barres verticales","Barres horizontales"];
const FRAMES = ["Carré","Arrondi","Très arrondi","Cercle","Feuille"];
const BALLS = ["Carré","Arrondi","Cercle","Feuille","Losange"];
const LABELS = ["Aucune","Cadre + texte en bas","Cadre arrondi + texte","Cadre + texte en haut","Bulle","Texte seul"];
const PRESETS = {
  "Classique":{c1:"#000000",c2:"#000000",mode:"Uni",bg:"#ffffff",eye:"#000000",frame:"#000000"},
  "Océan":{c1:"#0b3d91",c2:"#1277c0",mode:"Dégradé diagonal",bg:"#ffffff",eye:"#0b3d91",frame:"#0b3d91"},
  "Coucher de soleil":{c1:"#c0392b",c2:"#d35400",mode:"Dégradé radial",bg:"#fff8f0",eye:"#922b21",frame:"#c0392b"},
  "Forêt":{c1:"#1e5631",c2:"#4c9a2a",mode:"Dégradé vertical",bg:"#f4faf0",eye:"#14361f",frame:"#1e5631"},
  "Violet":{c1:"#4a148c",c2:"#d81b60",mode:"Dégradé horizontal",bg:"#ffffff",eye:"#4a148c",frame:"#4a148c"},
  "Graphite":{c1:"#212121",c2:"#616161",mode:"Dégradé radial",bg:"#f5f5f5",eye:"#e53935",frame:"#212121"}
};
const state = {type:"wifi",moduleShape:"Carrés",eyeFrame:"Carré",eyeBall:"Carré",frameStyle:"Aucune",logo:null,logoName:""};
const FONT = '"Inter Tight", Inter, "Segoe UI", Arial, sans-serif';
const LOGO_MAX_BYTES = 10 * 1024 * 1024, LOGO_MAX_PIXELS = 25e6;

/* ---------- Données encodées ---------- */
const escWifi = s => s.replace(/([\\;,:"])/g, "\\$1");
function payload() {
  if (state.type === "wifi") {
    const ssid = $("ssid").value, pwd = $("password").value, sec = $("security").value;
    if (!ssid) throw "Le nom du réseau (SSID) est obligatoire.";
    if (sec !== "nopass" && !pwd) throw "Le mot de passe est obligatoire pour un réseau sécurisé.";
    if (sec === "WPA" && (pwd.length < 8 || pwd.length > 63)) throw "Un mot de passe WPA doit contenir entre 8 et 63 caractères.";
    let p = `WIFI:T:${sec};S:${escWifi(ssid)};`;
    if (sec !== "nopass") p += `P:${escWifi(pwd)};`;
    if ($("hidden").checked) p += "H:true;";
    return p + ";";
  }
  let url = $("url").value.trim();
  if (!url) throw "L'URL est obligatoire.";
  if (/\s/.test(url)) throw "L'URL ne doit pas contenir d'espaces.";
  // Un schéma (« https: », « javascript: »…) est conservé pour être vérifié ; « exemple.com:8080 » n'en est pas un.
  if (!/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url)) url = "https://" + url;
  let u;
  try { u = new URL(url); } catch (e) { throw "L'URL ne semble pas valide (ex : https://exemple.com)."; }
  // Seuls http et https sont acceptés : pas de javascript:, data:, file:…
  if (u.protocol !== "https:" && u.protocol !== "http:") throw "Seules les adresses http:// et https:// sont acceptées.";
  if (u.username || u.password) throw "L'URL ne doit pas contenir d'identifiant ni de mot de passe.";
  if (!u.hostname.includes(".") && u.hostname !== "localhost") throw "L'URL ne semble pas valide (ex : https://exemple.com).";
  return url;
}

/* ---------- Couleurs ---------- */
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r,g,b] = rgb(h).map(c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126*r + .7152*g + .0722*b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
function warning(o) {
  const bg = o.transparent ? "#ffffff" : o.bg;
  const cs = [o.c1].concat(o.mode !== "Uni" ? [o.c2] : [], o.eye ? [o.eye] : []);
  if (cs.some(c => lum(c) > lum(bg))) return "Le QR code est plus clair que le fond : certains lecteurs ne le liront pas.";
  if (Math.min(...cs.map(c => contrast(c, bg))) < 3) return "Contraste faible : le QR code risque d'être difficile à scanner.";
  return null;
}

/* ---------- Dessin des formes ---------- */
function shapePath(ctx, x, y, s, shape) {
  if (shape === "Carré") ctx.rect(x, y, s, s);
  else if (shape === "Arrondi") ctx.roundRect(x, y, s, s, s * .22);
  else if (shape === "Très arrondi") ctx.roundRect(x, y, s, s, s * .38);
  else if (shape === "Cercle") { ctx.moveTo(x + s, y + s / 2); ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); }
  else if (shape === "Feuille") ctx.roundRect(x, y, s, s, [s * .35, 0, s * .35, 0]);
  else if (shape === "Losange") { const g = s * .15, a = x - g, b = y - g, t = s + 2 * g;
    ctx.moveTo(a + t / 2, b); ctx.lineTo(a + t, b + t / 2); ctx.lineTo(a + t / 2, b + t); ctx.lineTo(a, b + t / 2); ctx.closePath(); }
}
function drawModule(ctx, x, y, b, shape, nb) {
  ctx.beginPath();
  if (shape === "Carrés") ctx.rect(x, y, b, b);
  else if (shape === "Points") ctx.arc(x + b / 2, y + b / 2, b / 2, 0, Math.PI * 2);
  else if (shape === "Carrés espacés") ctx.rect(x + b * .1, y + b * .1, b * .8, b * .8);
  else if (shape === "Arrondis") { const r = b / 2;
    ctx.roundRect(x, y, b, b, [!nb.u && !nb.l ? r : 0, !nb.u && !nb.r ? r : 0, !nb.d && !nb.r ? r : 0, !nb.d && !nb.l ? r : 0]); }
  else if (shape === "Barres verticales") { const w = b * .8, r = w / 2;
    ctx.roundRect(x + b * .1, y, w, b, [nb.u ? 0 : r, nb.u ? 0 : r, nb.d ? 0 : r, nb.d ? 0 : r]); }
  else if (shape === "Barres horizontales") { const h = b * .8, r = h / 2;
    ctx.roundRect(x, y + b * .1, b, h, [nb.l ? 0 : r, nb.r ? 0 : r, nb.r ? 0 : r, nb.l ? 0 : r]); }
  ctx.fill();
}
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function paint(ctx, o, W, H, color) {
  if (color) return color;
  if (o.mode === "Uni") return o.c1;
  let g;
  if (o.mode === "Dégradé horizontal") g = ctx.createLinearGradient(0, 0, W, 0);
  else if (o.mode === "Dégradé vertical") g = ctx.createLinearGradient(0, 0, 0, H);
  else if (o.mode === "Dégradé diagonal") g = ctx.createLinearGradient(0, 0, W, H);
  else g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
  g.addColorStop(0, o.c1); g.addColorStop(1, o.c2);
  return g;
}

/* ---------- Rendu complet ---------- */
function renderQR(data, o, box) {
  const qr = qrcode(0, o.logo ? "H" : "M");
  qr.addData(data, "Byte"); qr.make();
  const n = qr.getModuleCount(), border = 4, S = (n + 2 * border) * box;
  const dark = (r, c) => r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c);
  const inEye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  const body = canvas(S, S), bctx = body.getContext("2d");
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!dark(r, c) || inEye(r, c)) continue;
    const nb = {u: dark(r-1,c) && !inEye(r-1,c), d: dark(r+1,c) && !inEye(r+1,c), l: dark(r,c-1) && !inEye(r,c-1), r: dark(r,c+1) && !inEye(r,c+1)};
    drawModule(bctx, (c + border) * box, (r + border) * box, box, o.moduleShape, nb);
  }
  bctx.globalCompositeOperation = "source-in";
  bctx.fillStyle = paint(bctx, o, S, S); bctx.fillRect(0, 0, S, S);

  const eyes = canvas(S, S), ectx = eyes.getContext("2d");
  for (const [mr, mc] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const x = (mc + border) * box, y = (mr + border) * box;
    ectx.beginPath(); shapePath(ectx, x, y, 7 * box, o.eyeFrame); shapePath(ectx, x + box, y + box, 5 * box, o.eyeFrame); ectx.fill("evenodd");
    ectx.beginPath(); shapePath(ectx, x + 2 * box, y + 2 * box, 3 * box, o.eyeBall); ectx.fill();
  }
  ectx.globalCompositeOperation = "source-in";
  ectx.fillStyle = paint(ectx, o, S, S, o.eye); ectx.fillRect(0, 0, S, S);

  const out = canvas(S, S), ctx = out.getContext("2d");
  if (!o.transparent) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, S, S); }
  ctx.drawImage(body, 0, 0); ctx.drawImage(eyes, 0, 0);

  if (o.logo) {
    const t = S * o.logoRatio, k = Math.min(t / o.logo.width, t / o.logo.height);
    const w = o.logo.width * k, h = o.logo.height * k;
    if (o.logoBg) { const p = S * .02; ctx.fillStyle = o.transparent ? "#ffffff" : o.bg;
      ctx.beginPath(); ctx.roundRect(S / 2 - w / 2 - p, S / 2 - h / 2 - p, w + 2 * p, h + 2 * p, p * 1.5); ctx.fill(); }
    ctx.drawImage(o.logo, S / 2 - w / 2, S / 2 - h / 2, w, h);
  }
  return addFrame(out, o);
}

function fitText(ctx, text, x0, y0, x1, y1, color) {
  let size = Math.floor((y1 - y0) * .55);
  do { ctx.font = `800 ${size}px ${FONT}`; size -= 2; } while (size > 8 && ctx.measureText(text).width > (x1 - x0) * .88);
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, (x0 + x1) / 2, (y0 + y1) / 2 + (y1 - y0) * .03);
}
function addFrame(qr, o) {
  const st = o.frameStyle; if (st === "Aucune") return qr;
  const s = qr.width, t = Math.max(4, Math.round(s * .035)), band = Math.round(s * .17), text = o.frameText.trim();
  if (st.startsWith("Cadre")) {
    const rad = st === "Cadre arrondi + texte" ? s * .07 : 0, top = st === "Cadre + texte en haut";
    const W = s + 2 * t, H = s + t + band, c = canvas(W, H), ctx = c.getContext("2d");
    ctx.fillStyle = o.frame; ctx.beginPath(); ctx.roundRect(0, 0, W, H, rad); ctx.fill();
    const qy = top ? band : t;
    ctx.save(); ctx.beginPath(); ctx.roundRect(t, qy, s, s, Math.max(0, rad - t)); ctx.clip();
    ctx.clearRect(t, qy, s, s); ctx.drawImage(qr, t, qy); ctx.restore();
    const by = top ? 0 : s + t;
    if (text) fitText(ctx, text, t, by, W - t, by + band, o.frameText2);
    return c;
  }
  const bubble = st === "Bulle", gap = s * .03, arrow = s * .045;
  const H = bubble ? s + gap + arrow + band : s + band, c = canvas(s, Math.round(H)), ctx = c.getContext("2d");
  if (!o.transparent) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, s, H); }
  ctx.drawImage(qr, 0, 0);
  if (bubble) {
    const top = s + gap + arrow, m = s * .08;
    ctx.fillStyle = o.frame; ctx.beginPath(); ctx.roundRect(m, top, s - 2 * m, band - 1, band / 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s / 2 - arrow, top + 1); ctx.lineTo(s / 2 + arrow, top + 1); ctx.lineTo(s / 2, top - arrow); ctx.fill();
    if (text) fitText(ctx, text, m, top, s - m, H, o.frameText2);
  } else if (text) fitText(ctx, text, 0, s - band * .15, s, H, o.frame);
  return c;
}

/* ---------- Interface ---------- */
function options() {
  return {c1: $("color1").value, c2: $("color2").value, mode: $("colorMode").value, bg: $("bgColor").value,
    transparent: $("transparent").checked, eye: $("eyeSame").checked ? null : $("eyeColor").value,
    moduleShape: state.moduleShape, eyeFrame: state.eyeFrame, eyeBall: state.eyeBall,
    logo: state.logo, logoRatio: $("logoSize").value / 100, logoBg: $("logoBg").checked,
    frameStyle: state.frameStyle, frameText: $("frameText").value, frame: $("frameColor").value, frameText2: $("frameTextColor").value};
}
const STYLE_KEYS = ["color1","color2","colorMode","bgColor","transparent","eyeSame","eyeColor","logoSize","logoBg","frameText","frameColor","frameTextColor","exportSize","exportFormat"];
function remember() {
  try { const v = {state: {moduleShape: state.moduleShape, eyeFrame: state.eyeFrame, eyeBall: state.eyeBall, frameStyle: state.frameStyle, type: state.type}};
    for (const k of STYLE_KEYS) v[k] = $(k).type === "checkbox" ? $(k).checked : $(k).value;
    localStorage.setItem("qrgen-style", JSON.stringify(v)); } catch (e) {}
}
// Le contenu de localStorage n'est pas fiable : chaque valeur est vérifiée avant usage.
const ALLOWED = {type: ["wifi", "url"], moduleShape: MODULES, eyeFrame: FRAMES, eyeBall: BALLS, frameStyle: LABELS};
const HEX = /^#[0-9a-f]{6}$/i;
function restore() {
  try { const v = JSON.parse(localStorage.getItem("qrgen-style") || "null");
    if (!v || typeof v !== "object") return;
    const s = v.state && typeof v.state === "object" ? v.state : {};
    for (const k of Object.keys(ALLOWED)) if (ALLOWED[k].includes(s[k])) state[k] = s[k];
    for (const k of STYLE_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
      const el = $(k), x = v[k];
      if (el.type === "checkbox") el.checked = x === true;
      else if (el.type === "color") { if (typeof x === "string" && HEX.test(x)) el.value = x; }
      else if (el.tagName === "SELECT") { if ([...el.options].some(o => o.value === x)) el.value = x; }
      else if (el.type === "range") { const n = Number(x); if (Number.isFinite(n)) el.value = n; }
      else if (typeof x === "string") el.value = x.slice(0, el.maxLength > 0 ? el.maxLength : 100);
    }
  } catch (e) {}
}

let current = null, timer = 0;
function refresh() { clearTimeout(timer); timer = setTimeout(draw, 60); }
function draw() {
  const status = $("status"), pv = $("preview");
  $("color2").disabled = $("colorMode").value === "Uni";
  $("eyeColor").disabled = $("eyeSame").checked;
  $("password").disabled = $("security").value === "nopass";
  $("logoSizeOut").textContent = $("logoSize").value + " %";
  remember();
  let data;
  try { data = payload(); } catch (msg) {
    current = null; pv.hidden = true; status.className = "warn"; status.textContent = msg; $("save").disabled = true; return;
  }
  const o = options(), img = renderQR(data, o, 10);
  pv.width = img.width; pv.height = img.height; pv.getContext("2d").drawImage(img, 0, 0); pv.hidden = false;
  current = data;
  const w = warning(o);
  status.className = w ? "warn" : "ok";
  status.textContent = w || "QR code prêt. Faites un essai de lecture avec votre téléphone avant d'imprimer.";
  $("save").disabled = false;
}

function optionGrid(id, values, key, iconFn) {
  const el = $(id);
  el.replaceChildren(...values.map(v => {
    const b = document.createElement("button"), cv = canvas(88, 88);
    b.type = "button"; b.className = "opt"; b.dataset.v = v; b.setAttribute("aria-pressed", state[key] === v);
    b.append(cv, v); iconFn(cv.getContext("2d"), v);
    b.onclick = () => { state[key] = v; el.querySelectorAll(".opt").forEach(x => x.setAttribute("aria-pressed", x === b)); refresh(); };
    return b;
  }));
}
const ICON = [[1,1,0,1],[1,0,1,1],[0,1,1,0],[1,1,0,1]];
const iconInk = () => getComputedStyle(document.body).color;
function moduleIcon(ctx, shape) {
  ctx.fillStyle = iconInk(); const b = 20, o = 4;
  const at = (r, c) => ICON[r] && ICON[r][c] === 1;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (at(r, c))
    drawModule(ctx, o + c * b, o + r * b, b, shape, {u: at(r-1,c), d: at(r+1,c), l: at(r,c-1), r: at(r,c+1)});
}
function frameIcon(ctx, shape) { ctx.fillStyle = iconInk(); const b = 11, o = 5.5;
  ctx.beginPath(); shapePath(ctx, o, o, 7 * b, shape); shapePath(ctx, o + b, o + b, 5 * b, shape); ctx.fill("evenodd");
  ctx.beginPath(); ctx.rect(o + 2 * b, o + 2 * b, 3 * b, 3 * b); ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1; }
function ballIcon(ctx, shape) { ctx.fillStyle = iconInk(); const b = 11, o = 5.5;
  ctx.globalAlpha = .35; ctx.beginPath(); ctx.rect(o, o, 7 * b, 7 * b); ctx.rect(o + b, o + b, 5 * b, 5 * b); ctx.fill("evenodd"); ctx.globalAlpha = 1;
  ctx.beginPath(); shapePath(ctx, o + 2 * b, o + 2 * b, 3 * b, shape); ctx.fill(); }
function labelIcon(ctx, st) { const ink = iconInk(); ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = 4;
  if (st === "Aucune") { ctx.globalAlpha = .35; ctx.fillRect(18, 18, 52, 52); return; }
  if (st.startsWith("Cadre")) { const top = st.endsWith("haut"), r = st.includes("arrondi") ? 10 : 2;
    ctx.beginPath(); ctx.roundRect(14, 6, 60, 76, r); ctx.stroke(); ctx.beginPath(); ctx.rect(14, top ? 6 : 64, 60, 18); ctx.fill();
    ctx.globalAlpha = .35; ctx.fillRect(24, top ? 30 : 14, 40, 40); return; }
  ctx.globalAlpha = .35; ctx.fillRect(22, 4, 44, 44); ctx.globalAlpha = 1;
  if (st === "Bulle") { ctx.beginPath(); ctx.roundRect(14, 60, 60, 20, 10); ctx.fill(); ctx.beginPath(); ctx.moveTo(38, 60); ctx.lineTo(50, 60); ctx.lineTo(44, 53); ctx.fill(); }
  else { ctx.fillRect(20, 62, 48, 6); ctx.fillRect(28, 74, 32, 6); } }

function buildOptions() {
  optionGrid("moduleShape", MODULES, "moduleShape", moduleIcon);
  optionGrid("eyeFrame", FRAMES, "eyeFrame", frameIcon);
  optionGrid("eyeBall", BALLS, "eyeBall", ballIcon);
  optionGrid("frameStyle", LABELS, "frameStyle", labelIcon);
}

function setType(t) {
  state.type = t;
  $("type").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === t));
  $("form-wifi").hidden = t !== "wifi"; $("form-url").hidden = t !== "url";
  refresh();
}

function fileName() {
  if (state.type === "wifi") return "wifi_" + ($("ssid").value.replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "") || "wifi");
  let host = "site"; try { host = new URL(payload()).hostname.replace(/[^\w-]+/g, "_"); } catch (e) {}
  return "site_" + host;
}
async function save() {
  if (!current) return;
  const o = options(), fmt = $("exportFormat").value, target = +$("exportSize").value;
  const probe = qrcode(0, o.logo ? "H" : "M"); probe.addData(current, "Byte"); probe.make();
  let img = renderQR(current, o, Math.max(4, Math.round(target / (probe.getModuleCount() + 8))));
  if (fmt === "jpg") { const f = canvas(img.width, img.height), c = f.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, f.width, f.height); c.drawImage(img, 0, 0); img = f; }
  const blob = await new Promise(r => img.toBlob(r, fmt === "jpg" ? "image/jpeg" : "image/png", .95));
  const name = `${fileName()}.${fmt}`, status = $("status");
  const dl = window.claude && window.claude.use ? await window.claude.use("downloads").catch(() => null) : null;
  if (dl) {
    try { await dl.save({filename: name, data: blob}); status.className = "ok"; status.textContent = `Enregistré : ${name} (${img.width}×${img.height})`; }
    catch (e) { status.className = "warn"; status.textContent = e && e.code === "declined" ? "Téléchargement annulé." : "Le téléchargement n'est pas disponible ici. Ouvrez la page dans un navigateur."; }
    return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  status.className = "ok"; status.textContent = `Téléchargé : ${name} (${img.width}×${img.height})`;
}

function start() {
  restore();
  $("presets").replaceChildren(...Object.entries(PRESETS).map(([n, p]) => {
    const b = document.createElement("button"); b.type = "button"; b.dataset.p = n; b.textContent = n;
    b.style.background = `linear-gradient(135deg,${p.c1},${p.c2})`; return b; }));
  $("presets").onclick = e => { const p = PRESETS[e.target.dataset.p]; if (!p) return;
    $("color1").value = p.c1; $("color2").value = p.c2; $("colorMode").value = p.mode; $("bgColor").value = p.bg;
    $("eyeColor").value = p.eye; $("eyeSame").checked = p.eye === p.c1; $("frameColor").value = p.frame; $("transparent").checked = false; refresh(); };
  $("textChips").replaceChildren(...["SCANNEZ-MOI","WI-FI GRATUIT","VISITEZ NOTRE SITE"].map(t => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = t; return b; }));
  $("textChips").onclick = e => { if (e.target.tagName !== "BUTTON") return; $("frameText").value = e.target.textContent;
    if (state.frameStyle === "Aucune") { state.frameStyle = "Cadre + texte en bas"; buildOptions(); } refresh(); };
  buildOptions();
  document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => {
    document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab); });
  $("type").onclick = e => { if (e.target.dataset.v) setType(e.target.dataset.v); };
  $("showpwd").onclick = () => { const show = $("password").type === "password";
    $("password").type = show ? "text" : "password"; $("showpwd").textContent = show ? "Masquer" : "Afficher"; $("showpwd").setAttribute("aria-pressed", show); };
  $("logoFile").onchange = () => { const f = $("logoFile").files[0]; if (!f) return;
    if (f.size > LOGO_MAX_BYTES) { $("logoName").textContent = "Image trop lourde (10 Mo maximum)."; $("logoFile").value = ""; return; }
    const im = new Image(), src = URL.createObjectURL(f);
    im.onload = () => { URL.revokeObjectURL(src);
      if (im.naturalWidth * im.naturalHeight > LOGO_MAX_PIXELS) { $("logoName").textContent = "Image trop grande (25 mégapixels maximum)."; return; }
      state.logo = im; $("logoName").textContent = f.name; refresh(); };
    im.onerror = () => { URL.revokeObjectURL(src); $("logoName").textContent = "Ce fichier n'est pas une image lisible."; };
    im.src = src; };
  $("logoRemove").onclick = () => { state.logo = null; $("logoFile").value = ""; $("logoName").textContent = "Aucun logo"; refresh(); };
  document.querySelector(".app").addEventListener("input", refresh);
  document.querySelector(".app").addEventListener("change", refresh);
  $("save").onclick = save;
  setType(state.type);
  if (document.fonts) document.fonts.load(`800 40px "Inter Tight"`).then(refresh, () => {});
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", buildOptions);
  new MutationObserver(buildOptions).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme"]});
}

if (typeof qrcode === "undefined") $("status").textContent = "Impossible de charger le moteur QR code (fichier vendor/qrcode.min.js manquant).";
else { qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"]; start(); }
}
