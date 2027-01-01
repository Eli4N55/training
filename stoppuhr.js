// Uhr für Übungen, die man in Sekunden hält (Plank, Seitstütz). Hier wird nur gerechnet, gezeichnet wird in pausenuhr.js.
// Alles hängt an einem Zeitstempel: Ab u.ab wird gezählt, davor läuft der Vorlauf. So stimmt die Zeit auch nach dem Sperren.

// 5 Sekunden, um das Handy wegzulegen und in Position zu gehen. Umdrehen beim Seitstütz dauert etwas länger.
export const VORLAUF = 5, WECHSEL = 8;
// Nach 10 Minuten (bei langen Zielen nach der doppelten Zeit, höchstens nach einer Stunde) hat sie sicher jemand vergessen. Dann endet sie, ohne etwas einzutragen.
export const HOECHSTENS = 600;

// Beim Seitstütz stehen im Logbuch die Sekunden je Seite, ebenso bei allem, was mit einem Bein oder Arm gehalten wird. Eine Übung kann das auch selbst sagen: seiten: 2.
export const seiten = u => u.seiten || (u.id === 'kg-seitplank' || /seitst(ü|ue)tz|side.?plank|einbeinig|einarmig|je seite/i.test(u.name) ? 2 : 1);
export const neu = (ziel, seiten, jetzt) => ({ ziel: ziel > 0 ? Math.round(ziel) : 0, seiten, ab: jetzt + VORLAUF * 1000, s: [] });

// art: vor (Vorlauf), wechsel (Vorlauf für Seite 2), lauf oder aus. in: Millisekunden, bis sich die Zahl das nächste Mal ändert.
export function stand({ ziel, ab, s }, jetzt) {
  const ms = jetzt - ab, seite = s.length + 1, zahl = Math.floor(ms / 1000);
  if (ms < -WECHSEL * 1000 || zahl >= Math.max(HOECHSTENS, Math.min(3601, 2 * ziel))) return { art: 'aus', seite }; // vergessen, oder die Uhr am Handy wurde verstellt
  if (ms < 0) { const r = Math.ceil(-ms / 1000); return { art: seite > 1 ? 'wechsel' : 'vor', seite, zahl: r, teil: 0, in: -ms - (r - 1) * 1000 }; }
  return { art: 'lauf', seite, zahl, da: ziel > 0 && zahl >= ziel, teil: ziel ? Math.min(1, zahl / ziel) : 0, in: 1000 - ms % 1000 };
}

// Ein Tipp auf die Uhr: null heißt, er zählt nicht (Vorlauf oder noch keine ganze Sekunde). Nach Seite 1 kommt Seite 2 mit derselben Zeit als Ziel.
// Am Ende steht in fertig, was eingetragen wird. Bei zwei Seiten ist das die kürzere, denn gemeint sind Sekunden, die beide Seiten geschafft haben.
export function tipp(u, jetzt) {
  const z = stand(u, jetzt); if (z.art !== 'lauf' || z.zahl < 1) return null;
  const s = [...u.s, z.zahl];
  return s.length < u.seiten ? { ...u, s, ziel: z.zahl, ab: jetzt + WECHSEL * 1000 } : { ...u, s, fertig: Math.min(...s) };
}

// Wer erst nach dem Aufstehen stoppt, zieht selbst etwas ab. Die App rät nicht.
export const ABZUG = [0, 3, 5, 10];
export const abgezogen = (w, k) => Math.max(1, w - k);
