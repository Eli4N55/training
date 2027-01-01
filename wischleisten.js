// Wischen auf der Seite: Übungen zur Seite, Woche und Monat weiter. Die Bewegung selbst steht in wischen.js.
import * as SS from './supersatz.js';
import { wischen, ziehen, uebergang } from './wischen.js';
import { $, $$, sym, S, V, A, H } from './zustand.js';
import { U, sichere } from './daten.js';
import { planTag, live } from './vorschlag.js';
import { hinweisWeg } from './zeichnen.js';

/* ==================== Supersatz und Wischen ==================== */
// Einmal sagen, dass man wischen kann. Der Hinweis bleibt in dem Training stehen, in dem er zuerst da war, und kommt danach nie wieder.
export const wischTipp = a =>
  a.bearb || a.nach || a.ueb.length < 2 || (S.einst.weg.wisch && S.einst.weg.wisch !== a.id)
    ? ''
    : `<div class="wtipp">${sym(live(a) ? 'runter' : 'wisch')}<p>${
        live(a)
          ? '<b>Gerät besetzt?</b> Wisch nach unten und nimm eine andere Übung.'
          : '<b>Übungen kannst du wischen.</b> Nach rechts für einen Supersatz, nach links zum Wechseln.'
      }</p><button class="rund" data-a="wisch-ok" aria-label="Hinweis schließen">${sym('kreuz', 's')}</button></div>`;
// Leiste oben: runter zeigt mehr (Monat, Jahr), hoch wieder weniger, zur Seite blättert. Es drückt nur die Knöpfe, die dort stehen.
let gleitUm = null; // Übergang für den Tipp, der gerade läuft

const ziehbar = el => {
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-a]'),
      a = k?.dataset.a;
    gleitUm = ['hwoche', 'hmonat', 'ewoche', 'emonat'].includes(a)
      ? uebergang(el, Number(k.dataset.w))
      : ['hstufe', 'estufe', 'ejmonat'].includes(a) && k.getAttribute('aria-pressed') !== 'true'
        ? uebergang(el, 0)
        : null;
  });
  ziehen(
    el,
    r => {
      const s = [...el.querySelectorAll('.stufen button')],
        i = s.findIndex(b => b.getAttribute('aria-pressed') === 'true');
      const b =
        r === 'runter'
          ? s[i + 1]
          : r === 'hoch'
            ? s[i - 1]
            : $$('[data-a=hwoche], [data-a=hmonat], [data-a=ewoche], [data-a=emonat]', el).find(
                x => x.dataset.w === (r === 'links' ? '1' : '-1')
              );
      return b && !b.disabled ? b : null;
    },
    b => {
      b.click();
      V.sprung = performance.now();
    }
  );
};
export const gleite = () => {
  const g = gleitUm;
  gleitUm = null;
  g?.($('.ziehbar'));
};
let wischer;
export const wischStart = () => {
  wischer = wischen($('#inhalt'), {
    zeile: '.uebung',
    nicht: 'input, .steller, .reserve, .vinhalt, .vfest',
    gilt: '.satz, .reserve',
    los: () => {
      if (S.einst.weg.wisch !== 1) hinweisWeg('wisch');
    },
    knopf: (el, seite) => {
      if (el.dataset.v) {
        const { v: id, n } = el.dataset,
          l = planTag(id)?.ueb,
          e = l?.[n];
        if (!e) return null;
        const k = (a, s, t, farbe) => ({ a, n, id, farbe, html: `${sym(s)}<b>${t}</b><b>Loslassen</b>`, tu: () => A[a]({ id, n }) });
        return seite < 0
          ? k('plantausch', 'tausch', 'Wechseln')
          : SS.partner(l, Number(n)) >= 0
            ? k('ss-planweg', 'trennen', 'Auflösen')
            : SS.geht(e, U(e.id))
              ? k('ss-planauf', 'paar', 'Supersatz', 'akz')
              : null;
      }
      const n = $('[data-a=oeffnen]', el)?.dataset.n,
        l = S.aktiv?.ueb,
        e = l?.[n];
      if (!e) return null;
      const k = (a, s, t, farbe) => ({
        a,
        n,
        farbe,
        html: `${sym(s)}<b>${t}</b><b>Loslassen</b>`,
        tu: () => {
          V.knopf = $('[data-a=ueb-menue], [data-a=oeffnen]', el);
          A[a]({ n });
        },
      });
      return seite < 0
        ? k('ueb-tausch', 'tausch', 'Wechseln')
        : SS.partner(l, Number(n)) >= 0
          ? k('ss-weg', 'trennen', 'Auflösen')
          : SS.geht(e, U(e.id))
            ? k('ss-auf', 'paar', 'Supersatz', 'akz')
            : null;
    },
  });
};
const wischBereit = lauf => {
  wischer(lauf);
  if (lauf && !S.einst.weg.wisch && $('.wtipp')) {
    S.einst.weg.wisch = S.aktiv.id;
    sichere('einst');
  }
};

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { wischBereit, ziehbar });
