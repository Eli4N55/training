// Supplemente zum Abhaken. Mengen und Hinweise stehen in suppl.js.
import * as L from './logik.js';
import * as G from './geraet.js';
import * as SU from './suppl.js';
import { iso, zahl, $, esc, neuId, sym, S, V, BL, A, I } from './zustand.js';
import { sichere, toast } from './daten.js';
import { feld, zahlfeld, klappe, baby } from './bausteine.js';
import { supplJung } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, neuzeichnen, hinweisWeg } from './zeichnen.js';

Object.assign(A, {
  'suppl-zeig': () => {
    V.supplda = V.supplda ? '' : iso();
    zeichne();
    $('[data-a=suppl-zeig]')?.focus({ preventScroll: true });
  },
});

/* ==================== Supplemente ==================== */
const supplVon = id => S.suppl.l.find(e => e.id === id),
  supplMenge = e => SU.mengeText(e, supplJung());
const supplUhr = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const supplHeute = d => SU.amTag(S.suppl, d, supplUhr());
export const supplLage = () => iso() + supplHeute(iso()).map(e => `${e.id}${e.an}${e.offenSeit}`);
export let supplBild = '';
// Steht ganz oben, solange eine Uhrzeit erreicht und noch nicht abgehakt ist, sonst weiter unten bei den anderen Tafeln
export function supplTafel(h, oben = false) {
  const s = S.suppl,
    l = supplHeute(h),
    offen = l.filter(e => !e.an),
    spaet = l.filter(e => e.offenSeit),
    seit = spaet[0]?.offenSeit;
  if (oben !== !!seit) return '';
  if (!s.l.length) return ''; // Aussuchen steht unter „Noch einrichten“
  supplBild = supplLage();
  const next = l.length ? null : SU.naechster(s, h);
  const kopf = `<button class="supplkopf" data-a="suppl-auf" aria-label="Supplemente ansehen und einstellen${seit ? `, seit ${seit} offen` : ''}"><i>${sym('pille', 's')}</i><span class="wer"><h2>Supplemente</h2>${seit ? `<b>seit ${seit} offen</b>` : ''}</span>${sym('weiter', 's')}</button>`;
  if (!l.length)
    return `<section class="tafel suppl">${kopf}<p class="leise">Heute ist nichts dran.${
      next ? ` Weiter geht’s ${L.abstand(h, next) === 1 ? 'morgen' : `am ${L.TAGE[L.wtag(next)]}`}.` : ''
    }</p></section>`;
  // Die Tafel steht neben den Trainingstagen. Damit klar ist, dass sie nichts damit zu tun hat, sagt ein Satz, wann etwas dran ist. Hat etwas eigene Tage, stehen sie bei jedem dabei.
  const immer = l.every(e => !e.tage);
  // Alles genommen: nur noch eine Zeile. Gerade erst abgehakt bleibt es offen, damit unter dem Finger nichts wegspringt.
  // Auf und zu geht beides an derselben Stelle oben rechts. Zu Verlauf und Einstellungen führt dann der Knopf ganz unten.
  const auf = V.supplda === h,
    zeig = `<button class="supplkopf" data-a="suppl-zeig" aria-expanded="${auf}"><i>${sym('pille', 's')}</i><span class="wer"><h2>Supplemente</h2><span class="ok">${sym('haken', 's')}heute genommen</span></span>${sym(auf ? 'hoch' : 'runter', 's')}</button>`;
  if (!offen.length && !auf) return `<section class="tafel suppl fertig schmal">${zeig}</section>`;
  return `<section class="tafel suppl ${seit ? 'spaet' : offen.length ? '' : 'fertig'}">${offen.length ? kopf : zeig}${
    immer ? '<p class="immer">Jeden Tag neu, auch ohne Training.</p>' : ''
  }<ul>${l
    .map(
      e =>
        `<li><button data-a="suppl-ab" data-id="${e.id}" data-d="${h}" aria-pressed="${e.an}" ${seit && !e.an && !e.offenSeit ? 'class="erst"' : ''}><span class="t"><b>${esc(e.n)}</b><small>${esc(
          [
            supplMenge(e),
            e.offenSeit && e.offenSeit !== seit ? `seit ${e.offenSeit} offen` : e.zeit && `${e.zeit} Uhr`,
            !immer && SU.tageText(e),
          ]
            .filter(Boolean)
            .join(', ') || (e.an ? 'genommen' : 'noch offen')
        )}</small></span><i class="sbox">${sym('haken')}</i></button></li>`
    )
    .join('')}</ul>${
    offen.length ? '' : `<button class="ruhig" data-a="suppl-auf"><span>Verlauf und Einstellungen</span>${sym('weiter', 's')}</button>`
  }</section>`;
}
const supplZeile = e => [supplMenge(e), e.zeit ? `${e.zeit} Uhr` : 'ohne Uhrzeit', SU.tageText(e)].filter(Boolean).join(', ');
function supplWoche(e) {
  const h = iso(),
    v = SU.verlauf(S.suppl, e, h),
    was = t => (t.an ? 'genommen' : !t.dran ? 'nicht dran' : t.d === h ? 'noch offen' : 'nicht genommen');
  return `<div class="swoche"><div role="img" aria-label="Letzte 7 Tage: ${v.woche
    .map(t => `${L.TAGE[L.wtag(t.d)]} ${was(t)}`)
    .join(', ')}">${v.woche
    .map(t => `<span><i class="${t.an ? 'an' : !t.dran ? 'frei' : t.d === h ? 'jetzt' : ''}"></i>${L.KURZ[L.wtag(t.d)]}</span>`)
    .join('')}</div><p>${v.von ? `<b>${v.an} von ${v.von}</b>letzte 30 Tage` : '<b>Neu</b>noch kein Verlauf'}</p></div>`;
}
const supplAlter = () =>
  baby()
    ? '<div class="hinweis warn">In Schwangerschaft und Stillzeit klär bitte jedes Supplement vorher mit deiner Ärztin oder Hebamme. Oft empfohlen werden Folsäure am Anfang der Schwangerschaft und Jod.</div>'
    : supplJung()
      ? '<div class="hinweis warn">Unter 18 bitte vorher mit deinen Eltern und einem Arzt klären.</div>'
      : S.einst.person?.alter
        ? ''
        : '<p class="leise klein">Unter 18 bitte vorher mit deinen Eltern und einem Arzt klären.</p>';
const supplEisen = e => (SU.istEisen(e) ? '<div class="hinweis warn">Eisen nur nehmen, wenn ein Blutwert den Mangel zeigt.</div>' : '');
const supplQuellen = a =>
  a.quellen.length
    ? `<details class="squellen" data-a="-"><summary>Quellen</summary><ul>${a.quellen
        .map(q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`)
        .join('')}</ul></details>`
    : '';
// Über dem Richtwert gibt es nur einen Hinweis, eintragen geht immer. Unter 18 nennt er keine Menge.
function supplHinweis(e) {
  const a = SU.richtwert(SU.art(e.art), baby()),
    n = supplJung() && e.v ? 0 : SU.zuViel(e, baby());
  if (!n) return '';
  if (supplJung())
    return '<div class="hinweis warn">Das ist mehr, als Behörden Erwachsenen raten. Sprich bitte vorher mit deinen Eltern und einem Arzt.</div>';
  return `<div class="hinweis ${n > 1 ? 'warn' : ''}">${
    n > 1 && a.id !== 'eisen'
      ? `Das ist mehr als der Richtwert von ${SU.mengeText({ m: a.hoechst, e: a.einheit })}. Hat dein Arzt dir das so verordnet, passt es. Sonst frag bitte in der Apotheke nach.`
      : esc(a.mehr || `Der Richtwert der Behörden sind ${SU.mengeText({ m: a.hoechst, e: a.einheit })}.`)
  }</div>`;
}
// Ehrlich: Klingeln kann eine Web-App auf dem iPhone nicht, die Health-App schon
const SUPPLTON = `<details class="squellen ton"><summary>Erinnerung mit Ton</summary>${
  G.ANDROID
    ? '<p>Diese App kann nicht von selbst klingeln, ein Wecker schon.</p><ol class="schritte"><li>Öffne die Uhr-App und stell einen Wecker für deine Uhrzeit.</li><li>Wähle dort die Tage aus, an denen er klingeln soll.</li><li>Schreib als Name dazu, was du nimmst, zum Beispiel Kreatin.</li></ol>'
    : `<p>Diese App kann auf dem iPhone nicht von selbst klingeln. Die Health-App von Apple kann es, auch für Kreatin oder Vitamine.</p><ol class="schritte"><li>Öffne Health und tippe auf „Durchsuchen“, „Medikamente“ und „Medikament hinzufügen“.</li><li>Stelle bei „Zeitplan festlegen“ deine Tage und die Uhrzeit ein.</li><li>Das iPhone meldet sich dann selbst. Zum Abhaken tippst du dort auf „Eingenommen“.</li></ol>`
}</details>`;

Object.assign(BL, {
  suppl() {
    const l = [...S.suppl.l].sort(SU.nachZeit),
      neu = '<button class="knopf zwei" data-a="blatt" data-w="supplwahl">';
    return {
      t: 'Supplemente',
      r: l.length
        ? `${supplJung() || baby() ? supplAlter() : ''}${l
            .map(
              e =>
                `<section class="tafel seintrag"><button class="zeile" data-a="suppl-ein" data-id="${e.id}" aria-label="${esc(e.n)} einstellen"><span><b>${esc(e.n)}</b><small>${esc(supplZeile(e))}</small></span>${sym('regler')}</button>${supplWoche(e)}</section>`
            )
            .join('')}${SUPPLTON}`
        : '<p class="leise">Du hast noch nichts ausgewählt.</p>',
      f: l.length
        ? `<div class="paar">${neu}Auswahl ändern</button><button class="knopf" data-a="zu">Fertig</button></div>`
        : `${neu}Auswählen</button>`,
    };
  },
  supplwahl() {
    const j = supplJung(),
      n = S.suppl.l.length,
      karte = (id, name, an, was, marke, rest) =>
        `<li class="${an ? 'an' : ''}" data-a="suppl-wahl" data-id="${id}"><button data-a="suppl-wahl" data-id="${id}" aria-pressed="${an}"><span class="t"><b>${esc(name)}</b>${marke ? `<span class="marke">${marke}</span>` : ''}<small>${esc(was)}</small></span><i class="sbox">${sym('haken')}</i></button>${
          rest && klappe(`sup-${id}`, `<span class="nurvor">${esc(name)}: </span>Menge, Vorsicht, Quellen`, rest, { kurz: true })
        }</li>`;
    return {
      t: 'Supplemente auswählen',
      r: `<p style="margin-bottom:10px">Tippe an, was du schon nimmst. Pflicht ist nichts davon.</p>${supplAlter()}
      <ul class="sarten">${SU.ARTEN.map(a =>
        karte(
          a.id,
          a.name,
          !!supplVon(a.id),
          SU.kurz(a, j),
          baby() && !['folsaeure', 'jod'].includes(a.id)
            ? 'nur mit Ärztin'
            : j && a.ab18
              ? 'unter 18 nur mit Arzt'
              : { gut: 'gut belegt', mittel: 'teils belegt' }[a.beleg] || esc(a.beleg),
          `<p>${SU.ueblich(a, j) ? `<b>${esc(SU.ueblich(a, j))}</b> ` : ''}${esc(SU.text(a.vorsicht, j))}</p>${supplQuellen(a)}`
        )
      ).join('')}${S.suppl.l
        .filter(e => !SU.art(e.art))
        .map(e => karte(e.id, e.n, true, 'Von dir angelegt', '', ''))
        .join('')}</ul>
      <form class="block" data-f="suppl"><h2>Eigenes</h2><div class="seigen"><input data-i="suppl-neu" maxlength="40" placeholder="Name von der Packung" aria-label="Name des eigenen Supplements" autocomplete="off" enterkeyhint="done" value="${esc(V.supplName || '')}"><button class="knopf zwei">Dazu</button></div></form>`,
      f: `<button class="knopf" data-a="suppl-fertig">${n ? 'Weiter' : 'Fertig'}</button>`,
    };
  },
  supplein({ id }) {
    const e = supplVon(id),
      a = e && SU.art(e.art),
      j = supplJung();
    if (!e) return { t: 'Supplement', r: '<p class="leise">Diesen Eintrag gibt es nicht mehr.</p>' };
    return {
      t: e.n,
      r: `<div class="stapel">${j || baby() ? supplAlter() : ''}${supplEisen(e)}${
        a ? '' : feld('Name', 'suppl', e.n, 'data-k="n" maxlength="40" autocomplete="off"')
      }
      <div class="paar">${zahlfeld(
        'Menge',
        'suppl',
        SU.menge(e, j),
        `data-k="m" placeholder="${a?.offen ? 'wie verordnet' : 'offen'}"`
      )}<label class="feld"><span>Einheit</span><select data-i="suppl" data-k="e">${SU.EINHEITEN.map(
        x => `<option ${x === e.e ? 'selected' : ''}>${x}</option>`
      ).join('')}</select></label></div><div id="supplhinweis">${supplHinweis(e)}</div>
      ${feld('Uhrzeit', 'suppl', e.zeit, 'type="time" data-k="zeit"')}
      <div class="feld"><span>An diesen Tagen</span><div class="wt">${L.KURZ.map(
        (k, i) =>
          `<button data-a="suppl-wt" data-w="${i}" aria-pressed="${!e.tage || e.tage.includes(i)}" aria-label="${L.TAGE[i]}">${k}</button>`
      ).join('')}</div></div></div>
      <section class="block"><h2>Letzte 7 Tage</h2><p class="leise klein" style="margin-bottom:10px">Vergessen abzuhaken? Tippe auf den Tag.</p><div class="wt snach">${SU.verlauf(
        S.suppl,
        e,
        iso()
      )
        .woche.map(
          t =>
            `<button data-a="suppl-ab" data-id="${id}" data-d="${t.d}" aria-pressed="${t.an}" aria-label="${L.langDatum(t.d)}, genommen">${L.KURZ[L.wtag(t.d)]}${t.an ? sym('haken', 's') : '<i></i>'}</button>`
        )
        .join('')}</div></section>
      ${
        a
          ? `<section class="block sinfo"><h2>Gut zu wissen</h2>${[
              (j && a.jung) || SU.text(a.wofuer, j),
              SU.ueblich(a, j),
              j ? '' : a.einnahme,
            ]
              .filter(Boolean)
              .map(t => `<p>${esc(t)}</p>`)
              .join('')}<p><b>Vorsicht:</b> ${esc(SU.text(a.vorsicht, j))}</p>${j ? '' : supplAlter()}${supplQuellen(a)}</section>`
          : ''
      }
      <button class="knopf weg" style="margin-top:14px" data-a="suppl-raus" data-id="${id}">Nicht mehr nehmen</button>`,
      f: '<button class="knopf" data-a="zu">Fertig</button>',
    };
  },
});
const supplSetzen = neu => {
    S.suppl = neu;
    sichere('suppl');
  },
  supplFokus = q => $(q, V.blatt.length ? $('#blatt') : $('#inhalt'))?.focus({ preventScroll: true }),
  supplJetzt = () => `${iso()}T${supplUhr()}`;
const supplDazu = e => supplSetzen({ l: [...S.suppl.l, e], ab: S.suppl.ab }),
  supplRaus = e => supplSetzen({ ...S.suppl, l: S.suppl.l.filter(x => x.id !== e.id) }),
  supplZurueck = e => () => {
    if (!supplVon(e.id)) supplDazu(e);
    neuzeichnen();
  };
const supplVoll = () => S.suppl.l.length >= SU.HOECHSTENS && (toast(`Mehr als ${SU.HOECHSTENS} gehen nicht.`), true);
export let supplSpaeter = 0;
export const supplSichern = () => {
  clearTimeout(supplSpaeter);
  supplSpaeter = 0;
  sichere('suppl');
};
export function supplEigenes() {
  const n = SU.sauber(V.supplName);
  if (!n) return toast('Schreib erst einen Namen in das Feld.');
  if (supplVoll()) return;
  V.supplName = '';
  supplDazu(SU.eigenes(neuId(), n, supplJetzt()));
  blatt();
  toast(`${n} ist dabei`);
}

Object.assign(A, {
  'suppl-auf': () => {
    V.supplAlt = {};
    V.supplName = '';
    oeffne(S.suppl.l.length ? 'suppl' : 'supplwahl');
  },
  'suppl-ein': ({ id }) => oeffne('supplein', { id }),
  // Die Liste gehört zu dem Tag, für den sie gezeichnet ist. Wer kurz nach Mitternacht tippt, hakt noch den alten Tag ab.
  'suppl-ab': ({ id, d }) => {
    const e = supplVon(id);
    if (!e) return;
    if (d === iso()) V.supplda = d;
    const um = () => {
      supplSetzen(SU.haken(S.suppl, id, d));
      neuzeichnen();
    };
    um();
    supplFokus(`[data-a=suppl-ab][data-id="${id}"][data-d="${d}"]`);
    if (V.blatt.length || !SU.hat(S.suppl, id, d)) return;
    toast(
      d !== iso()
        ? `${e.n} für ${L.relativ(d)} abgehakt`
        : supplHeute(d).every(x => x.an)
          ? `${e.n} genommen, alles erledigt`
          : `${e.n} genommen`,
      () => {
        if (SU.hat(S.suppl, id, d)) um();
      }
    );
  },
  'suppl-wahl': ({ id }) => {
    const e = supplVon(id);
    V.auf[`sup-${id}`] = !e;
    if (e) {
      (V.supplAlt ||= {})[id] = e;
      supplRaus(e);
      if (!SU.art(id)) toast(`${e.n} entfernt`, supplZurueck(e));
    } else if (supplVoll()) return;
    else
      supplDazu(
        V.supplAlt?.[id] ||
          SU.neu(
            id,
            supplJetzt(),
            S.plan.tage.map(t => t.wtag)
          )
      );
    blatt();
    supplFokus(`button[data-a=suppl-wahl][data-id="${id}"]`);
  },
  'suppl-fertig': () => {
    hinweisWeg('suppl');
    V.blatt.pop();
    if (S.suppl.l.length && V.blatt.at(-1)?.typ !== 'suppl') V.blatt.push({ typ: 'suppl' });
    blatt(true);
    zeichne();
  },
  'suppl-wt': ({ w }) => {
    const e = supplVon(V.blatt.at(-1).id),
      i = Number(w),
      alt = e.tage || [0, 1, 2, 3, 4, 5, 6],
      t = alt.includes(i) ? alt.filter(x => x !== i) : [...alt, i].sort();
    if (!t.length) return toast('Ein Tag muss bleiben.');
    e.tage = t.length < 7 ? t : null;
    supplSichern();
    blatt();
    supplFokus(`[data-a=suppl-wt][data-w="${i}"]`);
  },
  'suppl-raus': ({ id }) => {
    const e = supplVon(id);
    supplRaus(e);
    zu();
    zeichne();
    toast(`${e.n} entfernt`, supplZurueck(e));
  },
});

Object.assign(I, {
  'suppl-neu': v => {
    V.supplName = v;
  },
  suppl: (v, { k }) => {
    const e = supplVon(V.blatt.at(-1).id);
    if (!e) return;
    if (k === 'm') {
      const z = zahl(/^\s*[1-9]\d{0,2}(\.\d{3})+\s*$/.test(v) ? v.replace(/\./g, '') : v);
      e.m = z > 0 && z <= 1e5 ? z : null;
      delete e.v;
    } else if (k === 'n') {
      e.n = SU.sauber(v) || e.n;
      $('#blatt-titel').textContent = e.n;
    } else if (k === 'zeit') e.zeit = /^\d\d:\d\d/.test(v) ? v.slice(0, 5) : '';
    else e.e = v;
    $('#supplhinweis').innerHTML = supplHinweis(e);
    clearTimeout(supplSpaeter);
    supplSpaeter = setTimeout(supplSichern, 300);
  },
});
