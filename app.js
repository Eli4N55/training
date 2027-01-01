import * as L from './logik.js';
import * as DB from './speicher.js';
import * as G from './geraet.js';
import * as B from './bild.js';
import * as SU from './suppl.js';
import { runterwischen } from './wischen.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as ET from './etappen.js';
import * as BF from './befinden.js';
import * as PS from './pause.js';
import * as JU from './jung.js';
import * as O from './standort.js';
import { iso, fmt, $, $$, esc, sym, mehrzahl, lichtAn, LEER, S, V, TABS, BL, A, I, W, H } from './zustand.js';
import { STAMM, orteAn, ortHeisst, alleW, sichere, spaeter, uebernimm, pausenNeu, zuruecknehmen, rueckgaengigWeg, toastWeg, toastNeu, toast, frage, momentumMerken, jugend, ohneKcal } from './daten.js';
import { punkt, inselSeite, segment, baby, figurBilder, liste, zeileKnopf } from './bausteine.js';
import { phaseAm, phasenMarke, bereichStand, planTag, zeitStand, fokusAn } from './vorschlag.js';
import { tagesSumme, essenLaden } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen, hinweisWeg, rettung } from './zeichnen.js';
import './seite-koerper.js';
import './seite-jung.js';
import { vEssen } from './seite-kalorien.js';
import { gescannt, kameraStopp } from './lebensmittel.js';
import { essen, tagebuch, essensplanAnsicht } from './seite-essen.js';
import { supplLage, supplBild, supplSpaeter, supplSichern, supplEigenes } from './seite-suppl.js';
import { coach } from './seite-coach.js';
import { rezWeg, mzabStand } from './seite-rezepte.js';
import './einfuegen.js';
import { geraete } from './seite-geraete.js';
import { laufUhr } from './seite-planer.js';
import { uhrTakt, pauseMerken, pauseZeigen, wachbleiben, uhrEl, uhrSek, uhrHell, uhrZeigen, uhrTipp, uhrWeg } from './pausenuhr.js';
import { planAnsicht, modusName, pausenName, kalender, wochenplan, auszeitStand } from './seite-plan.js';
import { vorabSpaet } from './hantel.js';
import './seite-auszeit.js';
import { vCardio, rbMelden, verlaufAnsicht, vMomentum, vKraft, vGewicht } from './seite-verlauf.js';
import './seite-krafttest.js';
import { trainingAnsicht, gleite, wischStart, fokusPasst } from './seite-training.js';
import './seite-abschluss.js';
import './seite-wechsel.js';
import { heute, restNeu } from './seite-heute.js';

const VERSION = '3.2.9'; V.version = VERSION;

/* ==================== Bausteine ==================== */
inselSeite(); addEventListener('resize', inselSeite); screen.orientation?.addEventListener?.('change', inselSeite);

/* ---------- Wiederholungen und Sätze wählen ---------- */
addEventListener('pagehide', () => { if (vorabSpaet) sichere('plan'); });

/* ---------- Mehrere Standorte ---------- */
// Die ganze Fläche stoppt, auch wenn der Finger beim Tippen verrutscht. Es zählt der Moment, in dem er aufkommt.
uhrEl.addEventListener('pointerdown', e => { if (V.uhr) V.uhr.druck = e.target.closest('.uflaeche') ? Date.now() : 0; });
uhrEl.addEventListener('pointerup', e => { if (V.uhr?.druck) uhrTipp(V.uhr.druck, e); });
uhrEl.addEventListener('cancel', e => { e.preventDefault(); uhrWeg(e); });
document.addEventListener('visibilitychange', () => { if (!V.uhr) return; if (document.hidden) clearTimeout(uhrSek); else { uhrHell(true); uhrZeigen(); } });

/* ==================== Blätter (Unterseiten) ==================== */
Object.assign(BL, {
  einstellungen() {
    const e = S.einst, F = { blau: '#0a84ff', tuerkis: '#12a5ad', gruen: '#30a14e', orange: '#ff8a1f', rot: '#e5392f', pink: '#e8438a', lila: '#8f55e8', kreide: '' }, N = { blau: 'Blau', tuerkis: 'Türkis', gruen: 'Grün', orange: 'Orange', rot: 'Rot', pink: 'Pink', lila: 'Lila', kreide: 'Schwarz-Weiß' }, ph = phaseAm(iso());
    const an = (k, text, klein, wahr) => `<label class="schalter"><span>${text}${klein ? `<br><small class="leise">${klein}</small>` : ''}</span><input type="checkbox" data-i="${k}" ${wahr ? 'checked' : ''}></label>`, gruppe = (t, ...x) => `<section class="block"><h2>${t}</h2>${x.join('')}</section>`;
    return { t: 'Einstellungen', r: `<div class="einst">${versionZeile()}${gruppe('Essen und Körper', liste([
      ...(jugend() ? [zeileKnopf('blatt', 'Für dich und deine Eltern', `Was die App unter ${jugend() === 2 ? 16 : 18} anders macht`, 'data-w="jung"')] : []),
      ohneKcal() ? zeileKnopf('blatt', 'Über dich', 'Alter, Größe und Gewicht', 'data-w="ziel"') : zeileKnopf('blatt', 'Ziel und Kalorien', e.ziel ? `${modusName(e.modus)}, ${fmt(e.ziel.kcal)} kcal, ${e.ziel.e} g Eiweiß` : 'Noch nicht festgelegt', 'data-w="ziel"'),
      e.person?.alter < ET.AB || baby() ? '' : zeileKnopf('etappe-auf', 'Wunschgewicht', e.etappen === false ? 'Ausgeblendet' : S.etappe ? `${fmt(S.etappe.ziel, 1)} kg in Etappen` : 'Den Weg in kleine Etappen teilen'),
      zeileKnopf('blatt', 'Zeiten für Mahlzeiten', mzabStand(), 'data-w="mzzeiten"'),
      zeileKnopf('suppl-auf', 'Supplemente', S.suppl.l.length ? esc(S.suppl.l.map(x => x.n).join(', ')) : 'Aussuchen und abhaken'),
    ]))}
    ${gruppe('Training', liste([
      zeileKnopf('blatt', 'Wochenphasen', S.zyk.an ? S.zyk.start ? ph.b ? `Gerade ${ph.art === 'pause' ? pausenName(ph.b) : 'Wiedereinstieg'}, danach Woche ${ph.nr}` : `Woche ${ph.nr} von ${ph.von}: ${T.PHASEN[ph.art].name}` : 'Noch nicht festgelegt' : 'Aus', 'data-w="zyklus"'),
      ...(jugend() === 2 ? [] : [zeileKnopf('blatt', 'Wiederholungen und Sätze', bereichStand(), 'data-w="bereich"')]),
      zeileKnopf('blatt', 'Zeit pro Training', zeitStand(), 'data-w="zeit"'),
      zeileKnopf('auszeit', 'Urlaub, Krankheit, Pause', auszeitStand()),
      zeileKnopf('blatt', 'Gewichte der Geräte', 'Schritte und höchstes Gewicht', 'data-w="gewichte"'),
      zeileKnopf('blatt', 'Mehrere Standorte', orteAn() ? S.einst.orte.l.map(x => esc(ortHeisst(x.id))).join(', ') : 'Aus', 'data-w="orte"'),
    ]),
      an('abfrage', 'Vorher nach Befinden fragen', 'Muskelkater und Müdigkeit passen das Training an', e.abfrage !== false),
      an('ton', `Ton ${G.VIBRIERT ? 'und Vibrieren ' : ''}am Ende der Pause`, 'Auch bei der Uhr für Plank, nur bei offener App', e.ton),
      an('wach', 'Bildschirm anlassen', 'Braucht mehr Akku', e.wach))}
    ${gruppe('Aussehen', `${segment('licht', e.licht || 'dunkel', [['dunkel', 'Dunkel'], ['hell', 'Hell'], ['auto', 'Wie iPhone']])}<p class="leise klein" style="margin:-8px 0 16px">Dunkel spart am meisten Akku.</p><div class="farben">${Object.entries(F).map(([k, c]) => `<button data-a="farbe" data-w="${k}" class="${k}" style="--c:${c}" aria-pressed="${e.farbe === k}" aria-label="${N[k]}"></button>`).join('')}</div><p class="leise klein farbname">${N[e.farbe] || N.blau}</p>`,
      an('flammen', 'Flammen zeigen', 'Wie oft du am Stück dabei warst', e.flammen !== false),
      an('tipps', 'Empfehlungen zeigen', '', e.tipps !== false))}
    ${gruppe('Deine Daten', `<p class="leise">Alle Einträge liegen nur auf diesem Gerät. ${e.sicherung ? `Letzte Sicherung <b class="wann">${punkt(L.relativ(e.sicherung))}</b>` : 'Es gibt noch keine Sicherung.'}</p><div class="stapel"><button class="knopf" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label></div>`, liste([
      zeileKnopf('blatt', 'Bisherige Daten übernehmen', 'Screenshots, Tabelle oder Startgewichte', 'data-w="alt"'),
      zeileKnopf('blatt', 'Datenquellen und Lizenzen', '', 'data-w="quellen"'),
    ]), `<button class="knopf weg" data-a="alles-weg">Alle Daten löschen</button>`)}</div>` };
  },
  quellen: () => ({ t: 'Datenquellen', r: `<div class="stapel"><p><b>Lebensmittelliste:</b> Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.</p><p><b>Barcodes und Marken:</b> Open Food Facts, Lizenz ODbL 1.0. Freiwillige pflegen die Daten ein, deshalb können Werte falsch sein. Beim Scannen und bei der Online-Suche geht die Nummer oder das Suchwort an Open Food Facts, dazu wie bei jeder Internetseite deine IP-Adresse. Fehlen bei einem früher gescannten Produkt Werte, fragt die App dort einmal nach. Deine Einträge gehen nie mit.</p><p><b>Kalorienziel:</b> Startwert nach Mifflin-St Jeor für Erwachsene und Schofield für 10 bis 17 Jahre, dazu Schritte und Trainings. Die Formel rechnet absichtlich etwas vorsichtig, weil man beim Eintragen leicht etwas vergisst. Danach rechnet die App mit deinem Essen und deinem Gewichtstrend, 7.700 kcal je Kilogramm. Die erste Woche nach einem neuen Ziel oder dem Start mit Kreatin zählt beim Gewicht nicht mit, weil sich da vor allem Wasser ändert. Richtwert für Fett: Deutsche Zeitschrift für Sportmedizin, September 2020.</p><p><b>Unter 18:</b> Training nach der amerikanischen Fachgesellschaft NSCA (Faigenbaum und andere 2009) und den amerikanischen Kinderärzten (Stricker und andere 2020). Kein Kalorienziel unter 16 und nie ein Defizit unter 18, weil Diäten in der Jugend öfter zu Essstörungen führen (Golden und andere 2016, Pediatrics) und häufiges Wiegen vor allem Mädchen belastet (Pacanowski und andere 2015). Energie, Eiweiß und Trinken nach der Deutschen Gesellschaft für Ernährung und Desbrow und anderen 2014. Wie viele Wiederholungen übrig bleiben, ist eine vorsichtige Festlegung, dazu gibt es für Kinder keine Studie.</p><p><b>Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren:</b> Richtwerte der Deutschen Gesellschaft für Ernährung, der Weltgesundheitsorganisation, der EFSA und der EU-Verordnung 1169/2011. Mehr steht dort, wenn du einen Wert antippst.</p><p><b>Supplemente, Krankheit und Pause:</b> Die Quellen stehen direkt auf den Seiten.</p><p><b>Trainingssteuerung:</b> Maximalkraft nach Epley, Wiederholungen in Reserve zählen mit. Eine leichte Woche etwa alle fünf bis sechs Wochen ist im Kraftsport üblich (Rogerson und andere 2024, Sports Medicine Open). Mehr Muskeln durch einen Deload sind nicht belegt, eine ganze Woche Pause kostete etwas Kraft (Coleman und andere 2024, PeerJ). Dass die Reserve erst kurz vor der leichten Woche sinkt, ist eine Praxisregel. Bis zum Muskelversagen zu trainieren brachte im Schnitt nicht verlässlich mehr (American College of Sports Medicine 2026). Mehr Wiederholungen bringen ähnlich viel wie mehr Gewicht (Plotkin und andere 2022, PeerJ). Mehr als eine Minute Satzpause bringt beim Muskelaufbau einen kleinen Vorteil, ab 90 Sekunden ist kaum noch ein Unterschied messbar (Singer und andere 2024, Frontiers in Sports and Active Living). Für volle Kraft gibt die App 2 bis 3 Minuten vor. Zum Aufwärmen reichen leichte Sätze derselben Übung (Iversen und andere 2021, Sports Medicine). 40 und 80 % vom Trainingsgewicht mit je sechs Wiederholungen machten die ersten schweren Sätze etwas schneller (Ribeiro und andere 2021, Journal of Men’s Health).</p><p><b>Krafttest für neue Geräte:</b> Kein Maximalversuch, jeder Satz endet mit Reserve. Umgerechnet wird nach Epley. Solche Formeln waren an Bein- und Brustpresse mit fünf Wiederholungen am genauesten, mehr als zehn sollten es dafür nicht sein (Reynolds und andere 2006, Journal of Strength and Conditioning Research, untersucht wurde bis zum Muskelversagen). Erstes Gewicht, Schritte und Reserve im Test sind vorsichtige Festlegungen dieser App. <a href="https://www.unm.edu/~rrobergs/478RMStrengthPrediction.pdf" target="_blank" rel="noopener noreferrer">Zur Studie</a></p><p><b>Aktivitäten:</b> Compendium of Physical Activities 2024. Vom zusätzlichen Verbrauch bleiben im Schnitt nur 72 % übrig, weil der Körper anderswo spart (Careau und andere 2021, Current Biology). Die Anteile von 50 und 75 % sind eine Faustregel.</p><p><b>Phasen:</b> Aufbau mit kleinem Überschuss (Iraki und andere 2019, Sports), Abnehmen mit etwa einem halben Prozent Gewicht pro Woche. Das ist das sanfte Ende der 0,5 bis 1 % aus Helms und anderen 2014. Die Obergrenze beim Körperfett folgt Gallagher und anderen 2000 (American Journal of Clinical Nutrition), die übrigen Grenzen sind übliche Praxisregeln.</p>${K.QUELLEN.map(([t, x]) => `<p><b>${t}:</b> ${x}</p>`).join('')}<p><b>Körperfett:</b> Der erste Vorschlag kommt aus der Formel von Deurenberg und anderen 1991 (British Journal of Nutrition), sie liegt im Schnitt gut vier Prozentpunkte daneben. Die Beschreibungen und Figuren sind Anhaltspunkte. Bei den Figuren bleibt die Muskelmasse gleich, Gewicht und Bauchumfang passen zum Körperfett (Formel der US Navy, Hodgdon und Beckett 1984). Der normale Bereich folgt Gallagher und anderen 2000.</p><p><b>Figuren:</b> MakeHuman, Lizenz CC0, für diese App umgerechnet.</p><p><b>Befinden und Muskelkater:</b> Je näher am Versagen, desto mehr Ermüdung und Muskelkater (Refalo und andere 2023, Sports Medicine Open). Ab welchem Wert die App mehr Reserve lässt, ist eine Praxisregel.</p><p><b>Urlaub und Krankheit:</b> Wie lange du nach einem Infekt wartest, folgt der Deutschen Herzstiftung 2023 und dem IOC-Konsens 2022, der sanfte Anfang nach langer Pause CSCCa und NSCA 2019. Die genauen Zahlen für Sätze, Gewicht und Reserve sind daraus abgeleitet.</p><p><b>Dauer und Zeit pro Training:</b> Die Dauer ist aus Sätzen, Pausen, Wegen und Aufwärmen geschätzt und passt sich nach drei Trainings deinem Tempo an. Reicht die Zeit nicht, hält die App möglichst vier Sätze pro Muskel und Woche und kürzt Pausen nie unter 90 Sekunden (Iversen und andere 2021, Sports Medicine; Singer und andere 2024). Wird es bei einem Muskel weniger, steht das beim Plan. Supersätze sparten in 19 Studien gut ein Drittel der Zeit bei gleich vielen Wiederholungen, solange es verschiedene Muskeln waren. Sie strengen mehr an, und nur drei der Studien liefen über Wochen (Übersicht von 2025, Sports Medicine, PMC12011898).</p><p><b>Ohne Geräte:</b> Mit leichten Gewichten und vielen Wiederholungen wachsen Muskeln ähnlich gut, für die reine Kraft sind schwere besser (Lopez und andere 2021, Medicine &amp; Science in Sports &amp; Exercise). Beim Liegestütz drückst du etwa 64 % deines Gewichts, auf den Knien etwa 49 % (Ebben und andere 2011, Journal of Strength and Conditioning Research).</p><p><b>Etappen und auswärts essen:</b> Wer ein kleines Zwischenziel schaffte, schaffte eher auch das nächste (Uetake und Yang 2020, Arbeitspapier). Dass man damit am Ende mehr abnimmt, ist nicht bewiesen. Beim Essen im Restaurant kommen die Nährwerte aus der Lebensmittelliste, die Portionen sind geschätzt.</p><p><b>Plan nach Wunsch:</b> American College of Sports Medicine 2026, Pelland und andere 2026 (Sports Medicine), Remmert und andere 2025 (Vorabveröffentlichung).</p><p><b>3D-Figur und Übungstexte:</b> für diese App gemacht.</p><p><b>Barcode-Leser:</b> zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). <b>Schrift:</b> Saira (SIL OFL 1.1).</p><p>Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.</p></div>` }),
});

/* ---------- Vorschau für eingefügte Daten ---------- */
document.addEventListener('touchstart', () => {}, { passive: true }); // Erst damit zeigt Safari auf dem iPhone gedrückte Knöpfe (:active)

/* ==================== Zeichnen ==================== */
Object.assign(TABS, { heute: ['Heute', 'hantel', heute], plan: ['Plan', 'kalender', planAnsicht], essen: ['Essen', 'besteck', essen], verlauf: ['Verlauf', 'verlauf', verlaufAnsicht], coach: ['Coach', 'blase', coach] });

/* ==================== Sicherung ==================== */
async function sichern() {
  // Was gerade nur im Arbeitsspeicher steht, weil das Speichern nicht geklappt hat, kommt mit
  const jetzt = V.not ? [] : [...Object.keys(LEER()).map(k => [k, k in STAMM ? STAMM[k] : S[k]]), ...[...S.w.values()].map(w => [`w:${w.id}`, w]), ...[...S.f].map(([d, l]) => [`f:${d}`, l])];
  const paare = [...await DB.alles().catch(() => []), ...jetzt]; if (!paare.length) return toast('Die Daten lassen sich gerade nicht lesen. Schließ die App ganz und öffne sie neu.');
  const name = `training-sicherung-${iso()}.json`, text = JSON.stringify({ app: 'training', version: 2, datum: iso(), daten: Object.fromEntries(paare) });
  const datei = new File([text], name, { type: 'application/json' }); let ok = false;
  try {
    if (navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei] }); ok = true; }
  } catch (e) { if (e.name === 'AbortError') return; }
  if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  const da = `Sicherung erstellt${ok ? '' : ', sie liegt in deinen Downloads'}`; if (V.not) return toast(da); S.einst.sicherung = iso(); await sichere('einst'); neuzeichnen(); toast(da);
}
async function einspielen(datei) {
  let o; try { o = JSON.parse(await datei.text()); } catch { return toast('Diese Datei ist keine Sicherung.'); }
  if (!istStand(o)) return toast('Diese Datei ist keine Sicherung aus dieser App.'); return standDazu(o);
}
// Zeichnet jede Ansicht einmal, ohne sie zu zeigen. Klappt das, startet die App mit diesen Daten auch
const probe = () => {
  for (const d of S.f.keys()) tagesSumme(d);
  // Schaden, der sonst erst beim Öffnen eines Blattes auffällt: gemerktes Essen, alte Trainings, Plan und eigene Übungen
  for (const x of [...S.eigen, ...Object.values(S.off), ...Object.values(S.merk), ...S.mahl.flatMap(m => m.t)]) L.naehr(x.p, 1);
  for (const w of [...alleW(), ...(S.aktiv ? [S.aktiv] : [])]) { L.langDatum(w.datum); if (w.phase) phasenMarke(w.phase); if (w.form) BF.kurz(w.form); w.ueb.forEach(e => e.saetze.filter(s => s.ok)); }
  [heute, kalender, wochenplan, geraete, tagebuch, essensplanAnsicht, vMomentum, vKraft, vGewicht, vEssen, vCardio, BL.einstellungen, BL.suppl, BL.checkin, BL.startwerte, S.aktiv && trainingAnsicht, ...S.plan.tage.map(t => () => planTag(String(t.id)).name), ...S.ueig.map(u => () => BL.geraet({ id: u.id }))].forEach(f => f && f());
};
// Hat noch niemand etwas eingetragen? Nur dann reicht beim Einspielen eine einfache Frage
const unberuehrt = () => !alleW().length && !S.f.size && !S.plan.wunsch && !S.aktiv && !S.etappe && !S.einst.ziel && !S.suppl.l.length && !Object.keys(S.gut).length && !['kg', 'kfa', 'akt', 'eigen', 'mahl', 'ueig', 'pausen'].some(k => S[k].length);
const istStand = o => o?.app === 'training' && !!o.daten && typeof o.daten === 'object' && !!o.daten.plan?.tage;
async function standDazu(o) {
  const k = L.sauber(o.daten); if ('suppl' in k) k.suppl = SU.pruefe(k.suppl); if ('pausen' in k) k.pausen = PS.pruefe(k.pausen); if ('gut' in k) k.gut = JU.pruefe(k.gut); if ('halb' in k) k.halb = K.halbPruefe(k.halb, iso());
  if ('etappe' in k) k.etappe = ET.pruefe(k.etappe);
  for (const [n, v] of Object.entries(k)) if (n.startsWith('w:') && v && typeof v === 'object') v.id = n.slice(2); // sonst könnte eine fremde Datei ein eigenes Training treffen
  const n = Object.keys(k).filter(x => x.startsWith('w:')).length, t = Object.keys(k).filter(x => x.startsWith('f:')).length, wann = /^\d{4}-\d\d-\d\d$/.test(o.datum) ? `${L.tagMonat(o.datum)}${o.datum.slice(0, 4)}` : 'unbekannten Datum', inhalt = `${mehrzahl(n, 'Training', 'Trainings')} und ${mehrzahl(t, 'Tag', 'Tage')} Essen`, blind = V.not || V.nur, leer = blind || unberuehrt();
  const wie = o.art === 'uebernahme' ? await frage('Alte Daten übernehmen?', `Dabei sind ${inhalt}, dazu Plan, Kalorienziel und Gewichte der Geräte. Deine eigenen Trainings und Einträge bleiben.`, 'Übernehmen') && 'dazu'
    : leer ? await frage('Sicherung einspielen?', `Stand vom ${wann}: ${inhalt}.${blind ? ' Sie ersetzt alles, was jetzt auf dem Handy gespeichert ist.' : V.frisch ? '' : ' Dein Plan in der App wird dabei ersetzt.'}`, 'Einspielen') && 'alles'
    : { true: 'alles', zwei: 'dazu' }[await frage('Sicherung einspielen?', `Stand vom ${wann}: ${inhalt}. Ersetzen löscht, was jetzt in der App steht. Zusammenführen ergänzt nur, was fehlt.`, 'Alles ersetzen', '', 'Zusammenführen')];
  if (!wie) return; DB.nurLesen(V.nur = false);
  let alt; try {
    alt = [...await DB.alles()]; if (wie === 'alles') await DB.ersetzeAlles(Object.entries(k)); else await DB.schreibeAlle(zusammen(k, o.art === 'uebernahme'));
    uebernimm(await DB.alles()); momentumMerken(null); probe();
  } catch (e) { // Schaden fällt oft erst beim Zeichnen auf. Dann alles zurück auf den Stand davor
    console.error(e); try { if (alt) { await DB.ersetzeAlles(alt); uebernimm(new Map(alt)); momentumMerken(null); } zeichne(); } catch { return rettung(); }
    return toast('Diese Daten sind beschädigt. Auf deinem Handy ist alles wie vorher.');
  }
  V.not = V.frisch = false; alleZu(); V.tab = 'heute'; zeichne(true); toast(wie === 'alles' ? 'Sicherung eingespielt' : 'Daten übernommen');
}
// Wie viele Trainings geplant waren: Hat die Datei ältere Trainings, gelten bis zum ersten eigenen ihre Zahlen, sonst reißt die Serie an Wochen mit einem anderen Plan
function sollDazu(v, k) {
  const erstes = l => l.filter(w => w?.ende && !w.start0 && w.datum).map(w => w.datum).sort()[0] || iso(), e = erstes(alleW()), mo = L.montag(e); if (!v?.length || erstes(Object.entries(k).filter(([n]) => n.startsWith('w:')).map(x => x[1])) >= mo) return v?.length > S.soll.length ? v : S.soll;
  const da = S.soll.filter(s => s.ab > mo), jetzt = S.soll.findLast(s => s.ab <= mo) || { n: S.plan.tage.length }; return [...v.filter(s => s.ab < mo), { ...jetzt, ab: mo, seit: jetzt.seit > e ? jetzt.seit : e }, ...da];
}
// Zusammenführen: Eigene Einträge gewinnen. Bei der Übernahme aus der alten App kommen Plan, Ziel und Phasen aus der Datei.
function zusammen(k, neuAn) {
  const p = [], jeTag = (a, b) => [...a.filter(x => !b.some(y => y.d === x.d)), ...b].sort((x, y) => x.d < y.d ? -1 : 1), jeId = (a, b) => [...a.filter(x => !b.some(y => y.id === x.id)), ...b];
  for (const [n, v] of Object.entries(k)) {
    if (n.startsWith('w:')) { if (neuAn && v.id !== 'start' || !S.w.has(v.id)) p.push([n, v]); }
    else if (n.startsWith('f:')) { const d = S.f.get(n.slice(2)); if (!d?.length || d.every(x => x.q === 'alt')) p.push([n, v]); }
    else if (n === 'kg' || n === 'kfa') p.push([n, jeTag(v, S[n])]);
    else if (n === 'einst') { const e = { ...S.einst, weg: { ...(v.weg || {}), ...S.einst.weg }, person: { ...(v.person || {}), ...Object.fromEntries(Object.entries(S.einst.person || {}).filter(([, x]) => x != null)) } }; const zv = Array.isArray(v.ziele) ? K.zielePruefe(v.ziele) : K.zieleAlt(v, k.check), ze = S.einst.ziele || []; e.ziele = neuAn || !S.einst.ziel ? K.zieleZusammen(zv, ze) : K.zieleZusammen(ze, zv); if (neuAn || !S.einst.ziel) { e.heutemodus = null; for (const x of ['ziel', 'modus', 'zielSeit', 'phasen', 'ohneKcal']) if (v[x]) e[x] = v[x]; if (v.modus) { e.phasen = v.phasen || []; e.modusSeit = v.modusSeit || v.zielSeit; e.vorher = v.vorher; e.nein = null; } } if (neuAn) e.sicherung ||= v.sicherung; if (!e.zeit) { e.zeit = v.zeit; e.ss = v.ss; } e.mzab ||= v.mzab; if (v.orte) e.orte ||= v.orte; p.push([n, e]); }
    else if (n === 'orte') p.push([n, Object.fromEntries([...new Set([...Object.keys(v), ...Object.keys(S.orte)])].map(k => { const a = O.raum(v[k]), b = O.raum(S.orte[k]); return [k, { gew: { ...a.gew, ...b.gew }, unotiz: { ...a.unotiz, ...b.unotiz }, uaus: [...new Set([...a.uaus, ...b.uaus])], ersatz: { ...a.ersatz, ...b.ersatz } }]; }))]);
    else if (['ueig', 'eigen', 'mahl', 'akt'].includes(n)) p.push([n, jeId(v, S[n])]);
    else if (n === 'etappe') { if (v && !S.etappe) p.push([n, v]); } // Das eigene Wunschgewicht gewinnt
    else if (n === 'soll') p.push([n, sollDazu(v, k)]);
    else if (n === 'suppl') p.push([n, SU.dazu(v, S.suppl)]); else if (n === 'pausen') p.push([n, PS.pruefe(jeId(v, S.pausen))]); else if (n === 'gut') p.push([n, { ...v, ...S.gut }]); else if (n === 'halb') p.push([n, { ...v, ...S.halb }]);
    else if (n === 'uaus') p.push([n, [...new Set([...v, ...STAMM.uaus])]]);
    else if (['unotiz', 'gew', 'off', 'merk'].includes(n)) p.push([n, { ...v, ...(n in STAMM ? STAMM[n] : S[n]) }]);
    else if (['plan', 'zyk', 'check', 'verb'].includes(n) && neuAn) p.push([n, n === 'plan' ? pausenNeu(v) : v]);
  }
  return p;
}

/* ---------- Woche umstellen ---------- */
Object.assign(A, {
  undo: () => { zuruecknehmen?.(); toastWeg(); },
  zu: () => { const { typ } = V.blatt.at(-1) || {}; if (typ === 'planer' && V.frisch) return A['plan-spaeter'](); if (typ === 'uebneu') V.uneu = null; if (typ === 'rezept') rezWeg(); zu(); zeichne(); },
  tab: ({ w }) => { if (w === 'essen' && V.tab !== 'essen') { V.etag = iso(); V.em = null; V.estufe = 'w'; } if (w === V.tab) { if (w === 'heute' && (V.wahl || V.hm)) { V.wahl = V.hm = V.htag = null; zeichne(); } scrollTo(0, 0); return; } V.tab = w; V.vfrei = V.voff = V.pueb = null; V.supplda = ''; V.auf = {}; zeichne(true); },
  blatt: ({ w, id }) => { if (w === 'bereich') V.ber = null; if (w === 'wiegen') V.kgneu = null; if (w === 'ziel') { V.pers = null; V.zielneu = V.zielwahl = null; } if (w === 'uebneu') V.uneu = null; if (w === 'aktiv') V.akt = null; if (w === 'mzzeiten') V.mzt = null; if (w === 'planer') V.pl = null; if (w === 'startwerte') V.start = {}; if (w === 'tagplan') V.planoffen = null; oeffne(w, { id }); },
  klappe: ({ k, kurz }, el) => { const auf = el.getAttribute('aria-expanded') !== 'true'; el.setAttribute('aria-expanded', auf); (document.getElementById(el.getAttribute('aria-controls')) || el.nextElementSibling).hidden = !auf; if (kurz) V.auf[k] = auf; else { S.einst.auf = { ...(typeof S.einst.auf === 'object' ? S.einst.auf : {}), [k]: auf ? 1 : 0 }; sichere('einst'); } if (auf) figurBilder(); },
  licht: ({ w }) => { S.einst.licht = w; lichtAn(w); sichere('einst'); blatt(); },
  farbe: ({ w }) => { S.einst.farbe = w; document.documentElement.dataset.farbe = w; sichere('einst'); blatt(); },
  sichern,
  'alles-weg': async () => {
    if (!await frage('Alle Daten löschen?', 'Trainings, Essen, Gewicht und Plan werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) return;
    DB.nurLesen(V.nur = false); await DB.ersetzeAlles([]); V.not = false; uebernimm(new Map()); alleZu(); V.tab = 'heute'; zeichne(true); toast('Alles gelöscht');
  },
  neuladen: () => location.reload(),
  version: versionSuchen,
  ansehen: () => { DB.nurLesen(); V.nur = true; V.not = false; uebernimm(new Map()); zeichne(true); essenLaden(); toast('Nur zum Ansehen: Was du jetzt einträgst, wird nicht gespeichert.'); },
  trotzdem: () => { sessionStorage.setItem('browser', '1'); los(); },
});

Object.assign(W, {
  abfrage: el => { S.einst.abfrage = el.checked; sichere('einst'); },
  flammen: el => { S.einst.flammen = el.checked; sichere('einst'); zeichne(); },
  tipps: el => { S.einst.tipps = el.checked; sichere('einst'); zeichne(); },
  einspielen: el => { const f = el.files[0]; el.value = ''; if (f) einspielen(f); },
});

/* ==================== Supplemente ==================== */
document.addEventListener('submit', e => { if (e.target.dataset.f === 'suppl') { e.preventDefault(); supplEigenes(); } });
// Zurück in der App: Ist inzwischen eine Uhrzeit erreicht, rückt die Tafel nach oben. Im Hintergrund läuft dafür nichts.
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (supplSpaeter) supplSichern(); } else if (V.tab === 'heute' && !(V.training && S.aktiv) && S.suppl.l.length && supplBild !== supplLage()) zeichne(); });

/* ==================== Kinder und Jugendliche ==================== */
// Wer doppelt tippt, trifft beim zweiten Mal oft, was gerade erst dort erschienen ist: unter „Fertig“ die Leiste, unter dem Kreuz die Einstellungen, neben einer Rückfrage den Rand.
// Der zweite Tipp mit dem Finger an derselben Stelle zählt nicht, wenn dort jetzt etwas anderes liegt oder ein Blatt auf- oder zugegangen ist (V.bild). Zweimal Plus oder zwei Ziffern gehen weiter.
let finger = false, erster = { t: -1e4 }; const kennung = el => JSON.stringify(el?.closest('[data-a]')?.dataset || 0);
const daneben = e => finger && erster.finger && (e.type !== 'click' || e.detail > 0) && e.timeStamp - erster.t < 350 && Math.hypot(e.clientX - erster.x, e.clientY - erster.y) < 30 && (V.bild !== erster.bild || kennung(document.elementFromPoint(erster.x, erster.y)) !== erster.k);
document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
document.addEventListener('pointerdown', e => { if (e.target.closest?.('[data-a=scannen]')) import('./scanner.js').then(m => m.vorbereiten()).catch(() => {}); }, { capture: true, passive: true });
['mousedown', 'click'].forEach(k => document.addEventListener(k, e => { if (daneben(e)) { e.preventDefault(); e.stopImmediatePropagation(); } else if (k === 'click') erster = { finger: finger && e.detail > 0, t: e.timeStamp, x: e.clientX, y: e.clientY, bild: V.bild, k: kennung(e.target) }; }, true));
// Doppeltes Antippen trägt nicht doppelt ein und speichert nur einmal. Mit dem Finger löscht es auch nicht gleich noch das, was nachrückt, und klappt oder hakt nichts sofort wieder um.
const EINMAL = ['mport-ok', 'rez-ok', 'rest-dazu', 'eplan-essen', 'mahl-dazu', 'imp-ok', 'wiegestern', 'menge-ok', 'speichern-training', 'pl-ok', 'nachholen', 'starten']; let tipp = ['', 0, ''];
const nochmal = (el, a, k, ms, finger) => EINMAL.includes(a) ? tipp[0] === k && ms < 700 : finger && (/-weg$/.test(a) ? tipp[2] === a && ms < 450 : tipp[0] === k && ms < 350 && el.matches('[aria-pressed], [aria-expanded]'));
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!V.blatt.length) { V.knopf = el; V.vor = null; } if (!el || el.disabled) return; const { a } = el.dataset, k = kennung(el); if (nochmal(el, a, k, e.timeStamp - tipp[1], finger && e.detail > 0)) return; tipp = [k, e.timeStamp, a]; A[a]?.(el.dataset, el, e); });
document.addEventListener('input', e => { const i = e.target.dataset?.i; if (i in I) I[i](e.target.value, e.target.dataset, e.target); });
// Regler: Antippen und Ziehen an jeder Stelle, nicht nur am Knopf. k ist der halbe Knopf, u der kleinste Wert.
let regVor = null; const regler = e => { const f = e.target; if (f.type !== 'range' || !(e.type === 'pointerdown' || e.buttons) || daneben(e)) return; if (e.type === 'pointerdown') regVor = f.value; const q = f.getBoundingClientRect(), k = f.className === 'kfaregler' ? 17 : 15, u = Number(f.min), v = u + Math.round(Math.max(0, Math.min(1, (e.clientX - q.left - k) / (q.width - 2 * k))) * (Number(f.max) - u)); if (v !== Number(f.value)) { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); } };
document.addEventListener('pointerdown', regler); document.addEventListener('pointermove', regler);
document.addEventListener('pointercancel', e => { const f = e.target; if (f.type === 'range' && regVor != null && f.value !== regVor) { f.value = regVor; f.dispatchEvent(new Event('input', { bubbles: true })); } regVor = null; }); // Der Finger wollte nur scrollen

document.addEventListener('change', e => { const i = e.target.dataset?.i; if (i in W) W[i](e.target); });
document.addEventListener('focusin', e => { if (e.target.dataset?.i === 'satz') e.target.select(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'code') { const c = (V.blatt.at(-1).code || '').replace(/\D/g, ''); if (L.eanOk(c)) { kameraStopp(); gescannt(c.length === 12 ? `0${c}` : c); } else toast('Diese Nummer ist kein gültiger Barcode. Prüf die Ziffern.'); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'search') return e.target.blur(); if (V.blatt.at(-1)?.typ !== 'menge' || $('#frage').open || e.metaKey || e.ctrlKey) return; if (/^[0-9]$/.test(e.key)) A.ziffer({ w: e.key }); else if (e.key === ',' || e.key === '.') A.ziffer({ w: ',' }); else if (e.key === 'Backspace') A.ziffer({ w: 'x' }); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') A['menge-ok'](); });
$('#blatt').addEventListener('cancel', e => { e.preventDefault(); A.zu(); });
const zeiger = e => { const d = e.target.closest?.('[data-diagramm]'); if (d && (e.type !== 'pointermove' || e.buttons || e.pointerType === 'mouse')) B.ablesen(d, e.clientX); };
document.addEventListener('pointerdown', zeiger); document.addEventListener('pointermove', zeiger);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(spaeter); if (S.aktiv) { pauseMerken(); sichere('aktiv'); } clearTimeout(uhrTakt); } else { nachladen(); pauseZeigen(); wachbleiben(); if (tagJetzt !== iso()) { tagJetzt = iso(); V.tag = V.etag = tagJetzt; V.woche = L.montag(tagJetzt); V.monat = tagJetzt.slice(0, 7); V.pwt = L.wtag(tagJetzt); neuzeichnen(); } } });
// Hat ein anderes Fenster gespeichert, hier neu laden. Sonst überschreibt dieses die Einträge mit seinem alten Stand
let veraltet = false; const nachladen = async () => { if (!veraltet || document.hidden || V.blatt.length || V.not) return; veraltet = false; try { uebernimm(await DB.alles()); zeichne(); } catch (e) { console.error(e); } };
DB.beiAenderung(() => { veraltet = true; nachladen(); }); addEventListener('focus', nachladen);
let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; if (V.tab === 'verlauf') zeichne(); } });

/* ---------- Uhr im Kopf ---------- */
document.addEventListener('visibilitychange', laufUhr);

/* ==================== Supersatz und Wischen ==================== */
document.addEventListener('click', gleite);
wischStart();
// Nach dem Sprung zur anderen Übung liegt unter dem Finger etwas anderes. Ein doppelter Tipp darf dort nichts auslösen.
document.addEventListener('click', e => { if (V.sprung && e.timeStamp - V.sprung < 350 && e.target.closest('#inhalt')) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Eine Übung, ein fester Platz ---------- */
addEventListener('resize', () => fokusPasst());
runterwischen($('#inhalt'), { an: () => fokusAn() && !V.blatt.length && !$('#inhalt').classList.contains('eng'), nicht: 'input', rolle: '.finfo.voll', weg: () => A['ueb-zu']() });

/* ==================== Start ==================== */
let tagJetzt = iso();
function installHinweis() {
  $('#leiste').hidden = true;
  $('#inhalt').innerHTML = `<div class="stapel" style="padding-top:6vh"><h1>Leg Training auf deinen Home-Bildschirm</h1><p class="leise">Erst danach eintragen. Der Browser und die App auf dem Home-Bildschirm haben getrennte Speicher.</p></div>${installSchritte()}<button class="knopf leer" data-a="trotzdem">Nur im Browser ansehen</button>`;
}

/* ---------- Je nach Handy: Installieren und Zurück-Taste, siehe geraet.js ---------- */
const installSchritte = () => `<ol class="schritte" style="margin-top:26px">${G.SCHRITTE.map(x => `<li>${x}</li>`).join('')}</ol>`, ortName = G.IOS ? 'Home-Bildschirm' : 'Startbildschirm';
// Nur im Browser: auf Android einmal oben auf der Startseite, sonst in den Einstellungen. In der App vom Startbildschirm kommt beides nie.
if (!G.INSTALLIERT) {
  const start = TABS.heute[2], einst = BL.einstellungen;
  TABS.heute[2] = () => (G.ANDROID && !S.einst.weg.inst && !(V.training && S.aktiv) ? `<section class="inst"><img src="icon-192.png" alt="" width="44" height="44"><p><b>Training als App</b><span class="leise">Öffnet sich wie jede andere, auch ohne Internet</span></p><button class="rund" data-a="weglassen" data-w="inst" aria-label="Hinweis schließen">${sym('kreuz', 's')}</button><button class="knopf kl" data-a="inst">Installieren</button></section>` : '') + start();
  BL.einstellungen = () => { const b = einst(); return G.ANDROID || G.IOS || G.angeboten() ? { ...b, r: `<button class="tafel zeile" style="margin-bottom:16px" data-a="inst"><span><b>Training als App</b><br><span class="leise klein">Auf den ${ortName} legen</span></span>${sym('weiter', 's')}</button>${b.r}` } : b; };
}
BL.inst = () => ({ t: 'Training als App', r: `<p>Leg Training auf deinen ${ortName}. Dann öffnet es sich wie jede andere App, auch ohne Internet.</p>${installSchritte()}<p class="leise">${G.IOS ? 'Mach vorher eine Sicherung und spiel sie danach dort ein. Der Browser und die App haben getrennte Speicher.' : 'Deine Einträge bleiben dabei erhalten.'}</p>`, f: '<button class="knopf zwei" data-a="zu">Schließen</button>' });
A.inst = () => G.angeboten() ? G.installieren() : oeffne('inst');
G.beiInstalliert(() => { hinweisWeg('inst'); navigator.storage?.persist?.().catch(() => {}); if (V.blatt.at(-1)?.typ === 'inst') zu(); neuzeichnen(); toast('Training liegt jetzt auf deinem Startbildschirm'); });
// So viele Schritte sind es mit „Zurück“ bis zur Startseite: Rückfrage, Uhr, jedes Blatt, jeder Schritt beim Einrichten, das Training oder ein anderer Bereich
const rueckfrage = $('#frage'), plWeit = () => V.blatt.at(-1)?.typ === 'planer' ? Math.max(0, $$('#blatt .plschritte .an').length - 1) : 0;
const tiefe = () => (rueckfrage.open ? 1 : 0) + (V.uhr ? 1 : 0) + V.blatt.length + plWeit() + (V.training && S.aktiv || V.tab !== 'heute' ? 1 : 0);
function schrittZurueck() {
  const d = rueckfrage.open ? rueckfrage : V.uhr ? uhrEl : null; if (d) return d.dispatchEvent(new Event('cancel', { cancelable: true }));
  if (plWeit()) A['pl-schritt']({ r: '-1' }); else if (V.blatt.length) A.zu(); else if (V.training && S.aktiv) A.pausieren(); else { V.tab = 'heute'; zeichne(true); }
}
G.zurueckTaste({ tiefe, schritt: schrittZurueck, flaechen: [$('#inhalt'), $('#blatt'), rueckfrage, uhrEl] }); G.tastatur();
// Hat der Browser das Blatt selbst geschlossen (zweimal Escape oder Zurück ohne Tipp dazwischen), kommt das Blatt darunter wieder
$('#blatt').addEventListener('close', () => { if (V.blatt.length && !$('#blatt').open) blatt(true); });
async function los() {
  try { uebernimm(await DB.alles()); zeichne(true); } catch (e) { console.error(e); return rettung(); }
  if (!S.einst.weg.start && !S.einst.weg.planer && !S.einst.ziel && !S.plan.wunsch && !S.aktiv && !alleW().length && !S.f.size && !S.kg.length) V.frisch = true; if (V.frisch) oeffne('planer'); else if (!S.einst.bereich && !S.einst.weg.bereich && S.plan.tage.length && !S.aktiv && jugend() !== 2) { S.einst.weg.bereich = 1; sichere('einst'); oeffne('bereich'); } essenLaden().then(restNeu); if (!V.blatt.length) setTimeout(rbMelden, 700); navigator.storage?.persist?.().catch(() => {});
  try { if (sessionStorage.getItem('geladen')) { sessionStorage.removeItem('geladen'); toast(`Du hast jetzt Version ${VERSION}.`); } } catch { /* ohne Bestätigung */ }
}
if (G.IOS && !G.INSTALLIERT && !sessionStorage.getItem('browser')) installHinweis(); else los();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Übernimmt eine neue Fassung, während die App offen ist, kommt der Hinweis. Beim allerersten Öffnen war vorher keine da.
  const sw = navigator.serviceWorker; if (sw.controller) sw.addEventListener('controllerchange', neueVersion); sw.register('sw.js').catch(e => console.warn(e));
}
function neueVersion() { V.neuDa = true; rueckgaengigWeg(); toastNeu('<span>Eine neue Version ist da.</span><button data-a="neuladen">Neu laden</button>', 'neu'); }
// Ganz oben in den Einstellungen: welche Version läuft, und ein fester Knopf, falls man den Hinweis verpasst hat
function versionZeile() {
  const n = V.neuDa; return `<div class="zeile versionz"><p><b class="zahl">Version ${V.version}</b>${n ? '<br><small class="leise">Eine neue ist da. Deine Einträge bleiben.</small>' : ''}</p><button class="knopf ${n ? '' : 'zwei'} kl auto" data-a="${n ? 'neuladen' : 'version'}">${n ? 'Neu laden' : 'Update suchen'}</button></div>`;
}
// Fragt beim Server nach und lädt die neue Fassung, wenn es eine gibt
async function versionSuchen(d, el) {
  const knopf = t => { if (el) { el.disabled = true; el.textContent = t; } }; knopf('Sucht …');
  try {
    const neu = /training-([\d.]+)/.exec(await (await fetch(`sw.js?${Date.now()}`, { cache: 'no-store' })).text())?.[1]; if (!neu) throw Error('keine Version');
    if (neu === V.version) { blatt(); return toast('Du hast schon die neueste Version.'); }
    knopf('Lädt …'); const a = await navigator.serviceWorker?.getRegistration(), w = a && (await a.update(), a.installing || a.waiting);
    if (w) await new Promise((ok, nein) => { const f = () => w.state === 'activated' ? ok() : w.state === 'redundant' && nein(Error('abgebrochen')); w.addEventListener('statechange', f); setTimeout(nein, 9e4, Error('zu lange')); f(); });
    if (a && !await caches.has(`training-${neu}`)) { blatt(); return toast('Die neue Version wird gerade verteilt. Versuch es in ein paar Minuten noch einmal.'); }
    try { sessionStorage.setItem('geladen', '1'); } catch { /* ohne Bestätigung */ } location.reload();
  } catch (e) { console.warn(e); blatt(); toast('Das hat nicht geklappt. Prüf dein Internet und versuch es noch einmal.'); }
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { nachladen });
