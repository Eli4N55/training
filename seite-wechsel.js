// Übung wechseln, verschieben und als Supersatz verbinden
import * as L from './logik.js';
import { MUSKELN, GRUPPEN } from './uebungen.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import * as EZ from './ersatz.js';
import * as O from './standort.js';
import { $, $$, esc, neuId, sym, S, V, A, BL } from './zustand.js';
import { orteDa, orteAn, ortJetzt, ortHeisst, ortRaum, U, alleW, da, sichere, toast } from './daten.js';
import { segment, chip, feld, fbild, liste, stackKnopf, jungUeb } from './bausteine.js';
import {
  meinBereich,
  filtere,
  neueUebung,
  vorabMit,
  istVorab,
  planTag,
  mitPaar,
  satzMit,
  ersatzPlan,
  alsErsatz,
  ssName,
  ssTag,
  live,
} from './vorschlag.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen, hinweisWeg, planSpeichern } from './zeichnen.js';
import { waehleListe } from './lebensmittel.js';
import { gruppenChips } from './seite-geraete.js';
import { wachbleiben } from './pausenuhr.js';
import { kannWeiter, alsLive } from './seite-plan.js';
import { loeschFrage, ausPlan } from './hantel.js';
import { ssMenue, ssSetzen, ssDazu, uebNeu } from './seite-training.js';

Object.assign(BL, {
  waehle(p) {
    return {
      t: p.titel || 'Übung wählen',
      immer: ersatzLauf,
      r: `${ersatzTeil(p)}${
        tauscht(p) && p.emp?.length && !p.alles
          ? ''
          : `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="wsuche" value="${esc(p.q || '')}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('wgruppe', p.g || '')}${
              p.m ? `<div class="chips um">${chip('wmuskel', '', `Nur ${MUSKELN[p.m][0]}`, true)}</div>` : ''
            }</div><div id="wliste" style="margin-top:8px">${waehleListe(p)}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`
      }`,
    };
  },
  uebmenue({ n }) {
    const e = S.aktiv.ueb[n],
      u = U(e.id);
    return {
      t: u.name,
      r: `<div class="stapel"><button class="knopf" data-a="ueb-tausch" data-n="${n}">Gerät besetzt? Anderes nehmen</button>${ssMenue(e, n)}<button class="knopf zwei" data-a="geraet" data-id="${e.id}">${sym('figur', 's')}Ausführung und Gewichte</button></div><section class="block">${feld(
        'Deine Einstellung am Gerät',
        'unotiz',
        S.unotiz[e.id],
        `data-id="${e.id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`
      )}</section><div class="stapel block">${stackKnopf(e, n)}<div class="paar"><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="-1" ${n > 0 ? '' : 'disabled'}>Nach oben</button><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="1" ${n < S.aktiv.ueb.length - 1 ? '' : 'disabled'}>Nach unten</button></div><button class="knopf weg" data-a="ueb-raus" data-n="${n}">Übung löschen</button></div>`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  gewaehlt: ({ id }) => {
    if (V.blatt.at(-1).zweck === 'ss') return ssDazu(V.blatt.at(-1).n, id);
    const p = V.blatt.at(-1),
      u = U(id),
      neu = jungUeb(meinBereich({ id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause }));
    if (p.zweck === 'ssplan') {
      if (u.art === 'cardio') return toast('Mit Cardio geht kein Supersatz.');
      const l = planTag(p.tag).ueb,
        j = l.findIndex((x, i) => x.id === id && i !== p.n && SS.partner(l, i) < 0);
      return j < 0 ? ssPlanSetzen(p.tag, p.n, p.n + 1, neu) : ssPlanSetzen(p.tag, p.n, j);
    }
    if (p.zweck === 'plan') {
      planTag(p.tag).ueb.push(neu);
      sichere('plan');
    } else if (p.zweck === 'plantausch') {
      const l = planTag(p.tag).ueb,
        a = l[p.n];
      l[p.n] = { ...neu, s: a.s, p: a.p, ...SS.mit(a) };
      sichere('plan');
    } else if (p.zweck === 'dazu') {
      // Wer beim Bearbeiten eines gerade beendeten Trainings noch eine Übung dazunimmt, will weitertrainieren
      const a = S.aktiv;
      if (a.bearb && kannWeiter({ ...a, ende: a.endeAlt })) {
        alsLive(a, a.endeAlt);
        V.timer = V.satz = V.gestoppt = null;
        wachbleiben();
        toast('Dein Training geht weiter');
      }
      a.ueb.push(neueUebung(id));
      sichere('aktiv');
      alleZu();
      uebNeu(S.aktiv.ueb.length - 1);
      return;
    } else if (p.zweck === 'tausch') {
      const a = S.aktiv.ueb[p.n];
      S.aktiv.ueb[p.n] = neueUebung(id, { ...neu, s: a.s, p: a.p, ...SS.mit(a) });
      V.offen = p.n;
      sichere('aktiv');
      alleZu();
      zeichne();
      return;
    }
    zu();
    zeichne();
    toast(`${u.name} hinzugefügt`);
  },
  'ueb-menue': ({ n }) => oeffne('uebmenue', { n: Number(n) }),
  'ueb-dazu': () => oeffne('waehle', { zweck: 'dazu' }),
  'ueb-tausch': ({ n }) => {
    const u = U(S.aktiv.ueb[n].id);
    oeffne('waehle', { zweck: 'tausch', n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id });
  },
  'ueb-zug': ({ n, r }) => {
    const j = SS.zug(S.aktiv.ueb, Number(n), Number(r));
    V.offen = j;
    V.blatt.at(-1).n = j;
    sichere('aktiv');
    neuzeichnen();
  },
  'ueb-raus': async ({ n }) => {
    const a = S.aktiv,
      e = a.ueb[n],
      tag = live(a) && a.tag && S.plan.tage.find(t => t.id === a.tag),
      k = e.saetze.filter(x => x.ok).length,
      wie = await loeschFrage(
        e.id,
        tag,
        k ? `${k === 1 ? 'Der geschaffte Satz geht' : `Die ${k} geschafften Sätze gehen`} dabei verloren. ` : ''
      );
    if (!wie || S.aktiv !== a || a.ueb[n] !== e) return;
    const plan = structuredClone(S.plan),
      offen = V.offen;
    a.ueb.splice(n, 1);
    if (V.offen >= 0) V.offen = Math.min(V.offen, a.ueb.length - 1);
    if (V.offen >= 0 && live(a) && !AB.offen(a.ueb[V.offen])) V.offen = a.ueb.findIndex(AB.offen);
    V.satz = V.waehl = null;
    if (wie === 'plan') {
      ausPlan(tag, e.id);
      sichere('plan');
    }
    sichere('aktiv');
    alleZu();
    zeichne();
    toast(`${U(e.id).name} ${wie === 'plan' ? 'ist aus dem Plan raus' : 'gelöscht'}`, () => {
      if (S.aktiv === a) {
        a.ueb.splice(n, 0, e);
        V.offen = offen;
        sichere('aktiv');
      }
      if (wie === 'plan') {
        S.plan = plan;
        sichere('plan');
      }
      zeichne();
    });
  },
});

/* ==================== Übung wechseln ==================== */
const tauschListe = p => (p.zweck === 'plantausch' ? planTag(p.tag)?.ueb || [] : S.aktiv?.ueb || []),
  tauscht = p => ['tausch', 'plantausch'].includes(p.zweck);
function ersatzTeil(p) {
  if (!tauscht(p)) return '';
  const l0 = tauschListe(p),
    alt = l0[p.n];
  if (!alt) return '';
  const v = U(alt.id),
    war = new Map();
  for (const w of L.sortiert(alleW()))
    for (const e of w.ueb) {
      const s = e.saetze.filter(x => x.ok && x.w > 0);
      if (s.length && !(orteDa() && O.gebunden(U(e.id)) && O.vonW(w, S.einst.orte) !== ortJetzt())) war.set(e.id, s);
    }
  const neuling = S.plan.wunsch?.stufe !== 'geuebt' && alleW().filter(w => w.ende && !w.start0).length < 30,
    { l, nebenbei } = EZ.ersatz(v, da(), {
      heute: l0.map(x => x.id),
      war,
      neuling,
      ort: l0.length > 1 && l0.every(x => EZ.ohneGeraet(U(x.id))) ? 'ohne' : EZ.ortVon(S.plan, U),
    }),
    n = l.length; // ein Training ganz ohne Geräte bleibt eins, auch wenn der Plan im Studio läuft
  p.emp = l.map(x => x.u.id);
  p.k = Math.min(p.k || 0, Math.max(0, n - 1));
  if (p.m && !filtere(da(), '', '', p.m).some(u => u.id !== p.ausser && !p.emp.includes(u.id))) delete p.m;
  const karte = x => {
    const u = x.u,
      s = war.get(u.id),
      a = alsErsatz(u.id, alt).saetze[0],
      jetzt = p.zweck === 'tausch' && S.aktiv,
      bild = fbild(u.id, 'ebild') || `<span class="ebild leer">${sym('hantel')}</span>`;
    return `<li><button data-a="geraet" data-id="${u.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${bild}<span class="marke">${GRUPPEN[u.gruppe]}</span><i>${sym('spielen')}</i></button><h3><span class="gold">${esc(u.name)}</span></h3><p>${EZ.grund(v, x, nebenbei)}</p>${
      s ? `<p class="gut">${sym('haken')}Schon gemacht, zuletzt ${satzMit(u, s[0])}</p>` : ''
    }${
      jetzt?.bearb
        ? ''
        : `<p><b>${
            a?.kg == null
              ? `Zum ersten Mal: ${u.art === 'hilfe' ? 'Stell viel Hilfe ein' : 'Fang leicht an'}`
              : `${!s ? 'Start' : !jetzt || jetzt.nach ? 'Vorschlag' : 'Heute'}: ${satzMit(u, a)}`
          }</b></p>`
    }</li>`;
  };
  const hier = orteAn() && p.zweck === 'tausch' && !S.aktiv.bearb && (alt.fuer || planTag(S.aktiv.tag)?.ueb.some(x => x.id === alt.id)),
    wahl =
      hier ||
      (istVorab(p.tag)
        ? planTag(p.tag).t.ueb.some(x => x.id === alt.id)
        : p.zweck === 'tausch' && !S.aktiv.bearb && planTag(S.aktiv.tag)?.ueb.some(x => x.id === alt.id))
        ? segment('ers-dauer', p.immer === 'ort' ? 2 : p.immer ? 1 : 0, [
            [0, 'Nur heute'],
            ...(hier ? [[2, `In ${esc(ortHeisst())}`]] : []),
            ...(alt.fuer ? [] : [[1, hier ? 'Überall' : 'Immer im Plan']]),
          ])
        : '';
  return `<section class="ersatz">${wahl}${
    n
      ? `<div class="zeile"><h2 class="gold">Empfohlen</h2><span class="z" role="status"></span></div>${
          nebenbei ? '<p class="leise">Ein zweites Gerät nur dafür gibt es hier nicht.</p>' : ''
        }<ul>${l.map(karte).join('')}</ul>
    <div class="eknopf">${
      n > 1 ? `<button class="rund voll" data-a="ers-weiter" data-r="-1" aria-label="Vorheriger Vorschlag">${sym('zurueck')}</button>` : ''
    }<button class="knopf" data-a="ers-nimm">Diese nehmen</button>${
      n > 1 ? `<button class="rund voll" data-a="ers-weiter" data-r="1" aria-label="Nächster Vorschlag">${sym('weiter')}</button>` : ''
    }</div>${n < 3 && !nebenbei ? '<p class="leise klein">Mehr, was wirklich passt, gibt es hier nicht.</p>' : ''}`
      : '<p class="leise">Dafür gibt es hier keinen guten Ersatz. In der Liste stehen alle anderen Übungen.</p>'
  }</section>${
    n && !p.alles
      ? '<button class="knopf zwei" style="margin-top:28px" data-a="ers-alle">Alle Geräte zeigen</button>'
      : '<h2 class="eandere" tabindex="-1">Alle anderen</h2>'
  }`;
}
// Der Streifen lässt sich mit dem Finger schieben oder mit den Pfeilen blättern. Genommen wird immer die Karte, die gerade vorn steht.
const ersatzZu = (o, i) => o.scrollTo({ left: o.children[i].offsetLeft - o.children[0].offsetLeft, behavior: 'instant' });
function ersatzLauf(p) {
  const o = $('.ersatz > ul');
  if (!o) return;
  const n = o.children.length,
    weit = n > 1 ? o.children[1].offsetLeft - o.children[0].offsetLeft : 1;
  const stand = erst => {
    if (!o.isConnected) return;
    const k = Math.max(0, Math.min(n - 1, Math.round(o.scrollLeft / weit)));
    if (k === p.k && erst !== true) return;
    p.k = k;
    const name = esc(U(p.emp[k]).name);
    if (n > 1) $('.ersatz [role=status]').innerHTML = `${k + 1} von ${n}<i>, ${name}</i>`;
    $('[data-a=ers-nimm]').setAttribute('aria-label', `Diese nehmen: ${U(p.emp[k]).name}`);
  };
  if (p.k) ersatzZu(o, p.k);
  stand(true);
  o.onscroll = stand;
}
// Im laufenden Training. Geschafftes bleibt als eigene Übung stehen, nur die offenen Sätze ziehen um. Geht es zurück zur alten Übung, kommen beide Teile wieder zusammen.
function tausche(n, id, wann) {
  const immer = wann === true,
    a = S.aktiv,
    davor = a.ueb,
    alt = davor[n],
    u = U(id),
    v = U(alt.id),
    fertig = alt.saetze.filter(s => s.ok),
    offen = alt.saetze.length - fertig.length,
    tag = immer ? planTag(a.tag) : null,
    i = tag ? tag.ueb.findIndex(x => x.id === alt.id) : -1,
    planAlt = tag?.ueb[i],
    planNeu = i >= 0 && ersatzPlan(id, planAlt);
  if (planNeu) {
    tag.ueb[i] = planNeu;
    sichere('plan');
  }
  // Nur an diesem Standort: Der Plan bleibt, gemerkt wird, was die Übung aus dem Plan hier ersetzt. Zurück zur alten Übung löscht den Ersatz.
  const wurzel = alt.fuer || alt.id,
    x = wann === 'ort' ? ortRaum() : null,
    davorE = x && { ...x.ersatz };
  if (x) {
    if (id === wurzel) delete x.ersatz[wurzel];
    else x.ersatz[wurzel] = id;
    sichere('orte');
  }
  let text = x
    ? `In ${ortHeisst()} ab jetzt ${u.name}.`
    : planNeu
      ? `Ab jetzt immer ${u.name}.`
      : fertig.length
        ? 'Gewechselt.'
        : u.name === v.name
          ? `${u.name}: jetzt ${GRUPPEN[u.gruppe]}`
          : `${u.name} statt ${v.name}`;
  if (a.bearb) {
    a.ueb = davor.map(x => (x === alt ? { ...alsErsatz(id, alt), saetze: alt.saetze } : x));
    V.offen = n;
    text = 'Gewechselt. Prüf noch die Gewichte.';
  } else if (planNeu && !offen) text = `Ab dem nächsten Mal ${u.name}`;
  else {
    const e = alsErsatz(id, alt),
      p = alt.ss && davor[n - 1]?.ss === alt.ss ? n - 1 : n,
      vor = davor[p - 1],
      l = [...davor];
    if (offen && offen < e.saetze.length) {
      e.saetze.splice(offen);
      e.s = offen;
    } // p: Geschafftes aus einem Supersatz steht davor, nicht dazwischen
    if (!fertig.length && vor?.id === id && vor.saetze.length && vor.saetze.every(s => s.ok)) {
      const z = vor.saetze.at(-1);
      l[n] = {
        ...vor,
        s: vor.saetze.length + e.saetze.length,
        ...mitPaar(alt),
        saetze: [...vor.saetze, ...e.saetze.map(() => ({ kg: z.kg, w: z.w, plan: z.w, ok: false }))],
      };
      l.splice(p - 1, 1);
      V.offen = n - 1;
    } else {
      l[n] = e;
      if (fertig.length) {
        const { ss, ...x } = alt;
        l.splice(p, 0, { ...x, s: fertig.length, saetze: fertig });
      }
      V.offen = n + (fertig.length ? 1 : 0);
    }
    if (orteDa() && id !== wurzel && (alt.fuer || x)) l[V.offen] = { ...l[V.offen], fuer: wurzel };
    a.ueb = l;
    if (fertig.length)
      text = offen
        ? `${text} ${fertig.length === 1 ? 'Dein Satz bleibt.' : `Deine ${fertig.length} Sätze bleiben.`}`
        : `${u.name} kommt dazu`;
  }
  sichere('aktiv');
  alleZu();
  V.vor = { a: 'oeffnen', n: String(V.offen) };
  zeichne();
  $('.uebung.auf')?.scrollIntoView({ block: 'nearest' });
  toast(text, () => {
    if (x) {
      x.ersatz = davorE;
      sichere('orte');
    }
    if (planNeu) {
      const j = tag.ueb.indexOf(planNeu);
      if (j >= 0) tag.ueb[j] = planAlt;
      sichere('plan');
    }
    if (S.aktiv?.id === a.id) {
      S.aktiv.ueb = davor;
      V.offen = n;
      sichere('aktiv');
    }
    zeichne();
  });
}
function planTausche(tag, n, id, immer) {
  if (istVorab(tag)) {
    const t = planTag(tag),
      altV = t.ueb.map(x => ({ ...x })),
      alt = t.ueb[n],
      altP = t.t.ueb.map(x => ({ ...x })),
      i = immer ? t.t.ueb.findIndex(x => x.id === alt.id) : -1;
    t.ueb[n] = ersatzPlan(id, alt);
    if (i >= 0)
      vorabMit(t.t, () => {
        t.t.ueb[i] = ersatzPlan(id, t.t.ueb[i]);
      });
    V.voff = null;
    sichere('plan');
    zu();
    zeichne();
    return toast(i >= 0 ? `Ab jetzt immer ${U(id).name}` : `${U(id).name} statt ${U(alt.id).name}`, () => {
      if (i >= 0)
        vorabMit(t.t, () => {
          t.t.ueb = altP;
        });
      t.v.ueb = altV;
      sichere('plan');
      zeichne();
    });
  }
  const l = planTag(tag).ueb,
    alt = l[n],
    neu = (l[n] = ersatzPlan(id, alt));
  sichere('plan');
  zu();
  zeichne();
  toast(`${U(id).name} statt ${U(alt.id).name}`, () => {
    const i = l.indexOf(neu);
    if (i >= 0) l[i] = alt;
    planSpeichern();
  });
}
// Beim Tauschen heißt ein Tipp auf eine Übung: wechseln. Beim Hinzufügen bleibt alles, wie es war.
const hinzufuegen = A.gewaehlt;

Object.assign(A, {
  gewaehlt: d => {
    const p = V.blatt.at(-1);
    if (!tauscht(p)) hinzufuegen(d);
    else if (p.zweck === 'plantausch') planTausche(p.tag, p.n, d.id, p.immer);
    else tausche(p.n, d.id, p.immer);
  },
  'ers-nimm': () => {
    const p = V.blatt.at(-1);
    A.gewaehlt({ id: p.emp[p.k] });
  },
  'ers-weiter': ({ r }) => {
    const p = V.blatt.at(-1),
      n = p.emp.length;
    ersatzZu($('.ersatz > ul'), (p.k + Number(r) + n) % n);
  },
  'ers-alle': () => {
    V.blatt.at(-1).alles = true;
    blatt();
    const h = $('.eandere');
    h?.scrollIntoView({ block: 'start' });
    h?.focus({ preventScroll: true });
  },
  'ers-dauer': ({ w }) => {
    V.blatt.at(-1).immer = w === '2' ? 'ort' : w === '1';
    $$('[data-a=ers-dauer]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w));
  },
});

/* ==================== Supersatz und Wischen ==================== */
// Supersatz schon im Plan anlegen. j ist die Stelle der zweiten Übung, sie rückt direkt dahinter
function ssPlanSetzen(id, n, j, dazu) {
  const t = planTag(id),
    alt = t.ueb.map(x => ({ ...x }));
  if (dazu) t.ueb.splice(j, 0, dazu);
  const o = SS.verbinde(t.ueb, n, j, neuId());
  if (istVorab(id)) {
    V.voff = null;
    sichere('plan');
    alleZu();
    zeichne();
    toast('Supersatz steht', () => {
      t.v.ueb = alt;
      sichere('plan');
      zeichne();
    });
    return;
  }
  V.planoffen = o;
  while (V.blatt.length > 1 && V.blatt.at(-1).typ !== 'tagplan') V.blatt.pop();
  sichere('plan');
  zeichne();
  blatt(true);
  toast('Supersatz steht im Plan', () => {
    const x = planTag(id);
    if (x) {
      x.ueb = alt;
      planSpeichern();
    }
  });
}
BL.supersatz = ({ n, id }) => {
  const l0 = id ? planTag(id)?.ueb : S.aktiv.ueb;
  if (!l0?.[n]) return { t: 'Supersatz', r: '' };
  const e = l0[n],
    v = SS.vorschlaege(l0, n, U),
    da = id ? `data-id="${id}"` : '',
    q = SS.INFO.quelle,
    teil = (t, l) =>
      l.length
        ? `<section class="block"><h2>${t}</h2>${liste(
            l.map(
              x =>
                `<li><button class="r" data-a="ss-mit" ${da} data-n="${n}" data-w="${x.j}">${fbild(x.u.id)}<span class="t">${esc(x.u.name)}<span>${x.text || GRUPPEN[x.u.gruppe]}</span></span>${sym('plus', 's')}</button></li>`
            )
          )}</section>`
        : '';
  return {
    t: 'Supersatz',
    r: `<p>Welche Übung machst du im Wechsel mit <b>${ssName(e)}</b>?</p>${teil(
      'Passt gut',
      v.filter(x => x.w > 1)
    )}${teil(
      'Geht auch',
      v.filter(x => x.w < 2)
    )}${
      v.length
        ? ''
        : `<p class="leise" style="margin-top:14px">${
            id ? 'Sonst passt keine Übung aus diesem Tag.' : 'Heute ist sonst keine Übung mehr offen.'
          } Du kannst eine andere dazunehmen.</p>`
    }
    <button class="knopf zwei" style="margin-top:16px" data-a="ss-andere" ${da} data-n="${n}">Andere Übung</button><p class="leise klein" style="margin-top:20px">${SS.INFO.text} ${SS.INFO.dazu}</p><p class="leise klein" style="margin-top:6px">Quelle: <a href="${q.url}" target="_blank" rel="noopener noreferrer">${q.titel}</a></p>`,
  };
};

Object.assign(A, {
  'ss-auf': ({ n }) => oeffne('supersatz', { n: Number(n) }),
  'ss-planauf': ({ id, n }) => oeffne('supersatz', { id, n: Number(n) }),
  'ss-mit': ({ n, w, id }) => (id ? ssPlanSetzen(id, Number(n), Number(w)) : ssSetzen(Number(n), Number(w))),
  'ss-andere': ({ n, id }) =>
    oeffne('waehle', {
      zweck: id ? 'ssplan' : 'ss',
      tag: id,
      n: Number(n),
      titel: 'Zweite Übung',
      ausser: (id ? planTag(id) : S.aktiv).ueb[n].id,
    }),
  'ss-weg': ({ n }) => {
    const l = S.aktiv.ueb,
      a = l[n],
      b = l[SS.partner(l, Number(n))],
      t = ssTag(),
      { ss } = a,
      alt = [a, b].map(e => e?.sr);
    if (!b) return;
    SS.loese(l, Number(n));
    sichere('aktiv');
    alleZu();
    zeichne();
    toast(t && SS.stelle(t.ueb, ss) >= 0 ? 'Für heute aufgelöst. Im Plan bleibt er.' : 'Supersatz aufgelöst', () => {
      if (![a, b].every(e => S.aktiv?.ueb.includes(e))) return;
      [a, b].forEach((e, i) => {
        e.ss = ss;
        if (alt[i]) e.sr = 1;
      });
      sichere('aktiv');
      zeichne();
    });
  },
  // Immer so: in den Plan übernehmen oder dort wieder auflösen. Fehlt eine der beiden im Plan, kommt sie dazu.
  'ss-immer': ({ n }) => {
    const l = S.aktiv.ueb,
      t = ssTag(),
      p = SS.partner(l, Number(n));
    if (!t || p < 0) return;
    const [a, b] = [l[n], l[p]],
      alt = t.ueb.map(x => ({ ...x })),
      da = SS.stelle(t.ueb, a.ss),
      neu = [];
    if (da >= 0) SS.loese(t.ueb, da);
    else {
      const wo = (e, nicht) => t.ueb.findIndex((x, i) => x.id === e.id && i !== nicht),
        rein = (e, i) => {
          t.ueb.splice(i, 0, { id: e.id, s: e.s || e.saetze.length, von: e.von, bis: e.bis, p: e.p });
          neu.push(U(e.id).name);
          return i;
        };
      let i = wo(a),
        j = wo(b, i);
      if (i < 0) {
        i = rein(a, j < 0 ? t.ueb.length : j);
        j = wo(b, i);
      }
      if (j < 0) j = rein(b, i + 1);
      SS.verbinde(t.ueb, i, j, a.ss);
    }
    planSpeichern();
    toast(
      da >= 0 ? 'Gilt jetzt nur noch heute' : `Steht jetzt im Plan${neu.length ? `, ${neu.join(' und ')} ist dazugekommen` : ''}`,
      () => {
        const x = planTag(t.id);
        if (x) {
          x.ueb = alt;
          planSpeichern();
        }
      }
    );
  },
  'ss-planweg': ({ id, n }) => {
    const l = planTag(id).ueb,
      a = l[n],
      ss = a.ss,
      b = l[SS.loese(l, Number(n))];
    planSpeichern();
    toast('Supersatz aufgelöst', () => {
      if (b) a.ss = b.ss = ss;
      planSpeichern();
    });
  },
  'wisch-ok': () => {
    hinweisWeg('wisch');
    zeichne();
  },
});
