// Antwort der KI: eingefügten Text prüfen, zeigen und übernehmen
import * as L from './logik.js';
import { GRUPPEN } from './uebungen.js';
import * as DB from './speicher.js';
import * as SS from './supersatz.js';
import * as JU from './jung.js';
import * as AW from './auswaerts.js';
import { iso, fmt, $, esc, neuId, mehrzahl, S, V, BL, A, I, W } from './zustand.js';
import { UM, BLS, uebungenNeu, U, finde, sichere, toast, frage, alterAnwenden, jugend, ohneKcal } from './daten.js';
import { chip, MZ, regionVon } from './bausteine.js';
import { tagIds, dauerText, ssKlasse, ssMarke } from './vorschlag.js';
import { tellerSumme, essenLaden, ichFalsch } from './tageswerte.js';
import { zeichne, blatt, oeffne, alleZu } from './zeichnen.js';
import { gewichtSetzen } from './seite-koerper.js';
import { tabellenWert } from './lebensmittel.js';
import { awTeller, awSpanne, awMerk, awImp, tellerEintragen } from './seite-rezepte.js';

Object.assign(BL, {
  einfuegen: p => ({
    t: 'Antwort einfügen',
    r: `<div class="stapel"><button class="knopf" data-a="ablage">Aus der Zwischenablage einfügen</button><label class="feld"><span>Oder hier hineinkopieren</span><textarea data-i="antwort" rows="8" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">${esc(p.text || '')}</textarea></label>${
      p.fehler ? `<div class="hinweis warn">${esc(p.fehler)}</div>` : ''
    }</div>`,
    f: '<button class="knopf zwei" data-a="pruefen">Text prüfen</button>',
  }),
  vorschau: () => vorschau(V.imp),
});

const unvollstaendig = n =>
  n
    ? `<div class="hinweis warn" style="margin-bottom:10px">${mehrzahl(n, 'Zutat war', 'Zutaten waren')} unvollständig und ${n === 1 ? 'fehlt' : 'fehlen'} hier.</div>`
    : '';
// Unter 16 gelten die Regeln aus jung.js schon in der Vorschau: weniger Sätze, mehr Wiederholungen, keine Supersätze, höchstens drei Tage
const jungPlan = d => ({
  ...d,
  tage: d.tage.slice(0, JU.TAGE).map(t => ({
    ...t,
    ueb: t.ueb.map(({ ss, ...p }) => JU.uebung(p, p.id ? U(p.id) : { art: 'ges' }, S.plan.wunsch?.stufe === 'geuebt')),
  })),
});
function vorschau(m) {
  const d = m.d;
  if (m.typ === 'trainingsplan')
    return {
      t: 'Neuer Trainingsplan',
      r: `${m.jung ? '<div class="hinweis" style="margin-bottom:14px">An dein Alter angepasst: höchstens drei Tage und drei Sätze, mehr Wiederholungen und keine Supersätze.</div>' : ''}${d.tage
        .map(
          t =>
            `<section style="margin-bottom:22px"><h2>${esc(t.name)}</h2><p class="leise">${L.TAGE[t.wtag]}${dauerText(t.ueb, ', ')}</p><ul class="uebersicht" style="margin-top:8px">${t.ueb
              .map(
                (p, i) =>
                  `<li class="${ssKlasse(t.ueb, i)}"><span>${ssMarke(t.ueb, i)}${esc(p.id ? U(p.id).name : p.name)}${p.id ? '' : ' <span class="marke">neu</span>'}</span><span class="z">${p.s} × ${p.von}–${p.bis}</span></li>`
              )
              .join('')}</ul></section>`
        )
        .join('')}<p class="leise">Der Plan ersetzt deinen bisherigen. Deine Trainings bleiben erhalten.</p>`,
      f: '<button class="knopf" data-a="imp-ok">Plan übernehmen</button>',
    };
  if (m.typ === 'essensplan')
    return {
      t: 'Neuer Essensplan',
      r: `${unvollstaendig(m.weg)}${d
        .map((t, i) => {
          const s = L.addiere(t.flatMap(x => x.t.map(z => L.naehr(z.p, z.g))));
          return t.length
            ? `<section style="margin-bottom:18px"><div class="zeile"><h3>${L.TAGE[i]}</h3><span class="z leise">${fmt(s.kcal)} kcal, ${fmt(s.e)} g Eiweiß</span></div><p class="leise">${t.map(x => esc(x.n)).join(', ')}</p></section>`
            : '';
        })
        .join(
          ''
        )}<p class="leise">Die Summen rechnet die App selbst nach. Nährwerte kommen aus der Lebensmittelliste, wenn die Zutat dort eindeutig ist.</p>`,
      f: '<button class="knopf" data-a="imp-ok">Essensplan übernehmen</button>',
    };
  if (m.typ === 'teller') {
    const jeWert = p => (ohneKcal() ? `${fmt(p.e)} g Eiweiß` : `${fmt(p.kcal)} kcal`),
      s = L.addiere(d.map(z => L.naehr(z.tab && z.bls ? z.bls.p : z.p, z.g)));
    return {
      t: 'Teller prüfen',
      r: `<p class="leise" style="margin-bottom:10px">Passe die Gramm an, wenn etwas nicht stimmt.</p>${unvollstaendig(m.weg)}<ul class="liste">${d
        .map(
          (z, i) =>
            `<li style="padding:12px 0"><div class="zeile"><span>${esc(z.n)}${z.un ? ' <i class="marke fok">unsicher</i>' : ''}</span><input data-i="tellerg" data-n="${i}" class="z" style="width:84px;height:44px;text-align:right;background:var(--eisen2);border:0;border-radius:9px;padding:0 10px;font-size:20px" inputmode="decimal" value="${String(z.g).replace('.', ',')}" aria-label="Gramm ${esc(z.n)}"><span class="leise">g</span></div>${
              z.bls
                ? `<div class="chips um tchips" style="margin-top:8px">${chip(
                    'tellertab',
                    i,
                    `Tabelle: ${esc(z.bls.n)}, ${jeWert(z.bls.p)}`,
                    z.tab,
                    'data-t="1"'
                  )}${z.p ? chip('tellertab', i, `KI: ${jeWert(z.p)}`, !z.tab, 'data-t=""') : ''}</div>`
                : `<p class="leise klein">${z.of ? 'Offizielle Werte, sagt die KI' : 'Nährwerte von der KI geschätzt'}</p>`
            }</li>`
        )
        .join(
          ''
        )}</ul><div class="vier" style="margin:18px 0" id="tellersumme">${tellerSumme(s)}</div><div id="awspanne">${awSpanne(awTeller(m))}</div><div class="chips um">${Object.entries(
        MZ
      )
        .map(([k, t]) => chip('impmz', k, t, m.mz === k))
        .join('')}</div>${awMerk(m, m.name, d.length > 1)}`,
      f: '<button class="knopf" data-a="imp-ok">Alles eintragen</button>',
    };
  }
  const sz = d.trainings.reduce((a, t) => a + t.ueb.reduce((b, u) => b + u.saetze.length, 0), 0),
    da0 = d.trainings.map(t => t.datum).sort();
  return {
    t: 'Alte Daten prüfen',
    r: `<p><span class="gross">${d.trainings.length}</span> <span class="leise">${d.trainings.length === 1 ? 'Training' : 'Trainings'} mit ${sz} Sätzen${
      da0.length ? `, ${L.tagMonat(da0[0])}${da0[0].slice(0, 4)} bis ${L.tagMonat(da0.at(-1))}${da0.at(-1).slice(0, 4)}` : ''
    }</span></p><p style="margin-top:8px">${mehrzahl(d.gewicht.length, 'Eintrag', 'Einträge')} zum Körpergewicht.</p>${
      d.weg
        ? `<div class="hinweis warn" style="margin-top:12px">${mehrzahl(d.weg, 'Angabe war', 'Angaben waren')} unvollständig oder unmöglich und ${d.weg === 1 ? 'fehlt' : 'fehlen'} hier.</div>`
        : ''
    }${
      m.unklar
        ? `<div class="hinweis warn" style="margin-top:12px">Der erste Satz ist als <b>${esc(m.unklar)}</b> gelesen. Stimmt das nicht, trenn die Spalten mit Semikolon statt Komma und füg die Tabelle neu ein.</div>`
        : ''
    }
    ${
      d.neu.length
        ? `<section class="block"><h2>Unbekannte Übungen</h2><p class="leise" style="margin-bottom:10px">Ordne sie einem Gerät zu oder lass sie neu anlegen.</p>${d.neu
            .map(
              (n, i) =>
                `<label class="feld" style="margin-bottom:12px"><span>${esc(n)}</span><select data-i="zuordnen" data-n="${i}"><option value="">Neu anlegen</option>${Object.entries(
                  GRUPPEN
                )
                  .map(([g, t]) => {
                    const l = [...UM.values()].filter(u => u.gruppe === g);
                    return l.length
                      ? `<optgroup label="${t}">${l
                          .map(u => `<option value="${u.id}" ${m.karte[n] === u.id ? 'selected' : ''}>${esc(u.name)}</option>`)
                          .join('')}</optgroup>`
                      : '';
                  })
                  .join('')}</select></label>`
            )
            .join('')}</section>`
        : ''
    }
    <section class="block"><h2>Trainings</h2><ul class="uebersicht">${d.trainings
      .slice(0, 40)
      .map(
        t =>
          `<li><span>${L.tagMonat(t.datum)}${t.datum.slice(0, 4)} ${esc(t.name)}</span><span class="z">${t.ueb.reduce((a, u) => a + u.saetze.length, 0)} Sätze</span></li>`
      )
      .join('')}</ul></section>`,
    f: '<button class="knopf" data-a="imp-ok">Daten übernehmen</button>',
  };
}

/* ==================== Eingefügten Text prüfen und übernehmen ==================== */
async function pruefe(text) {
  const p = V.blatt.at(-1),
    nein = t => {
      p.text = text;
      p.fehler = t;
      blatt();
    };
  const antwort = AW.ohneAuftrag(text);
  if (antwort !== text && !antwort.includes('{'))
    return nein('Das ist noch dein Text für die KI. Füg ihn in deiner KI-App ein und kopier dann die Antwort.');
  let o = L.jsonAusText(antwort);
  if (Array.isArray(o)) o = o.length && o[0]?.datum ? { trainings: o } : { tage: o };
  if (!o) o = L.csvAltdaten(text);
  if (!o)
    return nein(
      !text.trim()
        ? 'Das Feld ist noch leer.'
        : /"(zutaten|tage|trainings)"/.test(antwort)
          ? 'Der Datenblock ist beschädigt oder abgeschnitten. Kopiere die ganze Antwort noch einmal.'
          : `Darin steckt kein Datenblock. ${
              antwort.includes('?')
                ? 'Hat die KI etwas gefragt? Antworte dort kurz und kopier dann die neue Antwort.'
                : 'Kopiere die ganze Antwort, auch den grauen Kasten.'
            }`
    );
  const typ =
    o.typ ||
    (o.trainings || o.gewicht ? 'altdaten' : o.zutaten ? 'teller' : o.tage?.[0]?.uebungen ? 'trainingsplan' : o.tage ? 'essensplan' : '');
  if (typ === 'trainingsplan') {
    const roh = L.lesePlan(o, finde, id => U(id).art === 'cardio');
    if (!roh.tage.length) return nein('Im Datenblock steht kein Training.');
    const d = jugend() === 2 ? jungPlan(roh) : roh;
    V.imp = { typ, d, jung: JSON.stringify(d) !== JSON.stringify(roh) };
  } else if (typ === 'altdaten') {
    const d = L.leseAltdaten(o, finde);
    if (!d.trainings.length && !d.gewicht.length) return nein('Im Datenblock stehen keine lesbaren Trainings oder Gewichte.');
    V.imp = { typ, d, karte: Object.create(null), unklar: o.unklar };
  } else if (typ === 'teller' || typ === 'essensplan') {
    if (typ === 'essensplan' && jugend() === 2) return nein('Essenspläne mit Kalorien gibt es in der App erst ab 16.');
    await essenLaden();
    if (!BLS.size) return nein('Die Lebensmittelliste fehlt noch. Öffne die App einmal mit Internet.');
    if (typ === 'teller') {
      const d = L.leseZutaten(o.zutaten)
        .map(z => {
          const b = tabellenWert(z);
          return { ...z, bls: b, tab: !!b && !(z.et && z.p) && !(o.name && z.p && Math.abs(b.p.kcal - z.p.kcal) > z.p.kcal * AW.NAH) };
        })
        .filter(z => z.p || z.bls);
      if (!d.length) return nein('Im Datenblock stehen keine Zutaten.');
      V.imp = { typ, d, ...awImp(o, d) };
    } else {
      const roh = L.leseEssensplan(o);
      if (!roh) return nein('Im Datenblock steht kein Essensplan.');
      roh.forEach(t =>
        t.forEach(m => {
          m.t = m.t
            .map(z => {
              const b = tabellenWert(z);
              return { n: z.n, g: z.g, p: b?.p || z.p, ...(b ? { c: b.c } : {}) };
            })
            .filter(z => z.p);
        })
      );
      const d = roh.map(t => t.filter(m => m.t.length)),
        zahlVon = l => l.reduce((a, t) => a + (t || []).reduce((b, m) => b + (Array.isArray(m) ? m.length : 0), 0), 0),
        alle = zahlVon(
          (Array.isArray(o.tage) ? o.tage : []).map(t => (Array.isArray(t?.mahlzeiten) ? t.mahlzeiten : []).map(m => m?.zutaten))
        );
      if (!d.some(t => t.length)) return nein('Im Datenblock stehen keine Zutaten mit Nährwerten.');
      V.imp = { typ, d, weg: Math.max(0, alle - zahlVon(d.map(t => t.map(m => m.t)))) };
    }
  } else return nein('Diesen Datenblock kennt die App nicht.');
  p.text = text;
  p.fehler = '';
  oeffne('vorschau');
}
function eigeneUebung(name, art = 'ges') {
  const u = { id: `ei-${neuId()}`, name, gruppe: 'ei', art, prim: [], sek: [], schritt: 2.5, von: 8, bis: 12, pause: 120, hinweis: '' };
  S.ueig.push(u);
  uebungenNeu();
  return u.id;
}
async function uebernehmen() {
  const { typ, d, karte = {} } = V.imp;
  if (typ === 'trainingsplan') {
    const alt = S.plan,
      versch = S.versch,
      neu = Object.create(null),
      id = p => p.id || (neu[p.name] ||= eigeneUebung(p.name));
    S.plan = {
      tage: tagIds(
        d.tage.map(t => {
          const ueb = t.ueb.map(p => ({ id: id(p), s: p.s, von: p.von, bis: p.bis, p: p.p, ...SS.mit(p) })),
            r = { o: 0, u: 0 };
          ueb.forEach(p => {
            const g = regionVon(U(p.id));
            if (g in r) r[g] += p.s;
          });
          return { name: t.name, region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g', wtag: t.wtag, ueb };
        })
      ),
      seit: iso(),
    };
    S.versch = {};
    alterAnwenden(false);
    await Promise.all([sichere('plan'), sichere('versch'), sichere('ueig')]);
    alleZu();
    V.tab = 'plan';
    V.plan = 'wochenplan';
    zeichne(true);
    toast('Neuer Plan übernommen', () => {
      S.plan = alt;
      S.versch = versch;
      sichere('plan');
      sichere('versch');
      zeichne();
    });
    return;
  }
  if (typ === 'essensplan') {
    const alt = S.eplan;
    S.eplan = { art: 'claude', tage: d };
    await sichere('eplan');
    alleZu();
    V.tab = 'essen';
    V.essen = 'plan';
    zeichne(true);
    toast(
      'Essensplan übernommen',
      alt &&
        (() => {
          S.eplan = alt;
          sichere('eplan');
          zeichne();
        })
    );
    return;
  }
  if (typ === 'teller') return tellerEintragen(V.imp);
  const neu = Object.create(null),
    map = u => u.id || karte[u.name] || (neu[u.name] ||= eigeneUebung(u.name)),
    zaehler = {},
    paare = [],
    zahlen = l => JSON.stringify(l.map(u => u.saetze.map(s => [s.kg, s.w])));
  let trainings = d.trainings.map(t => ({ ...t, id: `alt-${t.datum}-${(zaehler[t.datum] = (zaehler[t.datum] || 0) + 1)}` })),
    gewicht = d.gewicht;
  // Steht an einem Tag schon etwas anderes, entscheidet der Mensch. Von selbst wird nichts ersetzt.
  const tAnders = t => S.w.has(t.id) && zahlen(S.w.get(t.id).ueb) !== zahlen(t.ueb),
    gAnders = g => S.kg.some(x => x.d === g.d && x.kg !== g.kg),
    nt = trainings.filter(tAnders).length,
    ng = gewicht.filter(gAnders).length;
  if (nt + ng) {
    const a = await frage(
      'Da steht schon etwas',
      `${[nt && mehrzahl(nt, 'Training', 'Trainings'), ng && mehrzahl(ng, 'Gewicht', 'Gewichte')]
        .filter(Boolean)
        .join(' und ')} ${nt + ng === 1 ? 'hat' : 'haben'} am selben Tag in der App andere Zahlen. Was soll gelten?`,
      'Das Neue',
      '',
      'Was schon da ist'
    );
    if (!a) return;
    if (a === 'zwei') {
      trainings = trainings.filter(t => !tAnders(t));
      gewicht = gewicht.filter(g => !gAnders(g));
    }
  }
  for (const t of trainings) {
    const { id } = t,
      st = L.vonIso(t.datum).getTime();
    const r = { o: 0, u: 0 },
      ueb = t.ueb.map(u => ({ id: map(u), saetze: u.saetze.map(s => ({ ...s })) }));
    ueb.forEach(e => {
      const g = regionVon(U(e.id));
      if (g in r) r[g] += e.saetze.length;
    });
    const w = {
      id,
      tag: null,
      name: t.name,
      region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g',
      datum: t.datum,
      start: st,
      ende: st + 36e5,
      alt: true,
      ueb,
    };
    S.w.set(id, w);
    paare.push(DB.schreibe(`w:${id}`, w));
  }
  for (const g of gewicht) gewichtSetzen(g.d, g.kg);
  try {
    await Promise.all(paare);
  } catch (e) {
    console.error(e);
    return toast('Speichern hat nicht geklappt. Versuch es noch einmal.');
  }
  await Promise.all([sichere('kg'), sichere('ueig')]);
  alleZu();
  V.tab = 'verlauf';
  V.verlauf = trainings.length ? 'kraft' : 'gewicht';
  V.spanne = '1j';
  zeichne(true);
  toast(`${mehrzahl(trainings.length, 'Training', 'Trainings')} übernommen`);
}
export function ichMerken() {
  const { g, alter, cm, kg } = V.pl?.ich || {};
  if (ichFalsch() || ![g, alter, cm, kg].some(x => x != null)) return;
  S.einst.person = {
    ...S.einst.person,
    ...Object.fromEntries(
      Object.entries({
        g,
        alter,
        cm,
        ...(V.pl.schritte ? { schritte: Number(V.pl.schritte) } : {}),
        ...(V.pl.ich.bauch > 40 ? { bauch: V.pl.ich.bauch, bauchD: iso() } : {}),
      }).filter(([, x]) => x != null)
    ),
  };
  if (alter) delete S.einst.person.alterD;
  sichere('einst');
  if (kg) {
    gewichtSetzen(iso(), kg);
    sichere('kg');
  }
  alterAnwenden();
}

/* ==================== Aktionen ==================== */
Object.assign(A, {
  ablage: async () => {
    try {
      const t = await navigator.clipboard.readText();
      V.blatt.at(-1).text = t;
      pruefe(t);
    } catch {
      toast('Halte den Finger ins Textfeld und tippe auf Einfügen.');
    }
  },
  pruefen: () => pruefe($('[data-i=antwort]').value),
  tellertab: ({ w, t }) => {
    V.imp.d[w].tab = !!t;
    blatt();
  },
  impmz: ({ w }) => {
    V.imp.mz = w;
    blatt();
  },
  'imp-ok': uebernehmen,
});

Object.assign(I, {
  tellerg: (v, { n }) => {
    const z = L.zahlGross(v),
      d = V.imp.d;
    d[n].g = z >= 0 ? z : 0;
    $('#tellersumme').innerHTML = tellerSumme(L.addiere(d.map(y => L.naehr(y.tab && y.bls ? y.bls.p : y.p, y.g))));
    $('#awspanne').innerHTML = awSpanne(awTeller(V.imp));
  },
  antwort: v => {
    V.blatt.at(-1).text = v;
  },
});

Object.assign(W, {
  zuordnen: el => {
    V.imp.karte[V.imp.d.neu[el.dataset.n]] = el.value;
  },
});
