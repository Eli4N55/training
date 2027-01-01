// Werte für einen Tag: gegessen, Ziel, Aktivitäten, Serien und Momentum
import * as L from './logik.js';
import { HAEUFIG } from './vorlagen.js';
import * as B from './bild.js';
import * as M from './momentum.js';
import * as K from './kalorien.js';
import * as ET from './etappen.js';
import * as AK from './aktiv.js';
import * as NW from './naehrwerte.js';
import * as PS from './pause.js';
import * as O from './standort.js';
import { iso, fmt, $, esc, sym, mehrzahl, S, V, BL } from './zustand.js';
import {
  orteDa,
  UM,
  BLS,
  blsSetzen,
  alleW,
  toast,
  kgJetzt,
  mSpeicher,
  momentumMerken,
  geuebt,
  persVoll,
  jugend,
  ohneKcal,
  jungGenug,
} from './daten.js';
import { baby, BABYPAUSE, breitJung } from './bausteine.js';
import { zykMit, phasenWochen, satzZahl, damals, modusAm, sollMerken } from './vorschlag.js';

/* ---------- Momentum ---------- */
// Modus an dem Tag und wann er begonnen hat
const mDamals = d => ({
  modus: modusAm(d),
  seit: K.wechselTage(S.einst)
    .filter(x => x <= d)
    .sort()
    .at(-1),
});
export const mKontext = (datum = iso()) => ({
  getrennt: orteDa() ? O.getrennt(alleW(), UM, S.einst.orte) : {},
  ws: alleW(),
  plan: S.plan,
  map: UM,
  zyklus: zykMit(),
  versch: S.versch,
  gewichte: S.kg,
  ...mDamals(datum),
  damals: mDamals,
  datum,
  heuteOffen: datum === iso(),
  jung: jugend(),
  baby: baby(),
  geuebt: geuebt(),
});
export const momentumJetzt = () => {
  const k = iso();
  if (mSpeicher?.k !== k) momentumMerken({ k, m: M.momentum(mKontext()) });
  return mSpeicher.m;
};

/* ---------- Empfehlungen ---------- */
export const checkErster = () => S.einst.zielSeit || [...S.f.keys()].sort()[0],
  checkFaellig = h =>
    S.einst.auto !== false &&
    !baby() &&
    S.einst.ziel &&
    [...S.f.keys()].filter(d => d < h).length >= 5 &&
    PS.checkAb(S.pausen, h) == null &&
    K.checkinFaellig(S.check, h, checkErster());
export const kgAm = d => {
  const g = L.glatt(S.kg),
    n = g.length ? g.reduce((a, b) => (Math.abs(L.abstand(b.d, d)) < Math.abs(L.abstand(a.d, d)) ? b : a)) : null;
  return n && Math.abs(L.abstand(n.d, d)) <= 14 ? n.m : null;
};
export const kfaJetzt = () => K.kfaHeute(S.kfa, iso(), kgJetzt(), kgAm, S.einst.person?.g);
// Einen abgelehnten Wechsel schlägt die App erst nach vier Wochen wieder vor. Wer beim Halten bleiben will, wird nicht mehr gefragt.
export const abgelehnt = m => S.einst.nein?.m === m && (S.einst.nein.immer || L.abstand(S.einst.nein.d, iso()) < 28);
export const bauchJetzt = () => {
  const p = S.einst.person || {};
  return p.bauch && L.abstand(p.bauchD || '2000-01-01', iso()) < 120 ? p.bauch : null;
};
export const empfehlung = () => {
  const p = S.einst.person || {},
    m = momentumJetzt();
  if (baby()) return { modus: S.einst.modus, text: BABYPAUSE };
  return K.empfehleModus({
    modus: S.einst.modus,
    vorher: S.einst.vorher,
    kg: kgJetzt(),
    cm: p.cm,
    alter: p.alter,
    g: p.g,
    bauch: bauchJetzt(),
    kfa: kfaJetzt(),
    wochen: phasenWochen(),
    progression: m.progression.streng,
    ...etWunsch(),
  });
};

export function aktivStand() {
  const a = S.aktiv,
    g = a.ueb.reduce((x, e) => x + e.saetze.length, 0);
  return `<b class="zahl">${satzZahl(a)} von ${g}</b> Sätzen erledigt`;
}
// Fehlt einem Eintrag ein Wert, hilft die Quelle aus, aus der er stammt. Gespeichert wird das nicht.
export const werteVon = e =>
  NW.ergaenzt(
    e.p,
    e.q === 'bls'
      ? BLS.get(e.ref)?.p
      : e.q === 'off'
        ? S.off[e.ref]?.p
        : e.q === 'eigen'
          ? S.eigen.find(x => x.id === e.ref || (x.code && x.code === e.ref))?.p
          : null
  );
// Für Summen: Zucker aus purem Obst, Gemüse und Milch zählt nicht zur Grenze. Gespeichert bleibt immer der volle Wert.
export const zaehlWerte = e =>
  NW.ohneNatur(werteVon(e), (e.q === 'bls' && BLS.get(e.ref)?.n) || e.n || '', e.q === 'bls' ? e.ref || '' : '');
export const tagesSumme = d => L.addiere((S.f.get(d) || []).map(e => L.naehr(zaehlWerte(e), e.g)));

/* ---------- Aktivitäten und Serien ---------- */
export const aktAm = d => AK.amTag(d, { akt: S.akt, ws: alleW(), kg: kgJetzt(), modus: modusAm(d), alter: S.einst.person?.alter }),
  gut = (l, d = iso()) =>
    l.length
      ? AK.gutschrift(
          l,
          K.sportFrei(S.einst.person && persVoll({ ...S.einst.person, kg: kgJetzt(), kfa: kfaJetzt()?.v }), grundZiel(d)?.kcal)
        )
      : 0,
  bonus = d => gut(aktAm(d), d);
export const grundZiel = d => {
  const x = damals(d);
  return x ? jungGenug({ person: S.einst.person, ziel: x }).ziel : S.einst.ziel;
};
// Wer richtig krank ist, bekommt kein Defizit: Dann gilt der Verbrauch als Ziel, danach wieder das alte
export const krankPlus = d => {
  const z = grundZiel(d);
  if (!z || modusAm(d) !== 'abnehmen' || !PS.am(S.pausen, d)?.schwer) return 0;
  const v = startKcal({ ...S.einst.person, kg: kgJetzt() }) || K.verbrauchAus(z.kcal, 'abnehmen', S.einst.person?.alter);
  return Math.max(0, Math.round((v - z.kcal) / 10) * 10);
};
export const zielAm = d => AK.zielMit(AK.zielMit(grundZiel(d), krankPlus(d)), bonus(d));
export const aktZeile = a => `${AK.ARTEN[a.art][0]}, ${mehrzahl(a.min, 'Minute', 'Minuten')}`;
export const bonusText = d => {
  const l = aktAm(d),
    b = gut(l, d);
  return (
    (krankPlus(d) ? `<p class="bonus">${sym('fieber', 's')}<span>${PS.REGELN.essen.schwer}</span></p>` : '') +
    (S.einst.ziel && b
      ? `<p class="bonus">${sym('berg', 's')}<span>${fmt(b)} kcal mehr durch ${esc(l.map(a => AK.ARTEN[a.art][0]).join(', '))}</span></p>`
      : '')
  );
};
export function serien(h) {
  sollMerken(h);
  // Schon ein Tag Urlaub, Krankheit oder Pause schützt die ganze Woche. Die Flamme wächst dann nicht, geht aber auch nicht aus.
  const frei = m => PS.freieTage(S.pausen, m, L.plus(m, 6)) > 0;
  return {
    essen: AK.essenSerie(
      d => !!S.f.get(d)?.length,
      h,
      d => !!PS.am(S.pausen, d)
    ),
    training: AK.trainingSerie(alleW(), S.soll, h, S.akt, frei),
  };
}
const flamme = (n, e, m, text, k = '') =>
  `<div class="serie ${n ? 'an' : ''} ${n > 99 ? 'lang' : ''} ${k}">${n ? B.flamme() : sym('flamme')}<div><b><i>${fmt(n)}</i> ${n === 1 ? e : m}</b><small>${text}</small></div></div>`;
// Was zu einer Flamme dasteht: Zahl, Wort, Satz und ob heute noch etwas offen ist
function flammeStand(art, h = iso()) {
  const n = serien(h)[art];
  if (art === 'training')
    return { n, e: 'Training', m: 'Trainings', text: !n ? 'Das nächste zählt sofort' : n > 1 ? 'am&nbsp;Stück geschafft' : 'geschafft' };
  const pz = PS.am(S.pausen, h),
    offen = !S.f.get(h)?.length && !pz;
  return {
    n,
    offen,
    e: n ? 'Tag Essen' : 'Tag',
    m: n ? 'Tage Essen' : 'Tage',
    text: !n
      ? pz
        ? 'Essen eingetragen'
        : 'Trag heute Essen ein'
      : offen
        ? 'heute noch offen'
        : n > 1
          ? 'am&nbsp;Stück eingetragen'
          : 'eingetragen',
  };
}
// Die kleine Flamme oben neben den Einstellungen: Training auf „Heute“, Essen auf „Essen“. Antippen erklärt sie.
// Ausgeblendet wird trotzdem weiter gezählt. Unter 16 gibt es fürs Eintragen von Essen keine Serie.
export function flammeOben(art) {
  if (S.einst.flammen === false || (jugend() === 2 && art === 'essen')) return '';
  const { n, e, m, offen } = flammeStand(art);
  return `<button class="floben serie ${art} ${n ? 'an' : ''}" data-a="blatt" data-w="flamme" data-id="${art}" aria-label="Flamme: ${fmt(n)} ${n === 1 ? e : m} am Stück${offen ? ', heute noch offen' : ''}">${n ? B.flamme() : sym('flamme')}<b>${fmt(n)}</b>${offen ? '<i></i>' : ''}</button>`;
}
const FLAMMEREGEL = {
  training:
    'Jedes fertige Training zählt. Die Flamme geht erst aus, wenn du in einer Woche weniger trainierst als geplant. Urlaub, Krankheit und Pause schützen sie.',
  essen:
    'Jeder Tag zählt, an dem du Essen einträgst, auch wenn es mehr war als dein Ziel. Urlaub, Krankheit und Pause schützen die Flamme.',
};
BL.flamme = ({ id }) => {
  const art = id === 'essen' ? 'essen' : 'training',
    { n, e, m, text } = flammeStand(art);
  return {
    t: art === 'essen' ? 'Deine Essensflamme' : 'Deine Trainingsflamme',
    r: `${flamme(n, e, m, text, `neu ${art}`)}<p class="leise">${FLAMMEREGEL[art]}</p>`,
    f: '<button class="knopf zwei" data-a="zu">Schließen</button>',
  };
};
// Nach dem Beenden steht oben im Blatt einmal die neue Zahl, wenn das Training die Flamme größer gemacht hat
export function flammeNeu(p = V.blatt.at(-1)) {
  if (V.flamme != null) {
    const n = serien(iso()).training;
    p.flamme = n > V.flamme ? n : 0;
    V.flamme = null;
  }
  return p.flamme && S.einst.flammen !== false
    ? flamme(p.flamme, 'Training', 'Trainings', p.flamme > 1 ? 'am Stück geschafft' : 'geschafft, deine Flamme brennt', 'neu')
    : '';
}
export const fehltWas = d => K.zaehltNicht(S.halb, d, tagesSumme(d).kcal);

/* ---------- Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren ---------- */
export const richtAm = d =>
  NW.richtwerte({
    kcal: ohneKcal()
      ? K.formel(persVoll({ ...S.einst.person, kg: kgJetzt() }))
      : d
        ? zielAm(d)?.kcal
        : (l => (S.einst.ziel && l.length ? l.reduce((a, t) => a + zielAm(t).kcal, 0) / l.length : S.einst.ziel?.kcal))(essenTage()),
    alter: S.einst.person?.alter,
    g: S.einst.person?.g,
  });
// Die Lebensmittelliste lädt beim Start von selbst. Ist sie noch unterwegs, kommen fehlende Werte nach.
export const mitListe = (id, f) => {
  if (!BLS.size)
    laden?.then(() => {
      const o = $(`#${id}`);
      if (o && BLS.size) o.innerHTML = f();
    });
  return `<div id="${id}">${f()}</div>`;
};
// Die letzten 14 Tage mit Essen. Heute zählt erst mit, wenn es sonst nichts gibt.
export const essenTage = () => {
  const h = iso(),
    da = Array.from({ length: 14 }, (_, i) => L.plus(h, i - 13)).filter(d => tagesSumme(d).kcal > 0),
    voll = da.filter(d => d !== h);
  return voll.length ? voll : da;
};
export function naehrSchnitt() {
  const s = NW.schnitt(essenTage().map(tagesSumme));
  return `<h3 style="margin-top:24px">Weitere Nährwerte im Schnitt</h3>${
    L.MEHR.some(k => !s.ohne[k])
      ? `${NW.felder(s, richtAm(''))}<p class="leise klein" style="margin-top:14px">Es zählen nur Tage, an denen fast alle Angaben da sind.</p>`
      : '<p class="leise" style="margin-top:8px">Für Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren braucht die App drei Tage, an denen fast alle Angaben da sind.</p>'
  }`;
}
export const essW = (d, h) => {
  const o = ohneKcal();
  return L.essWoche(
    d,
    h,
    t => (S.f.get(t)?.length ? (o ? 1 : tagesSumme(t).kcal) : null),
    t => (o ? 0 : zielAm(t)?.kcal)
  );
};
export const blsName = c => HAEUFIG.find(h => h.c === c)?.n || BLS.get(c)?.n || c;

/* Ein Lebensmittel für Liste, Menge und Eintrag */
export const quelle = x => (x.c ? 'bls' : x.code && !x.eigen ? 'off' : 'eigen'),
  schluessel = x => (x.c ? `b${x.c}` : x.eigen ? `e${x.id}` : `o${x.code}`);

/* ---------- Wunschgewicht in Etappen ---------- */
// Unter 18 gibt es das nicht. Ausschalten geht im Blatt, von selbst angeboten wird es bei Untergewicht nicht.
export const etAn = () => S.einst.etappen !== false && !(S.einst.person?.alter < ET.AB) && !baby(),
  etAnbieten = () => {
    const p = S.einst.person || {},
      kg = kgJetzt();
    return kg > 0 && !(p.cm > 120 && kg < ET.grenzen(p).unten);
  };
export const etPhase = () => (S.einst.ziel ? S.einst.modus : null),
  etMass = () => ['reko', 'halten'].includes(etPhase());
// Was die Waage bei Krankheit zeigt, zählt für keine Etappe
export const kgEt = () => (S.pausen.some(p => p.art === 'krank') ? S.kg.filter(x => !PS.krank(S.pausen, x.d)) : S.kg);
// Für die Empfehlung: das Wunschgewicht und ob es geschafft ist. Mehr als 2 kg zurück zählt nicht mehr als geschafft.
export const etWunsch = () => {
  if (!etAn() || !S.etappe) return {};
  const s = ET.stand(S.etappe, kgEt(), iso());
  return { wunsch: S.etappe.ziel, geschafft: s.fertig && -s.r * s.weg <= 2 ? s.r : 0 };
};
// Der gelernte Verbrauch ist der Start. Ändern sich Schritte oder Trainings, wandert er um den Unterschied mit.
export function startKcal(p) {
  const f = K.formel(persVoll(p)),
    a = S.einst.person;
  if (!S.verb?.kcal) return f;
  const vorher =
    a?.schritte && p?.schritte ? K.formel(persVoll({ ...p, schritte: a.schritte, sport: a.sport, hart: a.hart, baby: a.baby })) : null;
  return S.verb.kcal + (f && vorher ? f - vorher : L.babyPlus(p) - L.babyPlus(a));
}

export const tellerSumme = s =>
  [
    ['kcal', s.kcal],
    ['Eiweiß', s.e],
    ['Kohlenhydrate', s.k],
    ['Fett', s.f],
  ]
    .slice(ohneKcal() ? 1 : 0)
    .map(([t, v]) => `<div${breitJung(t)}>${fmt(v)}<small>${t}</small></div>`)
    .join('') + NW.zeile(s);

let laden;
export function essenLaden() {
  return (laden ||= fetch('lebensmittel.json')
    .then(r => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(({ l }) => {
      const x = L.ausBls(l);
      blsSetzen(new Map(x.map(y => [y.c, y])));
    })
    .catch(e => {
      laden = null;
      console.error(e);
      toast('Die Lebensmittelliste konnte nicht geladen werden.');
    }));
}

/* ==================== Eigene Angaben prüfen ==================== */
// Angaben vom ersten Start: alles freiwillig, aber wenn, dann mögliche Werte
export const ICH = { alter: [10, 100, 'dein Alter in Jahren'], cm: [120, 230, 'deine Größe in cm'], kg: [25, 300, 'dein Gewicht in kg'] },
  ichFalsch = () => Object.entries(ICH).find(([k, [a, b]]) => V.pl?.ich?.[k] != null && !(V.pl.ich[k] >= a && V.pl.ich[k] <= b));
// Mann oder Frau muss sein, wenn es weitergeht: Davon hängen Kalorien, Körperfett und Figur ab
export const ichOk = r => {
  const f = ichFalsch(),
    g = V.frisch && !V.pl.schritt && r > 0 && !V.pl.ich.g;
  if (f) toast(`Prüf ${f[1][2]}.`);
  else if (g) toast('Tippe oben noch an, ob Mann oder Frau.');
  return !f && !g;
};

export const supplJung = () => S.einst.person?.alter > 0 && S.einst.person.alter < 18;
