// Texte für die Übergabe an die Claude-App. Die Antwort kommt als JSON-Block zurück.
import * as L from './logik.js';

const block = o => '```json\n' + JSON.stringify(o, null, 1) + '\n```';
const EIN_BLOCK = 'Schreibe am Ende genau einen JSON-Block in diesem Format, damit ich ihn in meine App einfügen kann:';

export function geraeteListe(uebungen, voll) {
  return 'Geräte und Übungen in meinem Studio (id | Name):\n' + uebungen.map(u => `${u.id} | ${voll(u)}`).join('\n');
}
export function planText(plan, map, voll) {
  return plan.tage.map(t => `${t.name} (${L.TAGE[t.wtag]}): ` + t.ueb.map(p => `${map.get(p.id) ? voll(map.get(p.id)) : p.id} ${p.s}×${p.von}-${p.bis}`).join(', ')).join('\n');
}
export function leistungText(ws, map, gewichte, voll, ab) {
  const z = [];
  for (const u of map.values()) {
    const p = L.verlauf(ws, u, gewichte).filter(x => x.d >= ab); if (!p.length) continue;
    const l = p[p.length - 1], a = L.aenderung(p), s = l.satz;
    z.push(`${voll(u)}: zuletzt ${L.fmt(s.kg || 0, 2)} kg × ${s.w}${s.rir == null ? '' : ` mit ${s.rir} in Reserve`} am ${l.d}${a == null ? '' : `, seit ${p[0].d} ${a >= 0 ? '+' : ''}${L.fmt(a, 0)} %`}`);
  }
  return z.length ? z.slice(0, 40).join('\n') : 'Noch keine Einträge.';
}

export const THEMEN = {
  frage: { titel: 'Frage an den Coach', kurz: 'Zu Training, Technik, Regeneration oder Essen', feld: 'Was möchtest du wissen?', beispiel: 'z. B. Meine Schulterpresse stockt seit drei Wochen. Was soll ich ändern?', antwort: false },
  plan: { titel: 'Trainingsplan ändern', kurz: 'Claude schlägt einen Plan mit deinen Geräten vor', feld: 'Was soll anders werden?', beispiel: 'z. B. Mehr Fokus auf Schultern, höchstens 60 Minuten pro Training', antwort: true },
  essensplan: { titel: 'Essensplan erstellen', kurz: 'Sieben Tage passend zu deinen Zielen', feld: 'Was magst du, was nicht?', beispiel: 'z. B. Kein Fisch, mittags etwas zum Mitnehmen', antwort: true },
  teller: { titel: 'Foto von Teller oder Etikett', kurz: 'Claude liest das Foto, die App rechnet', feld: 'Zubereitung oder gegessene Menge', beispiel: 'z. B. In 1 EL Olivenöl gebraten. Oder: 60 g vom Müsli auf dem Etikett', antwort: true },
  altdaten: { titel: 'Alte Daten übernehmen', kurz: 'Aus Screenshots deiner bisherigen App', feld: 'Hinweise für Claude', beispiel: 'z. B. Die Screenshots sind von Oktober bis Dezember 2026', antwort: true },
};

export function text(art, d) {
  const wunsch = d.wunsch?.trim();
  if (art === 'frage') return [
    'Du bist mein Kraft- und Ernährungscoach. Antworte auf Deutsch, kurz und konkret, mit klaren nächsten Schritten.',
    'Wenn ich Schmerzen oder Beschwerden beschreibe, sag mir, dass ich das ärztlich abklären lassen soll.',
    `Meine Frage: ${wunsch || '(hier Frage ergänzen)'}`,
    `Mein Trainingsplan:\n${d.plan}`, `Meine Leistungen der letzten drei Monate:\n${d.leistung}`,
    d.volumen && `Sätze pro Muskel in den letzten 7 Tagen: ${d.volumen}`, d.phase, d.pause && `Auszeiten in den letzten sechs Wochen: ${d.pause}. Berücksichtige das bei deinem Rat.`, d.momentum && `Momentum in meiner App: ${d.momentum}`, d.aktiv && `Andere Aktivitäten in den letzten 7 Tagen: ${d.aktiv}`, d.essen && `Essen: ${d.essen}`, d.suppl && `Supplemente, die ich nehme: ${d.suppl}`, d.gewicht && `Körpergewicht: ${d.gewicht}${d.modus ? `, Ziel: ${d.modus}` : ''}`,
  ].filter(Boolean).join('\n\n');
  if (art === 'plan') return [
    'Du bist mein Krafttrainer. Passe meinen Trainingsplan an oder erstelle einen neuen.',
    `Mein Wunsch: ${wunsch || 'Prüfe meinen Plan und verbessere ihn, wo es sinnvoll ist.'}`,
    [`Mein aktueller Plan:\n${d.plan}`, d.phase, d.pause && `Auszeiten in den letzten sechs Wochen: ${d.pause}.`].filter(Boolean).join('\n'), `Meine Leistungen der letzten drei Monate:\n${d.leistung}`, d.geraete,
    'Nimm möglichst Übungen aus der Liste und übernimm ihre id. Satzpausen 120 bis 180 Sekunden. Begründe die Änderungen in höchstens fünf Sätzen.',
    `${EIN_BLOCK}\n${block({ typ: 'trainingsplan', tage: [{ name: 'Oberkörper A', wochentag: 'Montag', uebungen: [{ id: 'hs-brust', name: 'Brustpresse', saetze: 3, wdh_von: 6, wdh_bis: 10, pause_s: 150 }] }] })}`,
  ].join('\n\n');
  if (art === 'essensplan') return [
    `Erstelle mir einen Essensplan für sieben Tage. Ziel pro Tag: ${d.ziel}.`,
    `Meine Wünsche: ${wunsch || 'einfach zu kochen, normale Zutaten aus dem Supermarkt'}`,
    ...(d.suppl ? [`Supplemente, die ich schon nehme: ${d.suppl}`] : []),
    'Gib alle Zutaten roh gewogen in Gramm an, dazu die Nährwerte pro 100 g. Jeder Tag soll Kalorien und Eiweiß auf etwa 5 % genau treffen. Rechne das nach, bevor du antwortest.',
    `${EIN_BLOCK}\n${block({ typ: 'essensplan', tage: [{ wochentag: 'Montag', mahlzeiten: [{ mahlzeit: 'Frühstück', name: 'Haferflocken mit Quark', zutaten: [{ name: 'Haferflocken', gramm: 70, kcal_100: 348, eiweiss_100: 13.2, kh_100: 53.3, fett_100: 6.7 }] }] }] })}`,
    'Als Mahlzeit nur Frühstück, Mittagessen, Abendessen oder Snack verwenden.',
  ].join('\n\n');
  if (art === 'teller') return [
    'Auf dem Foto ist mein Essen. Bestimme die einzelnen Zutaten und ihr Gewicht.',
    'Zeigt das Foto stattdessen eine Packung mit Nährwerttabelle: Lies die Werte pro 100 g genau ab, nimm das Produkt als einzige Zutat und schreib "etikett": true dazu. Fehlt die gegessene Menge, frag mich danach.',
    d.gesamt ? `Gewogen, ohne Geschirr: ${d.gesamt} g insgesamt. Teile genau dieses Gewicht auf die Zutaten auf.` : 'Ich habe nicht gewogen. Schätze die Mengen und sag dazu, wie unsicher das ist.',
    wunsch ? `Zubereitung: ${wunsch}` : 'Wenn Fett, Soße oder Zubereitung unklar sind, frag mich zuerst, bevor du den Block schreibst.',
    'Benenne Zutaten so, wie sie in deutschen Nährwerttabellen stehen, zum Beispiel "Reis gekocht" oder "Hähnchen Brustfilet gebraten". Öl und Soßen sind eigene Zutaten.',
    'Gib auch Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren je 100 g an. Kennst du einen davon nicht, lass das Feld weg und schreib nicht 0.',
    `${EIN_BLOCK}\n${block({ typ: 'teller', zutaten: [{ name: 'Reis gekocht', gramm: 180, kcal_100: 117, eiweiss_100: 3.3, kh_100: 24.8, zucker_100: 0.1, fett_100: 0.4, gesaettigt_100: 0.1, ballaststoffe_100: 0.6, salz_100: 0.02 }] })}`,
  ].join('\n\n');
  if (art === 'altdaten') return [
    'Ich schicke dir Screenshots aus meiner bisherigen Fitness-App. Lies alle Trainings mit Datum, Übungen, Sätzen, Gewicht und Wiederholungen ab, dazu alle Einträge zum Körpergewicht.',
    `Regeln:\n- Erfinde nichts. Was du nicht sicher lesen kannst, lässt du weg und nennst es mir über dem Block.\n- Fehlt das Jahr, nimm das jüngste mögliche Datum. Heute ist ${d.heute}.\n- Gewichte in kg. Bei Hanteln das Gewicht einer Hantel.\n- Passt eine Übung eindeutig zu meiner Liste, übernimm die id. Sonst id auf null setzen und den Originalnamen lassen.`,
    wunsch && `Hinweise: ${wunsch}`, d.geraete,
    `${EIN_BLOCK}\n${block({ typ: 'altdaten', trainings: [{ datum: '2026-11-03', name: 'Oberkörper', uebungen: [{ id: 'lh-bank', name: 'Bankdrücken', saetze: [{ kg: 80, wdh: 8 }, { kg: 80, wdh: 7 }] }] }], gewicht: [{ datum: '2026-11-03', kg: 81.5 }] })}`,
  ].filter(Boolean).join('\n\n');
  return '';
}
