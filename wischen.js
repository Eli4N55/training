// Wischen auf einer Zeile, wie in Mail: Die Zeile folgt dem Finger, daneben kommt ein Knopf zum Vorschein.
// Kurz gewischt bleibt er stehen, weit gewischt löst er gleich aus. Zurückwischen oder woanders tippen schließt ihn.
// Greift erst bei klar waagerechter Bewegung, sonst scrollt die Seite wie immer (touch-action: pan-y in style.css). Ohne Finger auf dem Bildschirm läuft hier nichts.
const RAND = 24, AB = 10, OFFEN = 104, HALB = 44, SCHWUNG = 0.35;

// zeile: Auswahl der Zeilen. nicht: Stellen, an denen kein Wischen anfängt. gilt: Hier zählt ein Tipp auch, wenn er nebenbei eine andere Zeile schließt. los(): Es wurde wirklich gewischt.
// knopf(zeile, seite) gibt { html, farbe, a, n, tu } zurück oder null. seite ist 1 beim Wischen nach rechts und -1 nach links.
export function wischen(flaeche, { zeile, nicht, gilt, knopf, los }) {
  let f = null, auf = null, schluck = 0; // f: Finger, auf: Zeile mit offenem Knopf, schluck: Zeitpunkt, der Tipp direkt danach gehört noch zum Wischen
  const schieb = (el, x) => { el.style.transform = x ? `translateX(${x}px)` : ''; }, weg = el => { el.querySelectorAll('.wknopf').forEach(b => b.remove()); el.classList.remove('gleitet'); };
  const zu = (el = auf?.el) => { if (!el) return; if (auf?.el === el) auf = null; el.classList.add('gleitet'); schieb(el, 0); setTimeout(() => { if (f?.el !== el && auf?.el !== el) weg(el); }, 440); };
  function bau(el, seite) {
    weg(el); const k = knopf(el, seite); if (!k) return null; const b = document.createElement('button');
    b.className = `wknopf ${seite > 0 ? 'vorn' : 'hinten'} ${k.farbe || ''}`; b.dataset.a = k.a; b.dataset.n = k.n; if (k.id) b.dataset.id = k.id; b.tabIndex = -1; b.innerHTML = `<span>${k.html}</span>`; el.append(b); return { ...k, b };
  }
  const runter = e => {
    schluck = 0; f = null; const t = e.target, el = t.closest?.(zeile), fest = t.closest?.(nicht); if (auf && !auf.el.isConnected) auf = null;
    // Ein Tipp in die verschobene Zeile schließt nur, dort liegt gleich etwas anderes unter dem Finger. In einer anderen Zeile gehen Zahlen und Haken trotzdem.
    if (auf && (auf.el !== el || fest)) { if (el && (auf.el === el || !t.closest(gilt))) schluck = -1; zu(); }
    if (!el || fest || !e.isPrimary || e.pointerType === 'mouse' || e.clientX < RAND) return;
    f = { id: e.pointerId, el, taste: !!t.closest('.wknopf'), x0: e.clientX, y0: e.clientY, von: auf?.x || 0, x: auf?.x || 0, zeit: e.timeStamp, v: 0 };
  };
  const zieh = e => {
    if (!f || e.pointerId !== f.id) return; const dx = e.clientX - f.x0, dy = e.clientY - f.y0;
    if (!f.an) {
      if (Math.abs(dy) > AB && Math.abs(dy) >= Math.abs(dx)) { f = null; return; }
      if (Math.abs(dx) < AB || Math.abs(dx) < 1.4 * Math.abs(dy)) { f.zeit = e.timeStamp; return; }
      Object.assign(f, { an: true, x0: f.x0 + Math.sign(dx) * AB, seite: Math.sign(f.von), k: f.von ? auf.k : null, weit: Math.min(230, f.el.offsetWidth * 0.55) }); auf = null; f.el.classList.remove('gleitet'); los?.();
    }
    let x = f.von + e.clientX - f.x0; if (f.von) x = f.von > 0 ? Math.max(0, x) : Math.min(0, x); // Wer zurückwischt, schließt erst einmal nur
    const s = Math.sign(x), t = e.timeStamp - f.zeit, v = t > 0 ? (x - f.x) / t : f.v; if (s && s !== f.seite) { f.seite = s; f.k = bau(f.el, s); }
    if (!f.k) x = Math.max(-24, Math.min(24, x * 0.25)); // Auf dieser Seite gibt es nichts, die Zeile gibt nur leicht nach
    f.v = f.v ? 0.6 * v + 0.4 * f.v : v; f.zeit = e.timeStamp; f.x = x; schieb(f.el, x); f.k?.b.classList.toggle('los', Math.abs(x) > f.weit);
  };
  const hoch = e => {
    if (schluck) schluck = e.timeStamp; if (!f || e.pointerId !== f.id) return; const { el, an, x, k, seite, weit, taste } = f, v = e.timeStamp - f.zeit < 90 ? f.v * seite : 0; f = null;
    if (!an) { if (auf?.el !== el) weg(el); else if (!taste) { zu(); schluck = e.timeStamp; } return; }
    schluck = e.timeStamp; const w = Math.abs(x); if (!k || e.type === 'pointercancel' || !el.isConnected) return zu(el); if (w > weit) { zu(el); return k.tu(); }
    if (v < -SCHWUNG || w < HALB && v < SCHWUNG) return zu(el); // Zurückgeworfen oder kaum gezogen
    el.classList.add('gleitet'); auf = { el, k, x: seite * OFFEN }; schieb(el, auf.x);
  };
  document.addEventListener('pointerdown', runter); document.addEventListener('pointermove', zieh); document.addEventListener('pointerup', hoch); document.addEventListener('pointercancel', hoch);
  // Der Tipp, der nur schließen sollte, macht sonst nichts. Der Knopf selbst arbeitet wie jeder andere, die Zeile geht dabei zu.
  document.addEventListener('click', e => { const n = schluck; schluck = 0; if (n > 0 && e.timeStamp - n < 400) { e.stopPropagation(); e.preventDefault(); } else if (auf && e.target.closest('.wknopf')) zu(); }, true);
  // Auf dem iPhone darf die Seite beim Wischen nicht senkrecht mitlaufen. Nur im Training angemeldet, damit das Scrollen sonst nie darauf warten muss.
  const halt = e => { if (f?.an && e.cancelable) e.preventDefault(); }; let da = false;
  return an => { f = auf = null; if (da !== an) { da = an; flaeche[an ? 'addEventListener' : 'removeEventListener']('touchmove', halt, { passive: false }); } }; // nach jedem Zeichnen: Die alten Zeilen gibt es nicht mehr
}

// Der Balken unten lässt sich wegschieben, zur Seite oder nach unten. Ein kurzer Ruck reicht, nach oben gibt er nur leicht nach.
// Ein Tipp bleibt ein Tipp: Erst wer zehn Punkte weit zieht, schiebt. Der Knopf im Balken löst dann nicht mehr aus.
export function wegwischen(el, weg) {
  let f = null, schluck = 0;
  const stell = (x, y) => { el.style.transform = x || y ? `translate(${x}px, ${y}px)` : ''; el.style.opacity = Math.abs(x) + y > 0 ? Math.max(0.3, 1 - (Math.abs(x) + y) / 260) : ''; };
  el.addEventListener('pointerdown', e => { if (e.isPrimary && !e.button) { schluck = 0; f = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, w: 0, v: 0, zeit: e.timeStamp }; } });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== f?.id) return; let x = e.clientX - f.x0, y = e.clientY - f.y0;
    if (!f.an) { if (Math.hypot(x, y) < AB) return; f.an = Math.abs(x) > Math.abs(y) ? 'x' : 'y'; el.setPointerCapture(e.pointerId); el.classList.remove('gleitet'); }
    if (f.an === 'x') y = 0; else { x = 0; if (y < 0) y = Math.max(-8, y / 5); }
    const w = Math.abs(x) + Math.max(0, y), t = e.timeStamp - f.zeit, v = t > 0 ? (w - f.w) / t : f.v; Object.assign(f, { x, y, w, v: f.v ? 0.6 * v + 0.4 * f.v : v, zeit: e.timeStamp }); stell(x, y);
  });
  const hoch = e => {
    if (e.pointerId !== f?.id) return; const { an, x, w, v, zeit } = f; f = null; if (!an) return; schluck = e.timeStamp; el.classList.add('gleitet');
    if (e.type === 'pointercancel' || !(w > 80 || w > 16 && v > SCHWUNG && e.timeStamp - zeit < 90)) return stell(0, 0);
    el.classList.add('fort'); el.style.transform = x ? `translate(${Math.sign(x) * (el.offsetWidth + 40)}px, 0)` : `translate(0, ${el.offsetHeight + 40}px)`; el.style.opacity = 0; weg();
  };
  el.addEventListener('pointerup', hoch); el.addEventListener('pointercancel', hoch);
  el.addEventListener('click', e => { const n = schluck; schluck = 0; if (n && e.timeStamp - n < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// Eine Leiste ziehen: runter, hoch, links oder rechts. wohin(richtung) gibt den Knopf dafür oder null.
// Seitlich folgt sie dem Finger genau und die nächste Seite kommt gleich mit. Runter und hoch gelten nur ganz oben auf der Seite, damit normales Scrollen nie hängen bleibt.
const FEDER = 'cubic-bezier(.32, .72, 0, 1)', ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches, gummi = (x, m = 90) => m * (1 - 1 / (Math.max(0, x) * 0.55 / m + 1));
const danach = el => { const l = []; for (let n = el.nextElementSibling; n; n = n.nextElementSibling) l.push(n); return l; };
const rueck = (el, von) => el.animate([{ transform: von }, { transform: 'none' }], { duration: 420, easing: FEDER });
export function ziehen(el, wohin, tu) {
  let f = null;
  const stell = (x, y) => { const t = x || y ? `translate3d(${x}px, ${y}px, 0)` : ''; el.style.transform = t; if (f?.unten) for (const n of f.unten) n.style.transform = y ? t : ''; el.dataset.x = x; el.dataset.y = y; };
  const los = () => { const x = Number(el.dataset.x || 0), y = Number(el.dataset.y || 0), u = f?.unten; stell(0, 0); if (!ruhig() && (x || y)) for (const n of [el, ...(y && u || [])]) rueck(n, `translate3d(${x}px, ${y}px, 0)`); };
  el.addEventListener('touchstart', e => { const t = e.touches[0]; f = e.touches.length > 1 || t.clientX < RAND ? null : { x: t.clientX, y: t.clientY, breit: !!e.target.closest('.viele') }; }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!f) return; const t = e.touches[0], dx = t.clientX - f.x, dy = t.clientY - f.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (!f.r) {
      if (Math.max(ax, ay) < 6) return; const quer = ax > ay * 1.2, r = quer ? f.breit ? '' : 'quer' : scrollY < 3 ? dy > 0 ? 'runter' : 'hoch' : ''; if (!r || !quer && !wohin(r)) { f = null; return; }
      Object.assign(f, { r, x: t.clientX, y: t.clientY, w: 0, v: 0, zeit: e.timeStamp, unten: quer ? null : danach(el) }); if (e.cancelable) e.preventDefault(); return;
    }
    if (e.cancelable) e.preventDefault(); const w = f.r === 'quer' ? dx : dy, dt = e.timeStamp - f.zeit; if (dt > 0) f.v = 0.7 * (w - f.w) / dt + 0.3 * f.v; f.w = w; f.zeit = e.timeStamp;
    if (f.r === 'quer') { f.z = wohin(w < 0 ? 'links' : 'rechts'); stell(f.z ? w : Math.sign(w) * gummi(Math.abs(w), 60), 0); } else stell(0, f.r === 'runter' ? gummi(w) : -gummi(-w, 60));
  }, { passive: false });
  const ende = e => {
    if (!f?.r) { f = null; return; } const s = f.r === 'quer' ? Math.sign(f.w) : f.r === 'runter' ? 1 : -1, w = f.w * s, v = e.timeStamp - f.zeit < 90 ? f.v * s : 0, z = f.r === 'quer' ? f.z : wohin(f.r);
    if (e.type === 'touchend' && z && v > -0.2 && (w > (f.r === 'quer' ? el.offsetWidth * 0.35 : 45) || w > 12 && v > 0.3)) tu(z); else los(); f = null;
  };
  el.addEventListener('touchend', ende); el.addEventListener('touchcancel', ende);
}
// Übergang beim Blättern (seite 1 oder -1) und beim Wechsel zwischen Woche, Monat und Jahr (seite 0). vorher() merkt sich die alte Leiste, das Ergebnis bewegt die neue.
export function uebergang(el, seite) {
  if (ruhig()) return null; const x = Number(el.dataset.x || 0), y = Number(el.dataset.y || 0), h = el.offsetHeight, unten = el.getBoundingClientRect().bottom, alt = el.cloneNode(true);
  alt.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); alt.removeAttribute('data-zieh'); alt.classList.replace('ziehbar', 'altbar'); alt.inert = true; alt.setAttribute('aria-hidden', 'true');
  return neu => {
    if (!neu) return; const b = neu.offsetWidth + 32, rest = danach(neu), d = unten - neu.getBoundingClientRect().bottom, o = { duration: 460, easing: FEDER };
    alt.style.cssText = `position:absolute;top:0;width:100%;margin:0;pointer-events:none;left:${seite ? -seite * b : 0}px`; neu.append(alt); let a;
    if (seite) a = neu.animate([{ transform: `translate3d(${seite * b + x}px, 0, 0)` }, { transform: 'none' }], o);
    else {
      a = alt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }); for (const n of neu.children) if (n !== alt) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      if (d < 0) neu.animate([{ clipPath: `inset(-20px -40px ${-d}px)` }, { clipPath: 'inset(-20px -40px 0px)' }], o); if (y) rueck(neu, `translate3d(0, ${y}px, 0)`);
    }
    a.onfinish = a.oncancel = () => alt.remove(); if (Math.abs(d) > 1) for (const n of rest) if (n.getBoundingClientRect().top < innerHeight * 2) n.animate([{ transform: `translate3d(0, ${d}px, 0)` }, { transform: 'none' }], o);
  };
}

// Die offene Übung im Training nach unten wegschieben. an(): Geht es gerade? nicht: Stellen, an denen es nicht anfängt. rolle: Ein Feld darin, das man erst zu Ende schiebt. weg(): losgelassen, weit oder schnell genug.
export function runterwischen(el, { an, nicht, rolle, weg }) {
  let f = null, schluck = 0; const stell = y => { el.style.transform = y ? `translateY(${y}px)` : ''; el.style.opacity = y > 0 ? Math.max(0.45, 1 - y / 420) : ''; };
  el.addEventListener('pointerdown', e => { schluck = 0; f = null; if (e.isPrimary && !e.button && an() && !e.target.closest(nicht)) f = { id: e.pointerId, x: e.clientX, y0: e.clientY, y: 0, v: 0, zeit: e.timeStamp, r: e.target.closest(rolle), s: e.target.closest(rolle)?.scrollTop }; });
  document.addEventListener('pointermove', e => {
    if (e.pointerId !== f?.id) return; if (f.roll) { f.r.scrollTop = f.s - (e.clientY - f.y0); return; } const x = e.clientX - f.x, y = e.clientY - f.y0;
    if (!f.an) { if (Math.hypot(x, y) < AB) return; if (f.r && Math.abs(y) > Math.abs(x) && (y < 0 || f.s > 0)) { f.roll = true; return; } if (y < Math.abs(x) * 1.2) { f = null; return; } f.an = true; f.y0 += AB; el.classList.remove('gleitet'); return; }
    const t = e.timeStamp - f.zeit, v = t > 0 ? (y - f.y) / t : f.v; Object.assign(f, { y, v: f.v ? 0.6 * v + 0.4 * f.v : v, zeit: e.timeStamp }); stell(Math.max(0, y));
  });
  const hoch = e => {
    if (e.pointerId !== f?.id) return; const { an: zog, roll, y, v, zeit } = f; f = null; if (roll) schluck = e.timeStamp; if (!zog) return; schluck = e.timeStamp;
    if (e.type === 'pointerup' && (y > 110 || y > 30 && v > SCHWUNG && e.timeStamp - zeit < 90)) { stell(0); return weg(); }
    el.classList.add('gleitet'); stell(0); setTimeout(() => el.classList.remove('gleitet'), 300);
  };
  document.addEventListener('pointerup', hoch); document.addEventListener('pointercancel', hoch);
  document.addEventListener('click', e => { const n = schluck; schluck = 0; if (n && e.timeStamp - n < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// Karten mit dem Finger verschieben: kurz halten, dann ziehen. Wer gleich losfährt, scrollt wie immer. Mit der Maus geht es ohne Halten.
// karte, ziel: Auswahl der Karten und der Zeilen. darf(karte, zeile): Geht das? leg(karte, zeile): Dort losgelassen. Hört auf, sobald el neu gezeichnet wird.
export function greifen(el, { karte, ziel, darf, leg, los, rolle }) {
  let f = null, schluck = 0; const HALT = 170, zeilen = () => [...el.querySelectorAll(ziel)];
  const weg = () => { if (!f) return; clearTimeout(f.uhr); cancelAnimationFrame(f.bild); f.k.classList.remove('greift'); f.k.style.transform = ''; el.classList.remove('zieht'); zeilen().forEach(z => z.classList.remove('hier', 'nein')); f = null; };
  const an = () => { if (!f || f.an) return; clearTimeout(f.uhr); f.an = true; f.s0 = rolle?.scrollTop || 0; f.k.classList.add('greift'); el.classList.add('zieht'); zeilen().forEach(z => z.classList.toggle('nein', !darf(f.k, z))); try { f.k.setPointerCapture(f.id); } catch {} los?.(); stell(); };
  // Welche Zeile liegt unter dem Finger? Zwischen zwei Zeilen gilt die nähere.
  const stell = () => {
    if (!f?.an) return; f.k.style.transform = `translate(${(f.x - f.x0) * 0.25}px, ${f.y - f.y0 + (rolle?.scrollTop || 0) - f.s0}px) scale(1.03)`;
    let nah = null, d = 1e9; for (const z of zeilen()) { const r = z.getBoundingClientRect(), a = f.y < r.top ? r.top - f.y : f.y > r.bottom ? f.y - r.bottom : 0; if (a < d) { d = a; nah = z; } }
    f.z = nah && d < 60 && darf(f.k, nah) ? nah : null; zeilen().forEach(z => z.classList.toggle('hier', z === f.z));
  };
  // Am oberen und unteren Rand läuft die Liste mit
  const lauf = () => { if (!f?.an) return; const r = rolle?.getBoundingClientRect(); if (r) { const v = f.y < r.top + 50 ? -7 : f.y > r.bottom - 50 ? 7 : 0; if (v) { rolle.scrollTop += v; stell(); f.bild = requestAnimationFrame(lauf); return; } } f.bild = 0; };
  el.addEventListener('pointerdown', e => { const k = e.target.closest(karte); if (f || !k || !e.isPrimary || e.button) return; f = { id: e.pointerId, k, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, maus: e.pointerType === 'mouse' }; if (!f.maus) f.uhr = setTimeout(an, HALT); });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== f?.id) return; f.x = e.clientX; f.y = e.clientY;
    if (!f.an) { if (Math.hypot(f.x - f.x0, f.y - f.y0) < (f.maus ? 6 : AB)) return; if (!f.maus) return weg(); an(); }
    stell(); f.bild ||= requestAnimationFrame(lauf);
  });
  el.addEventListener('pointerup', e => { if (e.pointerId !== f?.id) return; const { an: zog, k, z } = f, weit = Math.hypot(f.x - f.x0, f.y - f.y0) >= AB; weg(); if (zog && weit) { schluck = e.timeStamp; setTimeout(() => leg(k, z)); } });
  el.addEventListener('click', e => { const n = schluck; schluck = 0; if (n && e.timeStamp - n < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  el.addEventListener('pointercancel', e => { if (e.pointerId === f?.id) weg(); });
  // Auf dem iPhone würde die Seite sonst mitscrollen, und langes Halten öffnet ein Menü
  el.addEventListener('touchmove', e => { if (f?.an && e.cancelable) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
}
