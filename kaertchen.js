// Das Kärtchen zum Verschicken: links Bild und Name, rechts der QR-Code.
// Die App zeigt genau dieses Bild. So sieht es im Chat aus wie auf dem eigenen Handy.
import { qrFormen, eckfarbe, TINTE } from './qr.js';

/* ---------- Maße in Bildpunkten ---------- */
const BREIT = 1440,
  HOCH = 840;
const RAND = 48; // rund um das weiße Feld
const FELD = HOCH - 2 * RAND; // das weiße Feld mit dem QR-Code, ein Quadrat
const LINKS = BREIT - FELD - RAND; // so viel Platz bleibt für Bild und Name
const RUND = 104; // Ecken vom Kärtchen, innen entsprechend weniger
const KREIS = 128; // Radius vom Profilbild
const ZEILE = 'Folge mir in Training';

/* ---------- Der Ablauf ---------- */
// wer: { name, zeichen, farbe, foto }. zeichen ist das Emoji oder der Anfangsbuchstabe, foto darf fehlen.
export async function kaertchen(wer, link) {
  const flaeche = document.createElement('canvas');
  flaeche.width = BREIT;
  flaeche.height = HOCH;
  const x = flaeche.getContext('2d');
  const schrift = getComputedStyle(document.body).fontFamily;
  await document.fonts?.ready;

  hintergrund(x, wer.farbe);
  qrCode(x, link, wer.farbe);
  const namen = nameTeilen(x, wer.name, schrift);
  const oben = (HOCH - hoehe(namen)) / 2;
  await profilbild(x, wer, oben + KREIS, schrift);
  beschriftung(x, namen, oben + 2 * KREIS, schrift);

  const bild = await new Promise(ok => flaeche.toBlob(ok, 'image/png'));
  if (!bild) throw Error('Kärtchen leer');
  return new File([bild], 'training-code.png', { type: 'image/png' });
}

/* ---------- Hintergrund: graues Milchglas mit einem Hauch der eigenen Farbe ---------- */
// Wirklich durchsichtig sind nur die runden Ecken. Manche Chats füllen Durchsichtiges schwarz, dann wäre der Name nicht mehr zu lesen.
function hintergrund(x, farbe) {
  x.beginPath();
  x.roundRect(0, 0, BREIT, HOCH, RUND);
  x.clip();

  x.fillStyle = '#e5e5ea';
  x.fillRect(0, 0, BREIT, HOCH);
  schein(x, 120, 60, 760, farbe, 0.24);
  schein(x, 560, HOCH, 620, farbe, 0.13);
  schein(x, LINKS, 0, 620, '#ffffff', 0.75);

  x.strokeStyle = 'rgba(255, 255, 255, 0.8)'; // heller Rand wie bei Glas
  x.lineWidth = 6;
  x.beginPath();
  x.roundRect(3, 3, BREIT - 6, HOCH - 6, RUND - 3);
  x.stroke();
}
// Ein weicher Lichtfleck, der nach außen verschwindet
function schein(x, mx, my, r, farbe, staerke) {
  const verlauf = x.createRadialGradient(mx, my, 0, mx, my, r);
  verlauf.addColorStop(0, durchsichtig(farbe, staerke));
  verlauf.addColorStop(1, durchsichtig(farbe, 0));
  x.fillStyle = verlauf;
  x.fillRect(0, 0, BREIT, HOCH);
}
function durchsichtig(farbe, staerke) {
  const teile = [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16));
  return `rgba(${teile.join(', ')}, ${staerke})`;
}
// Ein weicher Schatten für das, was in zeichne() gemalt wird
function mitSchatten(x, zeichne) {
  x.save();
  x.shadowColor = 'rgba(0, 0, 0, 0.14)';
  x.shadowBlur = 36;
  x.shadowOffsetY = 10;
  zeichne();
  x.restore();
}

/* ---------- QR-Code ---------- */
// Immer dunkel auf weiß und mit mindestens vier Kästchen Rand, sonst lesen ihn manche Kameras nicht
function qrCode(x, link, farbe) {
  const { n, punkte, ecken } = qrFormen(link);
  const kasten = Math.floor(FELD / (n + 8));
  const abstand = (FELD - kasten * n) / 2;

  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect(LINKS, RAND, FELD, FELD, RUND - RAND);
  mitSchatten(x, () => x.fill());

  x.save();
  x.translate(LINKS + abstand, RAND + abstand);
  x.scale(kasten, kasten);
  x.fillStyle = TINTE;
  x.fill(new Path2D(punkte));
  x.fillStyle = eckfarbe(farbe);
  x.fill(new Path2D(ecken), 'evenodd');
  x.restore();
}

/* ---------- Profilbild ---------- */
async function profilbild(x, { zeichen, farbe, foto }, y, schrift) {
  const mitte = LINKS / 2;
  const kreis = r => {
    x.beginPath();
    x.arc(mitte, y, r, 0, 2 * Math.PI);
  };

  x.fillStyle = '#fff';
  kreis(KREIS);
  mitSchatten(x, () => x.fill());

  if (foto) {
    const bild = new Image();
    bild.src = foto;
    await bild.decode();
    const r = KREIS - 8; // der weiße Ring bleibt stehen
    x.save();
    kreis(r);
    x.clip();
    x.drawImage(bild, mitte - r, y - r, 2 * r, 2 * r);
    x.restore();
    return;
  }
  kreis(KREIS - 8);
  x.fillStyle = durchsichtig(farbe, 0.2);
  x.fill();
  x.fillStyle = farbe;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `700 136px ${schrift}`;
  x.fillText(zeichen, mitte, y + 9);
}

/* ---------- Name und Zeile darunter ---------- */
// Ein langer Name wird erst auf zwei Zeilen verteilt und dann kleiner
function nameTeilen(x, name, schrift) {
  const platz = LINKS - 2 * RAND;
  const passend = zeilen => {
    let groesse = 92;
    do {
      groesse -= 2;
      x.font = `700 ${groesse}px ${schrift}`;
    } while (groesse > 30 && zeilen.some(z => x.measureText(z).width > platz));
    return { zeilen, groesse };
  };
  const eine = passend([name]);
  const trennung = /^(.{2,}?[\s-])(.{2,})$/u.exec(name);
  return eine.groesse < 64 && trennung ? passend([trennung[1].trim(), trennung[2]]) : eine;
}
const hoehe = ({ zeilen, groesse }) => 2 * KREIS + 36 + zeilen.length * groesse * 1.12 + 62;

function beschriftung(x, { zeilen, groesse }, y, schrift) {
  const mitte = LINKS / 2;
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';

  x.fillStyle = '#1c1c1e';
  x.font = `700 ${groesse}px ${schrift}`;
  y += 36;
  for (const zeile of zeilen) {
    y += groesse * 1.12;
    x.fillText(zeile, mitte, y - groesse * 0.2);
  }

  x.fillStyle = '#55555c';
  x.font = `500 42px ${schrift}`;
  x.fillText(ZEILE, mitte, y + 48);
}
