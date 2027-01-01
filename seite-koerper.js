// Gewicht, Körperfett, Aktivitäten und Etappen auf dem Weg zum Wunschgewicht
import * as L from './logik.js';
import { GRUPPEN, ARTEN } from './uebungen.js';
import * as B from './bild.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as ET from './etappen.js';
import * as AK from './aktiv.js';
import * as BF from './befinden.js';
import * as PS from './pause.js';
import { iso, fmt, zahl, $, $$, esc, neuId, sym, mehrzahl, S, V, BL, A, I, W, H } from './zustand.js';
import {
  orteAn,
  ortJetzt,
  ortHeisst,
  ortW,
  U,
  sichere,
  sichereF,
  toast,
  frage,
  kgJetzt,
  jugend,
  ohneKcal,
  alterAnwenden,
} from './daten.js';
import { segment, chip, feld, zahlfeld, ohneRir, satzText, baby, fbild, liste, zeileKnopf } from './bausteine.js';
import { phaseAm, reserveText, phaseFuer, modusAm, startTag } from './vorschlag.js';
import { kgAm, kfaJetzt, abgelehnt, empfehlung, aktAm, gut, bonus, etAn, etAnbieten, etPhase, etMass, kgEt, ICH } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen, hinweisWeg } from './zeichnen.js';

/* ==================== Körperfett ==================== */
// Stufen zum Auswählen, mit einem Vorschlag aus den letzten Werten oder aus Größe, Gewicht und Alter
const kfasDa = k => k.alter > 0 && k.cm > 120 && k.kg > 25;
function kfaListe() {
  const k = V.kfas;
  if (!kfasDa(k)) return '<p class="leise">Trag zuerst Alter, Größe und Gewicht ein. Daraus macht die App dir einen Vorschlag.</p>';
  if (k.alter < 18)
    return '<p>Unter 18 sagt der Körperfettanteil wenig aus, weil sich dein Körper noch verändert. Die App plant darum ohne diesen Wert.</p>';
  const alt = kfaJetzt(),
    frisch = alt && alt.tage <= 365,
    vor = frisch ? alt.v : K.kfaFormel(k),
    l = K.KFASTUFEN[k.g === 'w' ? 'w' : 'm'],
    von = l[0][0],
    bis = l.at(-1)[1],
    rein = x => Math.min(bis, Math.max(von, Math.round(x))),
    n = K.kfaNormal(k.g, k.alter),
    ort = x => ((x - von) / (bis - von)) * 100,
    i0 = K.kfaStufe(k.g, vor);
  k.vor = rein(vor);
  k.wert = rein(k.wert ?? vor);
  return `<div class="menschplatz"><p class="leise">Figur wird geladen …</p></div>${segment('mensch-seite', k.seite || 0, [
    [0, 'Vorn'],
    [1, 'Seite'],
    [2, 'Rücken'],
  ])}
    <div class="kfawert"><output class="gross"></output><span class="leise"></span><button class="knopf zwei kl" data-a="kfas-vor">Vorschlag ${k.vor} %</button></div><p class="kfatext"></p>
    <input class="kfaregler" type="range" min="${von}" max="${bis}" step="1" value="${k.wert}" data-i="kfaregler" aria-label="Körperfett in Prozent"><div class="kfaskala" aria-hidden="true"><b style="left:${ort(n[0])}%;width:${ort(n[1]) - ort(n[0])}%"></b>${[
      ...new Set([von, ...[10, 15, 20, 25, 30, 35, 40, 45].filter(x => x > von + 2 && x < bis - 2), bis]),
    ]
      .map(x => `<i style="left:${ort(x)}%">${x}</i>`)
      .join('')}</div>
    <p class="leise klein"><i class="strich"></i>Normaler Bereich in deinem Alter: ${n[0]} bis ${n[1]} %</p>
    <p style="margin-top:16px">Nach ${
      frisch ? 'deinen letzten Werten und deinem Gewicht' : 'Größe, Gewicht und Alter'
    } liegst du etwa bei <b>${Math.round(vor)} %</b>.${frisch ? '' : ' Mit viel Muskeln ist es eher weniger.'}</p><p class="leise" style="margin-top:6px">Schau morgens in den Spiegel, ohne anzuspannen, und schieb den Regler, bis es am besten passt.</p>
    <details class="kfabereiche"><summary>Alle Bereiche als Liste</summary>${l
      .map(
        ([a, b, t], i) =>
          `<button class="wahl" data-a="kfas-wahl" data-w="${i}" aria-pressed="false"><span><b>${a} bis ${b} %</b><small>${t}</small></span>${i === i0 ? '<i class="marke fok">Vorschlag</i>' : ''}</button>`
      )
      .join('')}</details>
    <p class="leise klein" style="margin-top:14px">Das ist grob geschätzt, vier Punkte daneben sind normal. Schätz immer gleich, dann stimmt die Richtung.</p>`;
}
// Regler, Text, Liste und Figur auf den gewählten Wert bringen, ohne das Blatt neu zu bauen
function kfaZeigen() {
  const o = $('#kfaliste'),
    r = $('.kfaregler', o),
    k = V.kfas;
  if (!r) return;
  const i = K.kfaStufe(k.g, k.wert),
    [a, b, t] = K.KFASTUFEN[k.g === 'w' ? 'w' : 'm'][i];
  $('.kfawert output', o).textContent = `${k.wert} %`;
  $('.kfawert .leise', o).textContent = `${a} bis ${b} %`;
  $('.kfatext', o).textContent = t + (t.endsWith('.') ? '' : '.');
  r.value = k.wert;
  r.style.setProperty('--w', `${((k.wert - r.min) / (r.max - r.min)) * 100}%`);
  r.setAttribute('aria-valuetext', `${k.wert} Prozent, ${t}`);
  $$('[data-a=kfas-wahl]').forEach((x, j) => x.setAttribute('aria-pressed', j === i));
  $('[data-a=kfas-vor]', o).hidden = k.wert === k.vor;
  if (mensch) {
    mensch.el.setAttribute('aria-label', `Figur: ${k.g === 'w' ? 'Frau' : 'Mann'} mit ${k.wert} Prozent Körperfett`);
    mensch.f?.wert(k.wert);
  }
}
let menschModul,
  mensch = null;
const menschen = () =>
    (menschModul ||= import('./mensch.js').catch(e => {
      menschModul = null;
      throw e;
    })),
  menschWeg = () => {
    mensch?.f?.ende();
    mensch = null;
  },
  SEITEN = [0, 1.2, Math.PI];
// Die Figur bleibt beim Neuzeichnen des Blatts bestehen, nur ein anderes Geschlecht lädt neu. Beim Schließen gibt sie den Speicher frei.
async function menschZeigen() {
  const o = $('#blatt .menschplatz'),
    k = V.kfas;
  if (!o) return;
  const g = k.g === 'w' ? 'w' : 'm';
  if (mensch?.g === g) {
    if (mensch.da) o.replaceChildren(mensch.el);
    else o.append(mensch.el);
    return;
  }
  menschWeg();
  const x = (mensch = { g, el: document.createElement('canvas') });
  x.el.setAttribute('role', 'img');
  o.append(x.el);
  x.el.addEventListener('gedreht', () => {
    const w = x.f.winkel(),
      i = SEITEN.findIndex(y => Math.abs(Math.atan2(Math.sin(w - y), Math.cos(w - y))) < 0.25);
    $$('[data-a=mensch-seite]').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  });
  try {
    const M = await menschen();
    if (mensch !== x) return;
    if (!M.geht() || !(x.f = M.figur(x.el))) throw new Error('kein WebGL 2');
    await x.f.person(g, k.wert);
    if (mensch !== x) return;
    x.da = true;
    x.f.seite(SEITEN[k.seite || 0]);
    $('#blatt .menschplatz')?.replaceChildren(x.el);
    kfaZeigen();
  } catch (e) {
    console.warn(e);
    if (mensch !== x) return;
    const p = $('#blatt .menschplatz');
    if (p) {
      p.classList.add('ohne');
      p.innerHTML = '<p class="leise">Die Figur lässt sich hier nicht zeigen. Wähl nach der Beschreibung.</p>';
      $('.kfabereiche').open = true;
    }
  }
}
export const kfaKnopf = (w, x = '') =>
    S.einst.person?.alter < 18 || baby()
      ? ''
      : `<button class="knopf zwei kl auto" ${x} data-a="kfas-auf" data-w="${w}">Körperfett schätzen</button>`,
  kfaFehlt = () => S.einst.person?.alter >= 18 && !baby() && (!S.kfa.length || L.abstand(S.kfa.at(-1).d, iso()) > 60);
// Was die Angaben für die Übungen heute bedeuten
function formWirkung(ueb) {
  const ph = phaseAm(iso()),
    f = V.form,
    l = ueb
      .map(e => {
        const u = U(e.id),
          p = phaseFuer(iso(), u);
        return { n: u.name, r: BF.anpassen(p, u, f), s: e.s, rir: p.rir };
      })
      .filter(x => x.r.rir !== x.rir || (x.r.weg && x.s > 2)),
    stark = Object.values(f.k).some(x => x >= 9);
  const g = new Map();
  for (const x of l) {
    const t = `${x.r.rir === x.rir ? '' : `${x.r.rir} statt ${x.rir} in Reserve`}${
      x.r.weg && x.s > 2 ? `${x.r.rir === x.rir ? 'Ein' : ', ein'} Satz weniger` : ''
    }`;
    g.set(t, [...(g.get(t) || []), x.n]);
  }
  return `<section class="tafel">${
    ph.art === 'deload'
      ? '<p>Diese Woche ist Deload, das Training ist schon leicht.</p>'
      : ph.art === 'einstieg' && !l.length
        ? '<p>Du steigst gerade sanft wieder ein, das Training ist schon angepasst.</p>'
        : l.length
          ? [...g]
              .map(
                ([t, n]) =>
                  `<p><b>${t}</b><br><span class="leise">${esc(
                    n.length === ueb.length && n.length > 2 ? 'Bei allen Übungen' : n.join(', ')
                  )}</span></p>`
              )
              .join('')
          : `<p>Training wie geplant, ${reserveText(ph.rir).replace(' lassen', '').replace('Keine', 'keine')}.</p>`
  }${
    stark
      ? '<p class="leise klein">Bei so starkem Muskelkater ist ein Tag Pause oft besser. Sticht es in Gelenk oder Sehne, lass die Übung weg.</p>'
      : ''
  }</section>`;
}
const aktRechnen = a => {
  if (ohneKcal()) return '';
  const kg = kgJetzt() || 70,
    k = a.hand > 0 ? a.hand : a.min > 0 ? AK.verbrannt({ ...a, kg }) : 0,
    q = AK.quote(modusAm(a.d), S.einst.person?.alter),
    l = aktAm(a.d),
    b = gut([...l, { kcal: k, q }], a.d) - gut(l, a.d),
    mehr = b > k * q + 10;
  return k
    ? `<section class="tafel"><p><span class="gross">${fmt(k)}</span> <span class="leise">kcal zusätzlich verbrannt</span></p>${
        S.einst.ziel
          ? `<p style="margin-top:6px"><b>${fmt(b)} kcal</b> davon kannst du an dem Tag mehr essen, das sind ${mehr ? Math.round((b / k) * 100) : q * 100} %.${
              mehr ? ' Das ist mehr als sonst, damit nach so viel Sport genug Energie für deinen Körper übrig bleibt.' : ''
            }</p>`
          : ''
      }<p class="leise klein" style="margin-top:8px">${
        jugend()
          ? 'Unter 18 zählt alles, denn dein Körper wächst noch.'
          : 'Nicht alles, weil Uhren und Formeln oft danebenliegen und der Körper einen Teil an anderer Stelle wieder spart.'
      }${kgJetzt() ? '' : ' Dein Gewicht fehlt noch, darum rechnet die App mit 70 kg.'}</p></section>`
    : '';
};

/* ---------- Wunschgewicht in Etappen ---------- */
// Nimmt jemand schnell ab, sagt die App das einmal ruhig. Wer gerade krank war, bekommt den Satz nicht.
const schnellSatz = h =>
  !ET.zuSchnell(S.kg, h) || S.pausen.some(p => p.art === 'krank' && p.von <= h && (p.bis || h) >= L.plus(h, -21))
    ? ''
    : ET.schnellText({
        jung: S.einst.person?.alter < 18,
        gewollt: S.einst.ziel ? S.einst.modus === 'abnehmen' : !!S.etappe && S.etappe.ziel < S.etappe.start,
        check: S.einst.ziel && S.einst.auto !== false,
      });
function etLage(h = iso()) {
  const p = S.einst.person || {},
    e = S.etappe;
  if (!e || !(p.alter >= ET.AB && p.cm > 120)) return null;
  const s = ET.stand(e, kgEt(), h),
    g = ET.grenzen(p),
    v = S.einst.ziel ? empfehlung() : null,
    pz = PS.am(S.pausen, h);
  return {
    s,
    ...ET.lage(
      s,
      {
        phase: etPhase(),
        vorschlag: v && v.modus !== S.einst.modus && !abgelehnt(v.modus) ? K.MODI[v.modus].name : '',
        pause: pz ? PS.ARTEN[pz.art].war : '',
        unten: ET.zuLeicht(e.ziel, p) ? Math.ceil(g.unten) : 0,
        leicht: s.m < g.leicht,
        schnell: schnellSatz(h),
      },
      h
    ),
  };
}
const etNb = t => esc(t).replace(/(\d) (kg|%)/g, '$1&nbsp;$2'),
  etWeg = (s, ruht) =>
    B.wegleiste(
      ET.punkte(s),
      s.anteil,
      `${s.da.length ? `Geschafft bis ${fmt(s.da.at(-1).kg, 1)} kg. ` : ''}${
        s.fertig ? '' : `Als Nächstes ${fmt(ET.vorne(s)[0], 1)} kg, Wunschgewicht ${fmt(s.offen.at(-1), 1)} kg.`
      }`,
      ruht
    );
const etTitel = ({ s, art }, kurz) =>
  art === 'zuleicht'
    ? 'Bitte anpassen'
    : s.fertig
      ? kurz
        ? 'Erreicht'
        : 'Wunschgewicht erreicht'
      : s.heute.length
        ? `Etappe geschafft: ${fmt(s.heute.at(-1).kg, 1)} kg`
        : `Etappe ${s.nr}${s.von > 12 ? '' : ` von ${s.von}`}`;
const etBild = (x, kurz) =>
  `<b class="ettitel${x.s.heute.length ? ' neu' : ''}">${x.s.heute.length ? sym('stern', 's') : ''}${etTitel(x, kurz)}</b>${
    ['zuleicht', 'leicht'].includes(x.art) ? '' : etWeg(x.s, x.ruht)
  }<span class="etsatz">${etNb(x.text)}${
    kurz && ['laeuft', 'heute', 'hinten', 'fast'].includes(x.art) ? etNb(` ${ET.dazu(S.etappe.ziel, x.s.r > 0, S.einst.person)}`) : ''
  }</span>`;
// Beim Wiegen einmal eine kurze Freude, aber nicht, wenn die Etappen gerade warten
const etappenZahl = () => (etAn() && S.etappe ? (etLage()?.s.da.length ?? -1) : -1),
  etappenFreude = vorher => {
    const x = vorher < 0 ? null : etLage();
    return x && !['leicht', 'zuleicht', 'phase'].includes(x.art) && !PS.krank(S.pausen, iso()) ? ET.freude(vorher, x.s) : '';
  };
// In der Gewichtskarte steht der Weg nur, solange er läuft. Wartet er, steht das im Verlauf.
export function etappeKurz(h) {
  if (!etAn() || !S.etappe) return '';
  const x = etLage(h);
  return !x || x.ruht || (x.s.fertig && L.abstand(x.s.am, h) > 14)
    ? ''
    : `<button class="etkurz" data-a="etappe-auf">${etBild(x)}</button>`;
}
// Das Angebot steht klein unter den Kacheln, bis einmal ein Wunschgewicht da war oder jemand das Kreuz tippt. Danach gibt es das im Verlauf und in den Einstellungen.
export const etAngebot = () =>
  S.etappe || S.einst.weg.etappe || !etAn() || !etAnbieten() || etMass()
    ? ''
    : `<div class="etstill"><button data-a="etappe-auf">${sym('fahne', 's')}Wunschgewicht eintragen</button><button class="rund" data-a="weglassen" data-w="etappe" aria-label="Wunschgewicht nicht mehr anbieten">${sym('kreuz', 's')}</button></div>`;
export function etappenTafel() {
  const h = iso(),
    x = etAn() ? etLage(h) : null,
    schnell = x?.art !== 'schnell' && schnellSatz(h),
    knopf = (a, t, z = 'zwei') => `<button class="knopf ${z} kl auto" ${a}>${t}</button>`,
    kraft = etMass() ? knopf('data-a="verlaufteil" data-w="kraft"', 'Kraft ansehen') : '',
    huelle = t => `<section class="tafel etappe">${t}</section>`;
  const extra = schnell ? `<div class="hinweis" style="margin:4px 0 14px">${etNb(schnell)}</div>` : '';
  if (!etAn() || (!S.etappe && !etAnbieten())) return extra;
  if (!S.etappe)
    return (
      extra +
      huelle(
        `<h2>Wunschgewicht</h2><p class="leise">${
          etMass() ? ET.PHASENSATZ[etPhase()] : 'Such dir ein Gewicht aus. Die App teilt den Weg dorthin in kleine Etappen.'
        }</p><div class="knopfreihe">${kraft}${knopf(
          'data-a="etappe-auf"',
          etMass() ? 'Trotzdem eintragen' : 'Eintragen',
          etMass() ? 'leer' : ''
        )}</div>`
      )
    );
  if (!x)
    return (
      extra +
      huelle(
        `<h2>Wunschgewicht</h2><p class="leise">Für deine Etappen fehlen Alter und Größe.</p><div class="knopfreihe">${knopf('data-a="etappe-auf"', 'Eintragen', '')}</div>`
      )
    );
  const halten =
    x.s.fertig && etPhase() && etPhase() !== 'halten' && ET.passt(x.s.r, etPhase())
      ? knopf('data-a="modus" data-w="halten"', 'Zu Halten wechseln', '')
      : '';
  return (
    extra +
    huelle(
      `<div class="zeile"><h2>Wunschgewicht</h2><span class="marke">${fmt(S.etappe.ziel, 1)} kg</span></div>${etBild(x, true)}<div class="knopfreihe">${halten}${kraft}${knopf(
        'data-a="etappe-auf"',
        x.s.fertig ? 'Neues Wunschgewicht' : 'Ansehen und ändern'
      )}</div>`
    )
  );
}
// Das Blatt: V.et = { ziel, alter, cm, kg, fehlt }. fehlt sind die Angaben, ohne die es nicht geht.
const etPerson = () => {
  const p = S.einst.person || {},
    v = V.et,
    f = v.fehlt;
  return { alter: f.alter ? v.alter : p.alter, cm: f.cm ? v.cm : p.cm, kg: f.kg ? v.kg : kgJetzt(), g: p.g };
};
export const etJung = () => {
  const a = etPerson().alter;
  return a >= ICH.alter[0] && a < ET.AB;
};
const etFalsch = p => Object.entries(ICH).find(([k, [a, b]]) => !(p[k] >= a && p[k] <= b) || (k === 'cm' && p[k] <= 120));
export function etVorschau() {
  const p = etPerson(),
    { ziel } = V.et,
    h = iso(),
    kasten = t => `<div class="hinweis">${etNb(t)}</div>`;
  if (etJung())
    return kasten(
      'Unter 18 gibt es hier kein Wunschgewicht, denn dein Körper wächst noch. Iss dich satt und werde stärker, das zählt jetzt.'
    );
  if (etFalsch(p))
    return `<p class="leise klein">${V.et.fehlt.alter ? 'Etappen gibt es ab 18. ' : ''}Trag erst ${etFalsch(p)[1][2]} ein.</p>`;
  if (!(ziel > 0))
    return `<p class="leise klein">Zu ${fmt(p.cm)} cm passen ${fmt(Math.ceil(ET.grenzen(p).unten))} bis ${K.zielgewicht(p).normBis} kg. Mit Krafttraining sind es eher ${K.zielgewicht(p).von} bis ${K.zielgewicht(p).bis} kg.</p>`;
  if (S.etappe?.ziel === ziel) return '';
  const u = ET.pruefeZiel(ziel, p);
  if (u.nein) return kasten(u.nein);
  const s = ET.stand(ET.setze(S.etappe, ziel, { m: p.kg, gewichte: kgEt(), heute: h }), V.et.fehlt.kg ? [] : kgEt(), h),
    n = s.offen.length,
    satz = etMass() || etLage()?.art === 'phase' || ET.passt(s.r, etPhase()) ? '' : ET.PHASENSATZ[etPhase()];
  return `<section class="tafel etappe"><b class="ettitel">${
    n > 12 ? 'Kleine Etappen' : `${s.da.length ? 'Noch ' : ''}${mehrzahl(n, 'Etappe', 'Etappen')}`
  }</b>${etWeg(s)}<span class="etsatz">${etNb(
    `${
      n > 1 ? `Die ${s.da.length ? 'nächste' : 'erste'} geht bis ${fmt(s.naechste, 1)} kg.` : 'Der Weg ist kurz, eine Etappe reicht.'
    }${u.dazu ? ` ${u.dazu}` : ''}`
  )}</span></section>${satz ? kasten(satz) : ''}`;
}
function etListe({ s, art, ruht }) {
  const z = (art, bild, kg, t) => `<li class="r ${art}">${bild}<span class="t">${fmt(kg, 1)} kg${t ? `<span>${t}</span>` : ''}</span></li>`,
    da = s.da.slice(-12),
    o = art === 'leicht' ? [] : ET.vorne(s),
    viel = o.length > 5;
  if (!da.length && !o.length) return '';
  return `<section class="block"><h2>Deine Etappen</h2><ul class="liste etliste">${da
    .map(x => z('da', sym('haken'), x.kg, x.d === iso() ? 'heute geschafft' : `geschafft ${ET.datum(x.d, iso())}`))
    .join('')}${o
    .map((kg, i) =>
      viel && i > 2 && i < o.length - 1
        ? i === 3
          ? `<li class="r"><i></i><span class="t leise">${mehrzahl(o.length - 4, 'weitere Etappe', 'weitere Etappen')}</span></li>`
          : ''
        : z(
            i ? '' : 'jetzt',
            i === o.length - 1 ? sym('fahne') : '<i></i>',
            kg,
            i === o.length - 1 && i
              ? 'dein Wunschgewicht'
              : i
                ? ''
                : ruht
                  ? 'wartet'
                  : s.fast
                    ? 'fast geschafft'
                    : `${s.klein != null ? 'nächster kleiner Schritt, ' : ''}noch ${fmt(Math.abs(s.m - kg), 1)} kg im Mittel`
          )
    )
    .join('')}</ul>
    ${
      s.hinten > 2 || (s.fertig && Math.abs(s.weg) > 2)
        ? '<button class="knopf zwei" style="margin-top:12px" data-a="etappe-neu">Ab heute neu einteilen</button>'
        : ''
    }</section>`;
}

/* ==================== Blätter ==================== */
Object.assign(BL, {
  form(p) {
    const f = V.form,
      ueb = p.laeuft ? S.aktiv.ueb : startTag(p.id).ueb,
      alle = BF.muskeln(ueb, U),
      zeig = p.alle ? alle : alle.filter((k, i) => i < 3 || f.k[k] > 0);
    return {
      t: 'Wie geht’s dir heute?',
      r: `<div class="befinden" role="group" aria-label="Wie fühlst du dich?">${BF.STUFEN.map(
        (s, i) => `<button data-a="form-b" data-w="${i}" aria-pressed="${f.b === i}"><i style="--h:${i + 1}"></i>${s.n}</button>`
      ).join('')}</div>
      ${f.b === 0 ? '<p class="leise klein" style="margin-top:12px">Bist du krank oder hast Fieber, lass das Training heute ausfallen.</p>' : ''}
      <section class="block"><h2>Muskelkater</h2><p class="leise klein" style="margin:2px 0 6px">0 ist keiner, 10 ist so stark, dass jede Bewegung wehtut.</p>${zeig
        .map(
          k =>
            `<label class="kater"><span>${BF.TEIL[k][0]}</span><input type="range" min="0" max="10" step="1" value="${f.k[k] || 0}" data-i="kater" data-k="${k}"><output>${f.k[k] || 0}</output></label>`
        )
        .join('')}${
        zeig.length < alle.length ? '<button class="knopf leer kl auto" data-a="form-mehr">Weitere Muskeln</button>' : ''
      }</section>
      <div id="formwirkung">${formWirkung(ueb)}</div>`,
      f: `<button class="knopf" data-a="form-ok">${p.laeuft ? 'Übernehmen' : 'Training starten'}</button>`,
    };
  },
  aktiv() {
    const a = (V.akt ||= { d: iso(), art: S.akt.at(-1)?.art || 'laufen', stufe: 1, min: 60 }),
      b = aktRechnen(a);
    return {
      t: 'Aktivität eintragen',
      r: `<div class="stapel"><div class="feld"><span>Was hast du gemacht?</span><div class="chips um">${Object.entries(AK.ARTEN)
        .map(([k, [t]]) => chip('aktwert', k, t, a.art === k, 'data-k="art"'))
        .join('')}</div></div>
      <div class="feld"><span>Wie anstrengend?</span><div class="chips um">${AK.STUFEN.map((t, i) =>
        chip('aktwert', i, t, a.stufe === i, 'data-k="stufe"')
      ).join('')}</div></div>
      <div class="paar">${zahlfeld('Minuten in Bewegung', 'aktmin', a.min)}${feld('Tag', 'aktd', a.d, `type="date" max="${iso()}"`)}</div>
      ${
        ohneKcal() ? '' : zahlfeld('Aktive kcal von Uhr oder Handy', 'aktkcal', a.hand, 'placeholder="wenn bekannt"')
      }</div><div id="aktinfo" style="margin-top:16px">${b}</div>
      <p class="leise klein" style="margin-top:14px">Zähl nur die Zeit, in der du dich bewegst, beim Skifahren also ohne Lift und Pause. Dein Krafttraining und deine üblichen Schritte sind schon eingerechnet.</p>`,
      f: '<button class="knopf" data-a="akt-ok">Eintragen</button>',
    };
  },
  gewichte() {
    const ids = [...new Set(S.plan.tage.flatMap(t => t.ueb.map(p => p.id)))].filter(id => !ohneRir(U(id)) && !U(id).ohne);
    const wo =
      orteAn() && !S.aktiv
        ? segment(
            'ort-sicht',
            ortJetzt(),
            S.einst.orte.l.map(x => [x.id, esc(ortHeisst(x.id))])
          )
        : '';
    return {
      t: 'Gewichte der Geräte',
      r: !ids.length
        ? '<p class="leise">Dein Plan kommt ohne Gewichte aus.</p>'
        : `${wo}<p class="leise" style="margin-bottom:8px">Schau beim nächsten Mal auf den Gewichtsblock: Wie groß sind die Schritte, und wo ist Schluss? Leere Felder schätzt die App. Mehr Einstellungen gibt es, wenn du auf das Gerät tippst.</p><ul class="liste">${ids
            .map(id => {
              const u = U(id),
                g = S.gew[id] || {};
              return `<li style="padding:12px 0"><button class="zeile" style="width:100%;min-height:54px" data-a="geraet" data-id="${id}"><span>${esc(u.name)}<br><small class="leise">${(x =>
                x
                  ? `zuletzt ${satzText(u, x.saetze.at(-1))}`
                  : g.start
                    ? `Start mit ${fmt(g.start, 2)} kg`
                    : `${GRUPPEN[u.gruppe]}, ${ARTEN[u.art].kg}`)(
                L.letztes(ortW(id), id)
              )}</small></span>${fbild(id)}</button><div class="paar drei" style="margin-top:8px">${zahlfeld(
                'Kleinstes',
                'gew',
                g.min,
                `data-id="${id}" data-k="min" placeholder="${fmt(T.gewichte(u, { schritt: g.schritt }).min, 2)}" aria-label="Kleinstes Gewicht, ${esc(u.name)}"`
              )}${zahlfeld(
                'Höchstes',
                'gew',
                g.max,
                `data-id="${id}" data-k="max" placeholder="offen" aria-label="Höchstes Gewicht, ${esc(u.name)}"`
              )}${zahlfeld(
                'Schritt',
                'gew',
                g.schritt,
                `data-id="${id}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}" aria-label="Schritt in kg, ${esc(u.name)}"`
              )}</div></li>`;
            })
            .join('')}</ul>`,
    };
  },
  // Körperfett grob auswählen. Von Gewicht oder Ziel aus geöffnet landet der Wert dort im Feld, sonst wird er gleich gespeichert.
  kfa() {
    const k = V.kfas,
      jung = k.alter > 0 && k.alter < 18;
    return {
      t: 'Körperfett schätzen',
      r: `${
        k.fehlt
          ? `<div class="stapel" style="margin-bottom:18px">${segment('kfasg', k.g, [
              ['m', 'Mann'],
              ['w', 'Frau'],
            ])}<div class="paar">${zahlfeld('Alter', 'kfasf', k.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'kfasf', k.cm, 'data-k="cm"')}</div>${
              k.ohneKg ? zahlfeld('Gewicht in kg', 'kfasf', k.kg, 'data-k="kg"') : ''
            }</div>`
          : ''
      }<div id="kfaliste">${kfaListe()}</div>`,
      f: jung ? '<button class="knopf zwei" data-a="zu">Schließen</button>' : '<button class="knopf" data-a="kfas-ok">Übernehmen</button>',
      immer: () => {
        menschZeigen();
        kfaZeigen();
      },
    };
  },
  wiegen: () => ({
    t: 'Körpergewicht',
    r: `<div class="stapel">${zahlfeld(
      'Gewicht in kg',
      'kgneu',
      V.kgneu?.kg ?? null,
      `placeholder="${S.kg.length ? fmt(L.glatt(S.kg).at(-1).kg, 1) : 'z. B. 80,5'}"`
    )}<label class="feld"><span>Datum</span><input type="date" data-i="kgdatum" value="${V.kgneu?.d || iso()}" max="${iso()}"></label>${
      jugend()
        ? '<p class="leise klein">Einmal pro Woche reicht völlig. Dass du beim Wachsen schwerer wirst, ist normal.</p>'
        : `${zahlfeld(
            'Körperfett in %, wenn du es weißt',
            'kfaneu',
            V.kgneu?.kfa ?? null,
            S.kfa.length ? `placeholder="zuletzt ${fmt(S.kfa.at(-1).v, 1)}"` : ''
          )}${kfaKnopf('wiegen', 'style="justify-self:start"')}`
    }</div>`,
    f: '<button class="knopf" data-a="kg-ok">Eintragen</button>',
  }),
  etappe() {
    const v = V.et,
      f = v.fehlt,
      x = etLage(),
      jung = etJung(),
      e = S.etappe,
      felder = [
        ['alter', 'Alter'],
        ['cm', 'Größe in cm'],
        ['kg', 'Gewicht heute in kg'],
      ].filter(([k]) => f[k]);
    return {
      t: 'Wunschgewicht',
      r: `${
        x && x.art !== 'laeuft'
          ? `<div class="hinweis" style="margin-bottom:16px">${etNb(x.text)}</div>`
          : !x && etMass()
            ? `<div class="hinweis" style="margin-bottom:16px">${ET.PHASENSATZ[etPhase()]}</div>`
            : ''
      }${
        etMass()
          ? `<div class="knopfreihe" style="margin:0 0 18px"><button class="knopf zwei kl auto" data-a="etappe-kraft">Kraft ansehen</button>${kfaKnopf('')}</div>`
          : ''
      }
      <div class="stapel">${
        felder.length ? `<div class="paar">${felder.map(([k, t]) => zahlfeld(t, 'etwas', v[k], `data-k="${k}"`)).join('')}</div>` : ''
      }${zahlfeld(
        'Wunschgewicht in kg',
        'etziel',
        v.ziel,
        `placeholder="${kgJetzt() ? `jetzt ${fmt(kgJetzt(), 1)}` : ''}"`
      )}<div id="etvor">${etVorschau()}</div></div>
      <div id="etrest" ${jung ? 'hidden' : ''}>${x && x.art !== 'zuleicht' ? etListe(x) : ''}
      <section class="block etinfo"><h2>Gut zu wissen</h2><p>Gezählt wird das Mittel der letzten 7 Tage, nicht ein einzelnes Wiegen. Was geschafft ist, bleibt geschafft.</p><p>Einen Termin gibt es nicht. Dein Kalorienziel ändert sich dadurch nicht, und wann eine andere Phase besser passt, sagt dir die App wie bisher.</p><p>${ET.BELEG}</p><details class="squellen"><summary>Quellen</summary><ul>${ET.QUELLEN.map(
        q => `<li>${q.url ? `<a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a>` : esc(q.titel)}</li>`
      ).join('')}</ul></details>
      ${
        e?.alt.length
          ? `<details class="squellen"><summary>Frühere Etappen</summary><ul>${[...e.alt]
              .reverse()
              .map(y => `<li>${fmt(y.kg, 1)} kg, ${ET.datum(y.d, iso())}</li>`)
              .join('')}</ul></details>`
          : ''
      }</section>
      <label class="schalter"><span>Etappen zeigen<br><small class="leise">${
        etMass() ? 'Im Verlauf, auf der Startseite erst beim Aufbau oder Abnehmen' : 'Auf der Startseite und im Verlauf'
      }</small></span><input type="checkbox" data-i="etappen" ${S.einst.etappen !== false ? 'checked' : ''}></label>${
        e ? '<button class="knopf weg" style="margin-top:10px" data-a="etappe-weg">Wunschgewicht löschen</button>' : ''
      }</div>`,
      f: `<button class="knopf" data-a="etappe-ok">${jung ? 'Schließen' : 'Speichern'}</button>`,
    };
  },
  alt: () => ({
    t: 'Bisherige Daten',
    r: `<p style="margin-bottom:14px">So kommen deine Trainings aus der bisherigen App hierher:</p>${liste([
      zeileKnopf('coach', 'Screenshots mit Claude auslesen', 'Für alte Trainings und Körpergewicht', 'data-w="altdaten"'),
      zeileKnopf('blatt', 'Startgewichte eintragen', 'Schnell: letztes Gewicht je Übung', 'data-w="startwerte"'),
      zeileKnopf('blatt', 'Tabelle einfügen', 'Zeilen mit Datum; Übung; kg; Wiederholungen', 'data-w="einfuegen"'),
    ])}<p class="leise klein" style="margin-top:16px">Du kannst beim Support der alten App auch eine Kopie deiner Daten anfordern. Eine Tabelle daraus lässt sich hier einfügen.</p>`,
  }),
});

export const kfaSetzen = (d, v, s) => {
  S.kfa = [...S.kfa.filter(x => x.d !== d), { d, v, ...(s ? { s: 1 } : {}) }].sort((a, b) => (a.d < b.d ? -1 : 1));
  sichere('kfa');
};
export const gewichtSetzen = (d, kg) => {
  S.kg = [...S.kg.filter(x => x.d !== d), { d, kg }].sort((a, b) => (a.d < b.d ? -1 : 1));
};

/* ==================== Aktionen ==================== */
Object.assign(A, {
  'alt-weg': async ({ id }) => {
    const d = V.etag,
      alt = S.f.get(d) || [];
    S.f.set(
      d,
      alt.filter(x => x.id !== id)
    );
    await sichereF(d);
    zeichne();
    toast('Summe gelöscht', () => {
      S.f.set(d, alt);
      sichereF(d);
      zeichne();
    });
  },
  'kg-ok': async () => {
    const kg = V.kgneu?.kg,
      d = V.kgneu?.d || iso(),
      kfa = V.kgneu?.kfa;
    if (!(kg >= 25 && kg <= 300)) return toast('Trag dein Gewicht in Kilogramm ein.');
    if (kfa && !(kfa >= 3 && kfa <= 60)) return toast('Prüf den Körperfettwert.');
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > iso()) return toast('Wähl ein Datum bis heute.');
    const vor = kgAm(d);
    if (
      vor &&
      Math.abs(kg / vor - 1) > 0.06 &&
      !(await frage('Stimmt das Gewicht?', `Zuletzt waren es ${fmt(vor, 1)} kg, jetzt ${fmt(kg, 1)} kg.`, 'Ja, eintragen'))
    )
      return;
    const et = etappenZahl();
    gewichtSetzen(d, kg);
    sichere('kg');
    if (kfa) kfaSetzen(d, kfa, V.kgneu.kfas);
    zu();
    zeichne();
    toast(etappenFreude(et) || `${fmt(kg, 1)} kg eingetragen`);
  },
  'kg-weg': ({ w }) => {
    const alt = S.kg;
    S.kg = S.kg.filter(x => x.d !== w);
    sichere('kg');
    zeichne();
    toast('Eintrag gelöscht', () => {
      S.kg = alt;
      sichere('kg');
      zeichne();
    });
  },
  /* Wunschgewicht in Etappen */
  'etappe-auf': () => {
    const p = S.einst.person || {},
      z = S.kg.at(-1);
    V.et = { ziel: S.etappe?.ziel ?? null, fehlt: { alter: !(p.alter > 0), cm: !(p.cm > 120), kg: !z || L.abstand(z.d, iso()) > ET.ALT } };
    oeffne('etappe');
  },
  'etappe-ok': () => {
    const p = etPerson(),
      { ziel, fehlt: f } = V.et,
      jung = etJung(),
      falsch = !jung && etFalsch(p);
    if (falsch) return toast(`Prüf ${falsch[1][2]}.`);
    const gleich = S.etappe?.ziel === ziel && !ET.zuLeicht(ziel, p),
      nein = jung || gleich ? '' : ET.pruefeZiel(ziel, p).nein;
    if (nein) return toast(nein);
    const neu = Object.fromEntries(['alter', 'cm'].filter(k => f[k] && p[k] >= ICH[k][0] && p[k] <= ICH[k][1]).map(k => [k, p[k]]));
    if (Object.keys(neu).length) {
      S.einst.person = { ...S.einst.person, ...neu };
      sichere('einst');
      alterAnwenden();
    }
    if (jung) {
      zu();
      zeichne();
      return f.alter && toast('Alter gespeichert');
    }
    if (f.kg) {
      gewichtSetzen(iso(), p.kg);
      sichere('kg');
    }
    if (!gleich) {
      S.etappe = ET.setze(S.etappe, ziel, { m: kgJetzt(), gewichte: kgEt() });
      sichere('etappe');
      hinweisWeg('etappe');
    }
    const s = etLage().s;
    zu();
    zeichne();
    toast(gleich ? 'Gespeichert' : `Deine ${s.da.length ? 'nächste' : 'erste'} Etappe: ${fmt(s.naechste, 1)} kg`);
  },
  'etappe-neu': () => {
    if (V.et.fehlt.kg) return toast('Trag erst dein Gewicht von heute ein und speichere.');
    const alt = S.etappe;
    S.etappe = ET.setze(alt, alt.ziel, { m: kgJetzt(), gewichte: kgEt() });
    sichere('etappe');
    neuzeichnen();
    toast('Neu eingeteilt', () => {
      S.etappe = alt;
      sichere('etappe');
      neuzeichnen();
    });
  },
  'etappe-weg': () => {
    const alt = S.etappe;
    S.etappe = null;
    sichere('etappe');
    hinweisWeg('etappe');
    alleZu();
    zeichne();
    toast('Wunschgewicht gelöscht', () => {
      S.etappe = alt;
      sichere('etappe');
      zeichne();
    });
  },
  'etappe-kraft': () => {
    alleZu();
    V.tab = 'verlauf';
    V.verlauf = 'kraft';
    zeichne(true);
  },
  /* Plan bearbeiten */
  aktwert: ({ k, w }) => {
    V.akt[k] = k === 'stufe' ? Number(w) : w;
    blatt();
  },
  'akt-ok': () => {
    const a = V.akt,
      kg = kgJetzt() || 70,
      kcal = Math.round(a.hand > 0 ? a.hand : AK.verbrannt({ ...a, kg }));
    if (!(a.min > 0 && a.min <= 1000) || !(a.d > '2000' && a.d <= iso())) return toast('Trag Minuten und Tag ein.');
    if (kcal > 6000) return toast('So viele Kalorien sind nicht möglich. Prüf die Zahl.');
    const x = {
      id: neuId(),
      d: a.d,
      art: a.art,
      stufe: a.stufe,
      min: Math.round(a.min),
      kcal,
      q: AK.quote(modusAm(a.d), S.einst.person?.alter),
    };
    S.akt = [...S.akt, x];
    sichere('akt');
    V.akt = null;
    zu();
    zeichne();
    const b =
      bonus(x.d) -
      gut(
        aktAm(x.d).filter(y => y.id !== x.id),
        x.d
      );
    toast(S.einst.ziel && b ? `Eingetragen, ${fmt(b)} kcal mehr zu essen` : 'Eingetragen', () => {
      S.akt = S.akt.filter(y => y !== x);
      sichere('akt');
      zeichne();
    });
  },
  'akt-weg': ({ id }) => {
    const alt = S.akt;
    S.akt = alt.filter(a => a.id !== id);
    sichere('akt');
    zeichne();
    toast('Aktivität gelöscht', () => {
      S.akt = alt;
      sichere('akt');
      zeichne();
    });
  },
  'kfas-auf': ({ w }) => {
    const p = w === 'ziel' ? V.pers : S.einst.person || {},
      kg = w === 'ziel' ? p.kg : (w === 'wiegen' && V.kgneu?.kg) || kgJetzt();
    V.kfas = {
      ziel: w,
      g: p.g || 'm',
      alter: p.alter,
      cm: p.cm,
      kg,
      wert: null,
      fehlt: !(p.g && p.alter > 0 && p.cm > 120 && kg > 25),
      ohneKg: !(kg > 25),
    };
    oeffne('kfa');
  },
  kfasg: ({ w }) => {
    V.kfas.g = w;
    V.kfas.wert = null;
    blatt();
  },
  'kfas-wahl': ({ w }) => {
    V.kfas.wert = Math.round(K.kfaMitte(K.KFASTUFEN[V.kfas.g === 'w' ? 'w' : 'm'][w]));
    kfaZeigen();
  },
  'kfas-vor': () => {
    V.kfas.wert = V.kfas.vor;
    kfaZeigen();
  },
  'mensch-seite': ({ w }) => {
    V.kfas.seite = Number(w);
    $$('[data-a=mensch-seite]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === String(w)));
    mensch?.f?.seite(SEITEN[w]);
  },
  'kfas-ok': () => {
    const k = V.kfas;
    if (!kfasDa(k)) return toast('Trag Alter, Größe und Gewicht ein.');
    const v = k.alter < 18 ? null : k.wert,
      wert = v ? { kfa: v, kfas: true } : {};
    if (k.ziel === 'ziel') {
      Object.assign(V.pers, { g: k.g, alter: k.alter, cm: k.cm, kg: k.kg }, wert);
      return zu();
    }
    if (k.fehlt) {
      S.einst.person = { ...S.einst.person, g: k.g, alter: k.alter, cm: k.cm, ...(k.ohneKg ? { kg: k.kg } : {}) };
      delete S.einst.person.alterD;
      sichere('einst');
      alterAnwenden();
    }
    if (k.ziel === 'wiegen') {
      V.kgneu = { ...V.kgneu, ...wert };
      return zu();
    }
    if (v) kfaSetzen(iso(), v, true);
    zu();
    zeichne();
    toast(v ? `Körperfett: etwa ${fmt(v, 1)} %` : 'Alter gespeichert');
  },
});
export const persNeu = modus => ({
  g: 'm',
  ...(S.einst.person || {}),
  kg: kgJetzt() ? Math.round(kgJetzt() * 10) / 10 : S.einst.person?.kg,
  kfa: S.kfa.at(-1)?.v,
  modus: modus || S.einst.modus || 'reko',
});

export const zahlPers = (v, k) => {
  const z = zahl(v);
  return k === 'cm' && z < 3 ? Math.round(z * 100) : z;
}; // 1,80 heißt 180 cm

Object.assign(I, {
  kgneu: v => {
    V.kgneu = { ...V.kgneu, kg: zahl(v) };
  },
  kfaneu: v => {
    V.kgneu = { ...V.kgneu, kfa: zahl(v) || undefined, kfas: false };
  },
  kfasf: (v, { k }) => {
    const z = zahlPers(v, k);
    V.kfas[k] = z;
    V.kfas.wert = null;
    $('#kfaliste').innerHTML = kfaListe();
    menschZeigen();
    kfaZeigen();
  },
  kfaregler: v => {
    V.kfas.wert = Number(v);
    kfaZeigen();
  },
  kgdatum: v => {
    V.kgneu = { ...V.kgneu, d: v };
  },
  etziel: v => {
    V.et.ziel = zahl(v);
    $('#etvor').innerHTML = etVorschau();
  },
  kater: (v, { k }, el) => {
    V.form.k[k] = Number(v);
    el.nextElementSibling.textContent = v;
    el.style.setProperty('--w', `${v * 10}%`);
    const p = V.blatt.at(-1);
    $('#formwirkung').innerHTML = formWirkung(p.laeuft ? S.aktiv.ueb : startTag(p.id).ueb);
  },
  aktmin: v => {
    V.akt.min = zahl(v);
    $('#aktinfo').innerHTML = aktRechnen(V.akt);
  },
  aktkcal: v => {
    V.akt.hand = zahl(v) || undefined;
    $('#aktinfo').innerHTML = aktRechnen(V.akt);
  },
  aktd: v => {
    V.akt.d = v;
  },
});

Object.assign(W, {
  etappen: el => {
    S.einst.etappen = el.checked;
    sichere('einst');
    zeichne();
  },
});

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { menschWeg });
