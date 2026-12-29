// Wischen auf einer Zeile, wie in Mail: Die Zeile folgt dem Finger, daneben kommt ein Knopf zum Vorschein.
// Kurz gewischt bleibt er stehen, weit gewischt löst er gleich aus. Zurückwischen oder woanders tippen schließt ihn.
// Greift erst bei klar waagerechter Bewegung, sonst scrollt die Seite wie immer (touch-action: pan-y in style.css). Ohne Finger auf dem Bildschirm läuft hier nichts.
const RAND = 24, AB = 10, OFFEN = 104, HALB = 44, SCHWUNG = 0.35;

// zeile: Auswahl der Zeilen. nicht: Stellen, an denen kein Wischen anfängt. gilt: Hier zählt ein Tipp auch, wenn er nebenbei eine andere Zeile schließt. los(): Es wurde wirklich gewischt.
// knopf(zeile, seite) gibt { html, farbe, a, n, tu } zurück oder null. seite ist 1 beim Wischen nach rechts und -1 nach links.
export function wischen(flaeche, { zeile, nicht, gilt, knopf, los }) {
  let f = null, auf = null, schluck = 0; // f: Finger, auf: Zeile mit offenem Knopf, schluck: Zeitpunkt, der Tipp direkt danach gehört noch zum Wischen
  const schieb = (el, x) => { el.style.transform = x ? `translateX(${x}px)` : ''; }, weg = el => { el.querySelectorAll('.wknopf').forEach(b => b.remove()); el.classList.remove('gleitet'); };
  const zu = (el = auf?.el) => { if (!el) return; if (auf?.el === el) auf = null; el.classList.add('gleitet'); schieb(el, 0); setTimeout(() => { if (f?.el !== el && auf?.el !== el) weg(el); }, 260); };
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

// Eine Leiste ziehen: runter, hoch, links oder rechts. wohin(richtung) gibt das Ziel oder null, dann scrollt die Seite wie immer.
// Runter und hoch gelten nur ganz oben auf der Seite, damit normales Scrollen nie hängen bleibt.
export function ziehen(el, wohin, tu) {
  let f = null; const los = () => { el.classList.add('gleitet'); el.style.transform = ''; };
  el.addEventListener('touchstart', e => { const t = e.touches[0]; f = e.touches.length > 1 || t.clientX < RAND ? null : { x: t.clientX, y: t.clientY, breit: !!e.target.closest('.viele') }; el.classList.remove('gleitet'); }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!f) return; const t = e.touches[0], dx = t.clientX - f.x, dy = t.clientY - f.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (!f.r) {
      if (Math.max(ax, ay) < 6) return; const r = ax > ay * 1.3 ? f.breit ? '' : dx < 0 ? 'links' : 'rechts' : ay > ax && scrollY < 3 ? dy > 0 ? 'runter' : 'hoch' : '', z = r && wohin(r); if (!z) { f = null; return; }
      f.r = r; f.z = z;
    }
    if (e.cancelable) e.preventDefault(); const w = { links: -dx, rechts: dx, runter: dy, hoch: -dy }[f.r]; f.w = w; const g = Math.min(28, Math.max(0, w) * 0.35); el.style.transform = `translate(${{ links: -g, rechts: g }[f.r] || 0}px, ${{ runter: g, hoch: -g }[f.r] || 0}px)`;
  }, { passive: false });
  el.addEventListener('touchend', () => { const g = f; f = null; los(); if (g?.w > 40) tu(g.z); }); el.addEventListener('touchcancel', () => { f = null; los(); });
}
