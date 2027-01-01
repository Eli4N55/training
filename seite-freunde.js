// Der Bereich „Freunde“: Liste, eigener Code, Hinzufügen und Vorschau. Gerechnet und geprüft wird in freunde.js, gesendet und geholt in abgleich.js.
import * as L from './logik.js';
import * as FR from './freunde.js';
import { SERVER } from './postfach.js';
import {
  ich,
  freund,
  jetztStand,
  speichern,
  holen,
  profil,
  neuesFachNehmen,
  melden,
  stoerung,
  stumm,
  bizGeht,
  bizAn,
  bizepsGeben,
  bizVon,
} from './abgleich.js';
import { kaertchen } from './kaertchen.js';
import { qrBild } from './qr.js';
import { ARTEN } from './uebungen.js';
import { flamme } from './bild.js';
import { iso, fmt, $, esc, sym, mehrzahl, S, V, A, BL, I, W, H } from './zustand.js';
import { toast, frage } from './daten.js';
import { einstKnopf, feld } from './bausteine.js';
import { kameraStart, kameraStopp } from './lebensmittel.js';
import { zeichne, blatt, oeffne, zu, alleZu } from './zeichnen.js';

const heisst = s => `<b class="fname">${esc(s.name)}</b>`;

/* ---------- Bausteine ---------- */
// Das Profilbild, sonst Emoji oder Anfangsbuchstabe in der Farbe.
const kopf = s => {
  const f = s.bild;
  return f
    ? `<img class="fkreis" src="${esc(f)}" alt="">`
    : `<i class="fkreis ${s.emoji ? 'emo' : ''}" style="--f:${FR.FARBEN[s.farbe] || FR.FARBEN[0]}" aria-hidden="true">${FR.EMOJIS[s.emoji] || esc([...(s.name || '?')][0].toUpperCase())}</i>`;
};
const meins = (p = ich()) => kopf({ name: FR.nameSauber(p.name), emoji: p.emoji, farbe: p.farbe, bild: p.foto });
// Der Stand gilt für die Woche, in der er entstand. Ist er älter, steht das dabei, sonst sähe eine alte Woche wie die jetzige aus.
const wocheHeisst = mo => {
  const n = L.abstand(mo, L.montag(iso())) / 7;
  return n <= 0 ? 'diese Woche' : n === 1 ? 'letzte Woche' : `Woche ab ${L.tagMonat(mo)}`;
};
const vonBis = ([g, p]) => (p ? `${g} von ${p}` : fmt(g)),
  alter = s => `Stand ${L.relativ(iso(new Date(s.zeit)))}`;
const brennt = s => s.serie > 0 && L.abstand(s.mo, L.montag(iso())) <= 7; // Nach mehr als einer Woche weiß niemand, ob die Flamme noch an ist
const flammeKlein = s =>
  `<span class="fflamme ${brennt(s) ? 'an' : ''}" role="img" aria-label="${mehrzahl(s.serie, 'Training', 'Trainings')} am Stück">${brennt(s) ? flamme() : sym('flamme')}<b>${fmt(s.serie)}</b></span>`;
const punkte = ([g, p]) =>
  `<span class="fpunkte" aria-hidden="true">${Array.from({ length: Math.min(7, Math.max(g, p)) }, (_, i) => `<i class="${i < g ? 'an' : ''}"></i>`).join('')}</span>`;
const balken = s =>
  `<div class="fwochen" role="img" aria-label="Trainings je Woche: ${s.wochen.map((w, i) => `ab ${L.tagMonat(L.plus(s.mo, (i - 4) * 7))} ${vonBis(w)}`).join(', ')}">${s.wochen
    .map(([g, p], i) => {
      const max = Math.max(1, ...s.wochen.flat());
      return `<div class="${i === 4 ? 'jetzt' : ''}"><b>${p ? `${g}/${p}` : g || '–'}</b><span><u style="height:${(p / max) * 100}%"></u><i style="height:${(g / max) * 100}%"></i></span><small>${L.tagMonat(L.plus(s.mo, (i - 4) * 7))}</small></div>`;
    })
    .join('')}</div>`;
const werte = l => `<div class="ewerte">${l.map(([z, t]) => `<p><b>${z}</b><span>${t}</span></p>`).join('')}</div>`;
const dauerWert = m =>
  m < 60 ? [fmt(m), m === 1 ? 'Minute' : 'Minuten'] : [`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, 'Stunden'];
const satzWort = b =>
  b.art === 'cardio'
    ? `${b.w} Min.${b.kg ? `, ${fmt(b.kg, 2)} km` : ''}`
    : b.art === 'zeit'
      ? `${b.w} s${b.kg ? ` mit ${fmt(b.kg, 2)} kg` : ''}`
      : b.art === 'zusatz' && !b.kg
        ? `${b.w} Wdh.`
        : `${fmt(b.kg, 2)} ${ARTEN[b.art].kg} × ${b.w}`;
// Alles, was jemand teilt. Dieselbe Ansicht für die Vorschau, die Details und „Das sehen deine Freunde“
const ansicht =
  s => `<div class="fansicht"><section class="tafel"><div class="zeile fwoche"><div><h2>${vonBis(s.wochen[4])}</h2><p class="leise">${s.wochen[4][1] ? 'Trainings ' : s.wochen[4][0] === 1 ? 'Training ' : 'Trainings '}${wocheHeisst(s.mo)}</p></div>${flammeKlein(s)}</div>${balken(s)}</section>
    ${werte([
      [fmt(s.serie), 'am Stück'],
      [fmt(s.gesamt), s.gesamt === 1 ? 'Training' : 'Trainings'],
    ])}
    ${
      s.letztes
        ? `<section class="tafel"><p class="leise klein">Letztes Training</p><h2 class="fletzt">${esc(s.letztes.name)}</h2><p class="leise">${L.langDatum(s.letztes.d)}</p><ul class="uebersicht">${[
            s.letztes.min && ['Dauer', dauerWert(s.letztes.min).join(' ')],
            ['Sätze', fmt(s.letztes.saetze)],
            s.letztes.kg && ['Bewegt', `${fmt(s.letztes.kg)} kg`],
          ]
            .filter(Boolean)
            .map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`)
            .join('')}</ul></section>`
        : ''
    }
    ${s.beste?.length ? `<section class="tafel"><p class="leise klein">Beste Sätze aus acht Wochen</p><ul class="uebersicht">${s.beste.map(b => `<li><span>${esc(b.name)}</span><b>${satzWort(b)}</b></li>`).join('')}</ul></section>` : ''}</div>`;

/* ---------- Der Bereich ---------- */
const schalter = (i, t, u, an) =>
  `<label class="schalter"><span>${t}<br><small class="leise">${u}</small></span><input type="checkbox" data-i="${i}" ${an ? 'checked' : ''}></label>`;
// Eigenes Bild, Emoji und Farbe
const aussehen =
  p => `<div class="fkopf2 ffoto"><label>${meins(p)}<span class="fplus">${sym('plus', 's')}</span><input type="file" accept="image/*" data-i="fmein" aria-label="Dein Profilbild wählen"></label><p>${p.foto ? '<button class="fwort" data-a="fmein-weg">Foto entfernen</button>' : '<b>Dein Profilbild</b>'}<span class="leise klein">${!p.fotoan ? 'Das Foto bleibt auf deinem Handy. Freunde sehen dein Emoji und deine Farbe.' : SERVER && p.auto ? 'Im QR-Code ist Platz für Emoji und Farbe. Das Foto kommt danach von selbst bei Freunden an.' : 'In der App sehen Freunde dein Emoji und deine Farbe. Das Foto steht nur auf dem Bild mit deinem Code.'}</span></p></div>
    <div class="paar faufnahme"><label class="knopf zwei kl">Foto aufnehmen<input type="file" accept="image/*" capture="user" data-i="fmein"></label><label class="knopf zwei kl">Aus Galerie<input type="file" accept="image/*" data-i="fmein"></label></div>${p.foto ? schalter('ffotoan', 'Foto für Freunde', `Auf dem Bild mit deinem Code${SERVER ? ' und bei automatischem Teilen' : ''}`, p.fotoan) : ''}
    <div class="fwahl" role="group" aria-label="Emoji">${FR.EMOJIS.map((e, i) => `<button data-a="femoji" data-n="${i}" aria-pressed="${p.emoji === i}" aria-label="${e || 'Anfangsbuchstabe'}">${e || esc([...(FR.nameSauber(p.name) || 'A')][0].toUpperCase())}</button>`).join('')}</div>
    <div class="fwahl ffarben" role="group" aria-label="Farbe">${FR.FARBEN.map((f, i) => `<button data-a="ffarbe" data-n="${i}" style="--f:${f}" aria-pressed="${p.farbe === i}" aria-label="${['Blau', 'Türkis', 'Grün', 'Orange', 'Rot', 'Pink', 'Lila', 'Grau'][i]}"></button>`).join('')}</div>`;
const autoTeil = p =>
  !SERVER
    ? ''
    : `<section class="fsehen"><h3>Von selbst aktualisieren</h3>${schalter('fauto', 'Automatisch teilen', 'Freunde bekommen deinen neuen Stand ohne neuen Code', p.auto)}<p class="leise klein fauto">${p.auto ? 'Dein Handy verschlüsselt alles, bevor es auf den Server geht. Lesen kann es nur, wer deinen Code hat.' : 'Aus heißt: Auf dem Server liegt nichts von dir. Freunde sehen Neues erst mit einem neuen Code.'}</p>${p.auto && ich()?.auto ? '<button class="knopf zwei kl" data-a="ftrennen">Alle Freunde trennen</button>' : ''}</section>`;
const felder =
  p => `<div id="fich">${aussehen(p)}</div>${feld('Dein Name', 'fname', p.name, `maxlength="${FR.NAMELANG}" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" placeholder="So sehen dich deine Freunde"`)}
    <section class="fsehen"><h3>Das sehen Freunde immer</h3><p class="leise">Deine Trainings in dieser Woche und in den vier Wochen davor, wie viele am Stück und wie viele insgesamt.</p>
    ${schalter('fletztes', 'Letztes Training', 'Name, Tag, Dauer, Sätze und bewegtes Gewicht', p.letztes)}${schalter('fbeste', 'Beste Sätze', 'Von den drei Übungen, die du am häufigsten machst', p.beste)}</section><div id="fautoteil">${autoTeil(p)}</div>
    <p class="hinweis fnie">${sym('haken', 's')}<span><b>Nie dabei:</b> Körpergewicht, Essen, Krankheit, Muskelkater, Befinden und Notizen.</span></p>`;
const entwurf = () =>
  (V.fneu ||= ich()
    ? { ...ich() }
    : { id: FR.neueId(), name: '', letztes: true, beste: false, emoji: 0, farbe: 0, fotoan: true, ...(SERVER ? { auto: true } : {}) });
const bizeps = (s, gross) =>
  !bizGeht(s)
    ? ''
    : gross
      ? `<button class="knopf zwei fbizgross" data-a="fbizeps" data-id="${s.id}" aria-pressed="${bizAn(s)}"><i aria-hidden="true">💪</i>${bizAn(s) ? 'Bizeps gegeben' : 'Bizeps geben'}</button>`
      : `<button class="fbiz" data-a="fbizeps" data-id="${s.id}" aria-pressed="${bizAn(s)}" aria-label="Bizeps für das letzte Training von ${esc(s.name)}"><i aria-hidden="true">💪</i></button>`;
const zeile = s =>
  `<li class="${bizGeht(s) ? 'mitbiz' : ''}"><button class="r freund" data-a="freund" data-id="${s.id}">${kopf(s)}<span class="t">${heisst(s)}<span>${vonBis(s.wochen[4])} ${wocheHeisst(s.mo)}</span>${punkte(s.wochen[4])}</span><span class="frechts">${flammeKlein(s)}<small class="leise">${L.relativ(iso(new Date(s.zeit)))}</small></span></button>${bizeps(s)}</li>`;
// Wer dem letzten eigenen Training einen Bizeps gegeben hat
const gefeiertVon = s => {
  const l = bizVon(s.gesamt).map(f => esc(f.name));
  return l.length
    ? `<p class="fgefeiert"><i aria-hidden="true">💪</i><span><b>${l.length > 3 ? `${l.slice(0, 2).join(', ')} und ${l.length - 2} weitere` : l.join(', ').replace(/, ([^,]*)$/, ' und $1')}</b> ${l.length > 1 ? 'feiern' : 'feiert'} dein letztes Training</span></p>`
    : '';
};
// Ein Scan reicht, wenn beide automatisch teilen
const beide = s => SERVER && !!s.fach;
export function freundeSeite() {
  const oben = `<div class="kopf"><h1>Freunde</h1>${einstKnopf()}</div>`,
    l = FR.sortiert(S.freunde.l);
  const freunde = l.length ? `<ul class="liste fliste">${l.map(zeile).join('')}</ul>` : '';
  if (!ich())
    return `${oben}<p class="fstart">Zeig Freunden, wie oft du trainierst, und sieh, wie es bei ihnen läuft. Ohne Konto, nur mit einem Code.</p>${freunde}<section class="tafel fprofil">${felder(entwurf())}<button class="knopf" data-a="fprofil-ok">Los geht’s</button></section><button class="knopf zwei" data-a="blatt" data-w="fdazu">${sym('plus', 's')}Hinzufügen</button>`;
  const s = jetztStand();
  if (SERVER) queueMicrotask(holen);
  return `${oben}<div class="paar fknoepfe"><button class="knopf" data-a="blatt" data-w="fcode">${sym('qr', 's')}Mein Code</button><button class="knopf zwei" data-a="blatt" data-w="fdazu">${sym('plus', 's')}Hinzufügen</button></div>
      ${SERVER && ich().auto === undefined ? `<section class="tafel ffrage"><h2>Von selbst aktualisieren?</h2><p class="leise">Dann sehen Freunde deinen neuen Stand ohne neuen Code${ich().foto && ich().fotoan ? ', dazu dein Profilbild' : ''}. Dein Handy verschlüsselt alles, bevor es auf den Server geht.</p><div class="paar"><button class="knopf zwei kl" data-a="fauto-wahl" data-w="">Nein</button><button class="knopf kl" data-a="fauto-wahl" data-w="1">Einschalten</button></div></section>` : ''}
      ${freunde || `<section class="tafel fleer">${sym('freunde')}<h2>Noch keine Freunde</h2><p class="leise">Zeig deinen Code oder scann den von einem Freund.${SERVER && ich().auto ? ' Einer von euch reicht.' : ''}</p></section>`}
      <h3 class="fzwischen">Das sehen deine Freunde</h3><ul class="liste fliste"><li><button class="r freund" data-a="fprofil-auf">${meins({ ...ich(), foto: SERVER && ich().auto && ich().fotoan ? ich().foto : '' })}<span class="t">${heisst(s)}<span>${vonBis(s.wochen[4])} diese Woche</span>${punkte(s.wochen[4])}</span><span class="frechts">${flammeKlein(s)}<small class="fwort">Ändern</small></span></button></li></ul>${gefeiertVon(s)}
      ${l.length ? `<p class="leise klein ffuss">${!SERVER || !l.some(f => f.fach) ? 'Den neuen Stand siehst du, wenn ihr eure Codes wieder austauscht.' : stoerung ? 'Gerade kommt nichts Neues an. Du siehst die letzten Stände.' : 'Neue Stände kommen von selbst.'}</p>` : ''}`;
}

/* ---------- Blätter ---------- */
// Was beim Lesen herauskommt, steht in einem Satz da. Nur ein neuer Stand lässt sich annehmen.
const LESEN = {
  keiner: 'Darin ist kein Code. Kopier die ganze Nachricht mit dem Link.',
  kaputt: 'Der Code ist nicht vollständig oder beschädigt. Lass ihn dir noch einmal schicken.',
  neuer: 'Der Code kommt aus einer neueren Version der App. Such in den Einstellungen nach einem Update.',
};
const LAGE = {
  ich: s => ['Das bist du', `Das ist dein eigener Code, ${s.name}. Zeig ihn einem Freund, dann sieht er deinen Stand.`],
  gleich: s => ['Schon da', `Den Stand von ${s.name} hast du schon.`],
  alt: s => ['Älterer Stand', `Von ${s.name} hast du schon einen neueren Stand. Der bleibt.`],
  neuer: s => ['Neuer Stand', `${s.name} kennst du schon. Das hier ist neuer.`],
  brief: s => [
    'Ist das dein Freund?',
    `Jemand hat deinen Code gescannt und heißt hier ${s.name}. So jemanden kennst du schon, aber mit einem anderen Code. Nimm nur an, wenn du weißt, dass er es ist.`,
  ],
  neu: s => ['Neuer Freund', `${s.name} möchte den Trainingsstand mit dir teilen.`],
};
function zeige(t) {
  // Text aus Scan, Bild, Nachricht oder Link
  const r = FR.lies(t);
  if (r.fehler) return LESEN[r.fehler];
  kameraStopp();
  while (['fdazu', 'feinf', 'fvor'].includes(V.blatt.at(-1)?.typ)) V.blatt.pop();
  oeffne('fvor', { stand: r.stand, lage: FR.einordnen(r.stand, S.freunde) });
  return '';
}
Object.assign(BL, {
  fcode() {
    const s = jetztStand(),
      l = FR.link(s);
    return {
      nach: () => {
        karteZeigen(s, l);
      },
      t: 'Mein Code',
      r: `<button class="fqr" data-a="fgross" aria-pressed="false" aria-label="Code größer oder kleiner zeigen"><img class="fkarte" alt="Karte mit deinem Namen und dem QR-Code">${qrBild(l, 'QR-Code mit deinem Stand', FR.FARBEN[s.farbe])}</button><p class="fqrtext"><span class="leise">Dein Freund tippt auf Hinzufügen und hält die Kamera auf den Code. ${s.fach ? 'Du musst nicht zurückscannen. ' : ''}Tipp darauf, dann wird er größer.</span></p>
        <p class="leise klein fdrin">Im Code: ${['Trainings der letzten fünf Wochen', s.letztes && 'letztes Training', s.beste?.length && 'beste Sätze'].filter(Boolean).join(', ')}.</p>${s.fach ? '<p class="leise klein fdrin">Mit diesem Code bekommt dein Freund auch neue Stände und kann sich bei dir eintragen. Gib ihn nur Leuten, denen du das zeigen willst.</p>' : ''}`,
      f: `<button class="knopf" data-a="fschicken">Teilen</button>`,
    };
  },
  fdazu: () => ({
    t: 'Freund hinzufügen',
    r: `<div class="kamera qr"><video playsinline muted aria-label="Kamerabild"></video></div><p id="kamerainfo" class="leise finfo" aria-live="polite">Die Kamera geht auf …</p><div class="paar"><button class="knopf zwei kl" data-a="licht" id="licht" hidden>${sym('licht', 's')}Licht</button><label class="knopf zwei kl">Bild vom Code wählen<input type="file" accept="image/*" data-i="fbild" hidden></label></div>`,
    f: '<button class="knopf zwei" data-a="blatt" data-w="feinf">Nachricht einfügen</button>',
    nach: p =>
      kameraStart(p, {
        qr: true,
        hilfe: 'Halte die Kamera auf den QR-Code.',
        ohne: 'Bis dahin geht ein Bild vom Code oder „Nachricht einfügen“.',
        zu: 'Die Kamera lässt sich hier nicht öffnen. Nimm ein Bild vom Code oder füg die Nachricht ein.',
        // Ein fremder Code vor der Kamera: Der Hinweis steht unter dem Bild, die Kamera läuft weiter
        passt: t => {
          const { fehler } = FR.lies(t),
            e = $('#kamerainfo');
          if (fehler && e)
            e.textContent =
              fehler === 'keiner' ? 'Das ist kein Code aus dieser App. Halte die Kamera auf den Code von deinem Freund.' : LESEN[fehler];
          return !fehler;
        },
        gefunden: zeige,
      }),
  }),
  feinf: p => ({
    t: 'Nachricht einfügen',
    r: `<p>Kopier die ganze Nachricht von deinem Freund und füg sie hier ein.</p><label class="feld feinf"><span>Nachricht</span><textarea data-i="ftext" rows="6" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Lange tippen, dann Einsetzen">${esc(p.text || '')}</textarea></label><p id="ffehler" class="hinweis warn" role="alert" ${p.fehler ? '' : 'hidden'}>${esc(p.fehler || '')}</p>`,
    f: '<button class="knopf" data-a="feinf-ok">Weiter</button>',
  }),
  fvor: ({ stand: s, lage, brief }) => {
    const [t, x] = LAGE[brief ? 'brief' : lage](s),
      geht = lage === 'neu' || lage === 'neuer';
    return {
      t,
      r: `<div class="fkopf2">${kopf(s)}<p>${heisst(s)}<span class="leise">${alter(s)}</span></p></div><p class="fsatztext">${esc(x)}${geht && !brief && beide(s) && ich()?.auto ? ` Nimmst du an, sieht ${esc(s.name)} auch deinen Stand.` : ''}</p>${geht ? ansicht(s) : ''}`,
      f: geht
        ? '<div class="paar"><button class="knopf zwei" data-a="fvor-nein">Ablehnen</button><button class="knopf" data-a="fvor-ok">Annehmen</button></div>'
        : '<button class="knopf" data-a="zu">Schließen</button>',
    };
  },
  fzurueck: ({ id }) => {
    const s = freund(id);
    if (s && beide(s) && !ich())
      return {
        t: `${s.name} ist dabei`,
        r: `<div class="fdabei">${kopf(s)}<h2>Soll ${esc(s.name)} dich auch sehen?</h2><p class="leise">Sag nur noch, wie du heißt. Dein Stand geht dann von selbst an ${esc(s.name)}, ein Code ist nicht nötig.</p></div>`,
        f: '<div class="stapel"><button class="knopf" data-a="fzurueck">Profil anlegen</button><button class="knopf zwei" data-a="ffertig">Nicht jetzt</button></div>',
      };
    return {
      t: s ? `${s.name} ist dabei` : 'Gespeichert',
      r: `<div class="fdabei">${s ? kopf(s) : ''}<h2>Willst du deinen Code zurückzeigen?</h2><p class="leise">Dann sieht ${esc(s?.name || 'dein Freund')} auch deinen Stand. Sonst folgst nur du.</p></div>`,
      f: '<div class="stapel"><button class="knopf" data-a="fzurueck">Meinen Code zeigen</button><button class="knopf zwei" data-a="ffertig">Nicht jetzt</button></div>',
    };
  },
  freund: ({ id }) => {
    const s = freund(id);
    return s
      ? {
          t: s.name,
          r: `<div class="fkopf2 ffoto">${kopf(s)}<p><span class="leise">${alter(s)}${SERVER && s.fach ? (stumm.has(s.fach) ? ', gerade ohne Aktualisierung' : ', kommt von selbst') : ''}</span></p></div>${s.melde && ich()?.auto ? `<p class="leise klein fmelde">${esc(s.name)} hat deinen Stand noch nicht. Er geht raus, sobald ihr beide Internet und die neueste Version habt.</p>` : ''}${bizeps(s, true)}${ansicht(s)}<button class="knopf weg fweg" data-a="ffolgen-weg" data-id="${s.id}">Nicht mehr folgen</button>`,
        }
      : { t: 'Freund', r: '<p class="leise">Diesem Freund folgst du nicht mehr.</p>' };
  },
  fprofil: () => {
    const p = entwurf();
    return {
      t: 'Was Freunde sehen',
      r: `<div class="fprofil">${felder(p)}</div><h3 class="fzwischen">So sieht es aus</h3><div id="fprobe">${probe()}</div>`,
      f: '<button class="knopf" data-a="fprofil-ok">Speichern</button>',
    };
  },
});
const probe = () => ansicht(jetztStand({ ...entwurf(), name: FR.nameSauber(entwurf().name) || 'Du' }));

/* ---------- Aktionen ---------- */
// Das Kärtchen, siehe kaertchen.js. Gezeigt und verschickt wird dasselbe Bild. Es entsteht gleich beim Öffnen, weil Teilen auf dem iPhone sofort nach dem Tippen kommen muss.
let karte = null;
async function karteZeigen(s, l) {
  if (karte) URL.revokeObjectURL(karte.url);
  karte = null;
  try {
    const datei = await kaertchen(
      {
        name: s.name,
        zeichen: FR.EMOJIS[s.emoji] || [...s.name][0].toUpperCase(),
        farbe: FR.FARBEN[s.farbe],
        foto: ich().fotoan ? ich().foto : '',
      },
      l
    );
    karte = { l, datei, url: URL.createObjectURL(datei) };
    const b = $('.fkarte');
    if (b) b.src = karte.url;
  } catch (e) {
    console.warn(e);
    $('.fqr')?.classList.add('gross');
  } // Dann bleibt wenigstens der QR-Code
}
async function schicken() {
  const t = `Mein Trainingsstand:\n${karte?.l || FR.link(jetztStand())}\n\nÖffne Training und tippe auf Freunde, Hinzufügen. Dann wähl das Bild vom Code oder füg diese ganze Nachricht ein.`,
    files = karte && [karte.datei];
  // Bild und Text zusammen. Manche Apps schicken nur eines davon, jedes reicht allein.
  if (files && navigator.canShare?.({ files, text: t }))
    try {
      return await navigator.share({ files, text: t });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  if (navigator.share)
    try {
      return await navigator.share({ text: t });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  try {
    await navigator.clipboard.writeText(t);
    toast('Die Nachricht ist kopiert. Füg sie in einen Chat ein.');
  } catch {
    toast('Teilen geht hier nicht. Zeig stattdessen den QR-Code.');
  }
}
Object.assign(A, {
  freund: ({ id }) => oeffne('freund', { id }),
  fbizeps: async ({ id }) => {
    const f = freund(id);
    if (!f) return;
    if (!ich()?.auto) return toast('Dafür muss „Automatisch teilen“ an sein. Du findest es bei deinem Profil.');
    if (!(await bizepsGeben(f))) return;
    const an = bizAn(freund(id));
    if (V.blatt.length) blatt();
    zeichne();
    const b = $(`${V.blatt.length ? '#blatt' : '#inhalt'} [data-a=fbizeps][data-id="${id}"]`);
    b?.focus({ preventScroll: true });
    if (an) b?.classList.add('neu');
    toast(an ? `Bizeps für ${f.name} 💪` : 'Bizeps zurückgenommen');
  },
  fschicken: schicken,
  fgross: () => {
    const k = $('.fqr');
    k.setAttribute('aria-pressed', k.classList.toggle('gross'));
  },
  'fprofil-auf': () => {
    V.fneu = null;
    oeffne('fprofil');
  },
  'fprofil-ok': async () => {
    const e = entwurf(),
      name = FR.nameSauber(e.name);
    if (!name) {
      toast('Schreib erst deinen Namen in das Feld.');
      return $('[data-i=fname]')?.focus();
    }
    const neu = !ich(),
      an = e.auto && !ich()?.auto;
    const warten = S.freunde.l.filter(f => f.melde);
    if (!e.auto && warten.length) S.freunde = { ...S.freunde, l: S.freunde.l.map(f => ({ ...f, melde: undefined })) };
    if (!(await profil({ ...e, name }))) return;
    V.fneu = null;
    if (V.fcodedanach && e.auto && warten.length) {
      V.fcodedanach = false;
      zeichne(true);
      return toast(`${warten.at(-1).name} bekommt jetzt auch deinen Stand.`);
    }
    if (V.blatt.length) zu();
    else if (V.fcodedanach) {
      V.fcodedanach = false;
      oeffne('fcode');
    }
    zeichne(neu);
    if (!neu) toast(an && S.freunde.l.length ? 'Zeig Freunden noch einmal deinen Code. Danach geht es von selbst.' : 'Gespeichert');
  },
  'feinf-ok': () => {
    const p = V.blatt.at(-1);
    p.text ||= $('[data-i=ftext]')?.value || '';
    p.fehler = zeige(p.text);
    if (p.fehler) blatt();
  },
  'fvor-nein': () => {
    const { brief, stand } = V.blatt.at(-1);
    if (brief) speichern(FR.abweisen(S.freunde, [stand]));
    zu();
    zeichne();
    toast('Abgelehnt, nichts gespeichert');
  },
  'fvor-ok': async () => {
    const { stand: s, lage, brief } = V.blatt.at(-1);
    if (lage === 'neu' && S.freunde.l.length >= FR.HOECHSTENS) return toast(`Mehr als ${FR.HOECHSTENS} Freunde gehen nicht.`);
    const alt = S.freunde,
      gleich = beide(s) && !!ich()?.auto && !brief; // Der eigene Code geht von selbst zurück, siehe abgleich.js
    if (!(await speichern(FR.annehmen(alt, gleich ? { ...s, melde: true } : s)))) {
      S.freunde = alt;
      return;
    }
    V.tab = 'freunde';
    V.training = false;
    V.blatt.pop();
    if (gleich) melden(true);
    if (lage === 'neu' && gleich) {
      blatt(true);
      zeichne(true);
      toast(`${s.name} ist dabei und bekommt auch deinen Stand.`);
    } else if (lage === 'neu') {
      zeichne(true);
      oeffne('fzurueck', { id: s.id });
    } else {
      blatt(true);
      zeichne();
      toast(`Stand von ${s.name} aktualisiert`);
    }
  },
  fzurueck: () => {
    const { id } = V.blatt.pop(),
      s = freund(id);
    if (ich()) return oeffne('fcode');
    if (s && beide(s)) speichern({ ...S.freunde, l: S.freunde.l.map(f => (f.id === id ? { ...f, melde: true } : f)) });
    V.fcodedanach = true;
    blatt(true);
    zeichne(true);
    $('[data-i=fname]')?.focus();
    toast('Sag erst, wie du heißt und was Freunde sehen.');
  },
  ffertig: () => {
    alleZu();
    zeichne();
  },
  'ffolgen-weg': async ({ id }) => {
    const s = freund(id);
    if (
      !s ||
      !(await frage(
        `${s.name} nicht mehr folgen?`,
        'Der Stand wird von deinem Handy gelöscht. Mit einem neuen Code geht es jederzeit wieder.',
        'Nicht mehr folgen',
        'rot'
      ))
    )
      return;
    await speichern(FR.abweisen({ ...S.freunde, l: S.freunde.l.filter(f => f.id !== id) }, [s]));
    zu();
    zeichne();
    toast(`Du folgst ${s.name} nicht mehr`, () => {
      if (freund(id)) return;
      speichern(FR.annehmen(S.freunde, s));
      zeichne();
    });
  },
});
const neuMalen = (q, n) => {
  const e = entwurf();
  $('#fich').innerHTML = aussehen(e);
  $('#fautoteil').innerHTML = autoTeil(e);
  if (q) $(n === undefined ? q : `${q}[data-n="${n}"]`)?.focus({ preventScroll: true });
};
Object.assign(A, {
  femoji: ({ n }) => {
    entwurf().emoji = +n;
    neuMalen('[data-a=femoji]', n);
  },
  ffarbe: ({ n }) => {
    entwurf().farbe = +n;
    neuMalen('[data-a=ffarbe]', n);
  },
  'fmein-weg': () => {
    delete entwurf().foto;
    neuMalen('[data-i=fmein]');
  },
  'fauto-wahl': async ({ w }) => {
    if (!(await profil({ ...ich(), auto: !!w }))) return;
    zeichne();
    toast(
      !w
        ? 'Bleibt aus. Du kannst es unter Ändern einschalten.'
        : S.freunde.l.length
          ? 'Zeig Freunden noch einmal deinen Code. Danach geht es von selbst.'
          : 'Eingeschaltet'
    );
  },
  ftrennen: async () => {
    if (
      !(await frage(
        'Alle Freunde trennen?',
        'Dein bisheriger Code gilt dann nicht mehr. Freunde behalten, was sie schon haben, sehen aber nichts Neues. Wem du wieder etwas zeigen willst, dem gibst du deinen neuen Code.',
        'Trennen',
        'rot'
      ))
    )
      return;
    const neu = await neuesFachNehmen();
    if (!neu) return;
    Object.assign(entwurf(), { geheim: neu.geheim, fach: neu.fach, key: neu.key, brief: undefined });
    toast('Getrennt. Dein neuer Code ist fertig.');
  },
});
Object.assign(I, {
  fname: v => {
    entwurf().name = v;
    if (!entwurf().foto) $('#fich').innerHTML = aussehen(entwurf());
  },
  ftext: v => {
    const p = V.blatt.at(-1);
    p.text = v;
    p.fehler = '';
    $('#ffehler').hidden = true;
  },
});
// Das Foto wird zum kleinen Quadrat aus der Mitte. So braucht es kaum Platz und verliert Ort und Aufnahmezeit. Ist es zu groß, wird es gröber, bis es passt.
async function quadrat(datei) {
  const url = URL.createObjectURL(datei);
  try {
    const b = new Image();
    b.src = url;
    await b.decode();
    const k = Math.min(b.naturalWidth, b.naturalHeight),
      c = document.createElement('canvas'),
      x = c.getContext('2d');
    for (const [g, q] of [
      [240, 0.82],
      [240, 0.68],
      [208, 0.68],
      [176, 0.64],
      [144, 0.6],
      [112, 0.5],
    ]) {
      c.width = c.height = g;
      x.fillStyle = '#fff';
      x.fillRect(0, 0, g, g);
      x.drawImage(b, (b.naturalWidth - k) / 2, (b.naturalHeight - k) / 2, k, k, 0, 0, g, g);
      const f = c.toDataURL('image/jpeg', q);
      if (FR.bildOk(f)) return f;
    }
    throw Error('Foto zu groß');
  } finally {
    URL.revokeObjectURL(url);
  }
}
const umlegen = k => el => {
  entwurf()[k] = el.checked;
  const o = $('#fprobe');
  if (o) o.innerHTML = probe();
};
Object.assign(W, {
  fletztes: umlegen('letztes'),
  fbeste: umlegen('beste'),
  fauto: el => {
    entwurf().auto = el.checked;
    neuMalen('[data-i=fauto]');
  },
  ffotoan: el => {
    entwurf().fotoan = el.checked;
    neuMalen('[data-i=ffotoan]');
  },
  fmein: async el => {
    const d = el.files[0],
      e = entwurf();
    el.value = '';
    if (!d) return;
    try {
      e.foto = await quadrat(d);
      if (V.fneu === e && $('#fich')) neuMalen('[data-i=fmein]');
    } catch (x) {
      console.warn(x);
      toast('Das Bild ließ sich nicht lesen. Nimm ein anderes.');
    }
  },
  fbild: async el => {
    const f = el.files[0],
      p = V.blatt.at(-1),
      info = t => {
        const e = $('#kamerainfo');
        if (e) e.textContent = t;
      };
    el.value = '';
    if (!f) return;
    info('Das Bild wird gelesen …');
    try {
      const { ausFoto } = await import('./scanner.js'),
        c = await ausFoto(f, true);
      if (V.blatt.at(-1) !== p) return;
      info(c ? zeige(c) : 'Auf dem Bild ist kein QR-Code zu erkennen.');
    } catch (e) {
      console.warn(e);
      info('Das Bild ließ sich nicht lesen.');
    }
  },
});

/* ---------- Geöffnet über einen Link ---------- */
// Der Teil hinter # geht nie an den Server. Er kommt gleich aus der Adresse weg, damit er nicht im Verlauf bleibt und beim Neuladen nicht noch einmal aufgeht.
let wartet = '';
export function ausLink() {
  if (/^#f=/i.test(location.hash)) {
    wartet = location.hash;
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  return wartet;
}
export function linkZeigen() {
  if (!wartet || V.blatt.length || V.not || (S.aktiv && V.training)) return;
  const t = wartet;
  wartet = '';
  const f = zeige(t);
  if (f) toast(f);
}

// Nach „Alle Daten löschen“ fängt auch das angefangene Profil neu an
export const freundeNeu = () => {
  V.fneu = null;
  V.fcodedanach = false;
};
// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { linkZeigen });
