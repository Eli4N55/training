// Was von Handy zu Handy anders ist: Zurück-Taste, Installieren, Vibrieren, Tastatur. Alles wartet auf ein Ereignis, von selbst läuft hier nichts.
const UA = navigator.userAgent, wurzel = document.documentElement;
export const IOS = /iP(hone|ad|od)/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(UA);
export const INSTALLIERT = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
if (IOS && INSTALLIERT) wurzel.dataset.iphone = ''; // siehe --oben in style.css

/* ---------- Zurück ---------- */
// Jeder Schritt in der App bekommt einen Eintrag im Verlauf des Browsers. So geht „Zurück“ erst durch die App und verlässt sie nur von der Startseite aus.
// tiefe(): so viele Schritte sind es gerade bis zur Startseite. schritt(): einen davon zurück. flaechen: Ändert sich dort etwas, wird verglichen.
// Das iPhone hat keine Zurück-Taste. Dort bleibt alles, wie es war, sonst käme beim Wischen vom Rand kurz ein altes Bild.
export function zurueckTaste({ tiefe, schritt, flaechen }) {
  if (IOS) return; let weg = 0; const da = () => history.state?.tiefe || 0;
  const abgleich = () => {
    if (weg && performance.now() - weg < 1000) return; weg = 0; const soll = tiefe(); // Überzählige Einträge gehen erst nach einem Moment weg, bis dahin nichts Neues
    if (soll < da()) { weg = performance.now(); history.go(soll - da()); } else for (let i = da(); i < soll;) history.pushState({ tiefe: ++i }, '');
  };
  addEventListener('popstate', () => {
    // Ein Link mit # in die offene App meldet sich auch hier, ist aber kein „Zurück“. Sein Eintrag bekommt die Tiefe von jetzt.
    if (!history.state && location.hash) { history.replaceState({ tiefe: tiefe() }, ''); return; }
    if (weg) weg = 0; else for (let t = tiefe(); t > da();) { schritt(); const n = tiefe(); if (n >= t) break; t = n; }
    abgleich();
  });
  history.scrollRestoration = 'manual'; const o = new MutationObserver(abgleich); for (const f of flaechen) o.observe(f, { childList: true, attributes: true, attributeFilter: ['open'] });
  // Sonst schließt Android ein offenes Blatt selbst, am Verlauf und an der App vorbei
  if (ANDROID) { document.querySelectorAll('dialog').forEach(d => d.setAttribute('closedby', 'none')); document.addEventListener('keydown', e => { if (e.key === 'Escape' && tiefe()) schritt(); }); }
  abgleich();
}

/* ---------- Installieren ---------- */
// Chrome und Samsung Internet bieten die App von selbst an. Das Angebot wird aufgehoben, bis jemand auf den Knopf tippt, und gilt nur einmal.
let angebot = null, fertig = () => {};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); angebot = e; });
addEventListener('appinstalled', () => { angebot = null; fertig(); });
export const beiInstalliert = f => { fertig = f; }, angeboten = () => !!angebot;
export async function installieren() { const e = angebot; angebot = null; try { await e?.prompt(); } catch (x) { console.warn(x); } }
// Der Weg von Hand, je nach Browser. Im Fenster einer anderen App, zum Beispiel Instagram, geht es gar nicht.
function weg() {
  if (IOS && !/Safari\//.test(UA)) return ['Öffne diese Seite zuerst in Safari.', 'Tippe dort auf Teilen, das Quadrat mit dem Pfeil, und dann auf „Zum Home-Bildschirm“.'];
  if (IOS) return [`Tippe ${/CriOS|FxiOS|EdgiOS/.test(UA) ? '' : 'in Safari '}auf Teilen, das Quadrat mit dem Pfeil. Siehst du es nicht, tippe erst auf die drei Punkte.`, 'Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“.'];
  if (/; wv\)|FBA[NV]|Instagram/.test(UA)) return ['Öffne diese Seite zuerst in Chrome oder Samsung Internet.', 'Tippe dort auf das Menü und dann auf „Zum Startbildschirm hinzufügen“.'];
  if (/SamsungBrowser/.test(UA)) return ['Tippe unten rechts auf die drei Striche.', 'Wähle „Seite hinzufügen zu“ und dann „Startbildschirm“.'];
  if (/Firefox/.test(UA)) return ['Tippe auf die drei Punkte.', 'Wähle „Installieren“ oder „Zum Startbildschirm hinzufügen“.'];
  return ['Tippe oben rechts auf die drei Punkte.', 'Wähle „Zum Startbildschirm hinzufügen“ oder „App installieren“ und bestätige mit „Installieren“.'];
}
export const SCHRITTE = [...weg(), 'Öffne Training über das neue Symbol.'];

/* ---------- Vibrieren ---------- */
// Im Takt der drei Töne. iPhone und Firefox können es im Web nicht.
export const VIBRIERT = ANDROID && !!navigator.vibrate && !/Firefox/.test(UA), vibriere = () => { if (VIBRIERT) navigator.vibrate([180, 40, 180, 40, 180]); };

/* ---------- Große Schrift, Tastatur und Finger ---------- */
// Wer auf Android größere Schrift einstellt, bekommt in Chrome die ganze Seite größer und in Firefox nur den Text. In beiden Fällen zählt, wie viel wirklich nebeneinander passt.
function enge() { const m = document.createElement('p'); m.className = 'mass'; m.textContent = 'x'; document.body.append(m); const f = m.offsetHeight / 100 || 1; m.remove(); wurzel.toggleAttribute('data-eng', innerWidth / f < 320); }
export function tastatur() {
  // Zahlenfelder: Der erste Tipp markiert den alten Wert, die erste Ziffer ersetzt ihn. Safari hebt die Markierung beim Loslassen wieder auf, das wird hier verhindert.
  let neu = null; const alles = f => { if (f === document.activeElement) try { f.setSelectionRange(0, f.value.length); } catch { /* geht nicht bei jedem Feld */ } };
  document.addEventListener('focusin', e => { neu = e.target.matches('input[inputmode]') ? e.target : null; });
  document.addEventListener('mouseup', e => { if (neu && neu === e.target) e.preventDefault(); });
  document.addEventListener('click', e => { const f = neu, w = f?.value; neu = null; if (!w || f !== e.target) return; alles(f); setTimeout(() => { if (f.value === w && f.selectionStart === f.selectionEnd) alles(f); }, 60); });
  // Der blaue Rahmen hilft mit einer Tastatur. Wer tippt oder wischt, braucht ihn nicht.
  document.addEventListener('pointerdown', e => wurzel.toggleAttribute('data-finger', e.pointerType === 'touch'), { capture: true, passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Tab') wurzel.removeAttribute('data-finger'); });
  if (!ANDROID) return; wurzel.dataset.android = '';
  // Das Fenster wird mit der Tastatur kleiner, Knöpfe und Blätter stehen darüber statt dahinter
  document.querySelector('meta[name=viewport]').content += ', interactive-widget=resizes-content';
  let breit = innerWidth, hoch = innerHeight; enge();
  addEventListener('resize', () => { if (innerWidth !== breit) { breit = innerWidth; hoch = innerHeight; enge(); } hoch = Math.max(hoch, innerHeight); wurzel.toggleAttribute('data-tastatur', hoch - innerHeight > 140 && !!document.activeElement?.matches('input, textarea')); });
  // Android graut Sicherungen im Dateifenster manchmal aus, weil es die Endung nicht kennt. Die App prüft den Inhalt ohnehin selbst.
  document.addEventListener('click', e => { if (e.target.dataset?.i === 'einspielen') e.target.removeAttribute('accept'); }, true);
}
