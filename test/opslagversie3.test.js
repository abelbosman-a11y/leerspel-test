const { test } = require('node:test');
const assert = require('node:assert/strict');
const { maakSpel } = require('../js/spel.js');
const { opslagMet, idVan, telIds, vasteRandom, testWoordenlijst, speelWoord } = require('./helpers.js');

// What version 2 saved: Sam has played both spellen, Daan only just started.
const VERSIE_2 = {
  versie: 2,
  volgendId: 3,
  spelers: [
    {
      id: 1,
      naam: 'Sam',
      dier: 'uil',
      letterspel: { hoogsteLevel: 2, oefenwoorden: [{ spelling: 'bel', streak: 1 }], stickers: ['vlinder', 'vlinder'] },
      rekenspel: { hoogsteLevel: { 1: 3, 2: 1 }, stickers: ['taxi'] },
    },
    { id: 2, naam: 'Daan', dier: 'vos', letterspel: { hoogsteLevel: 1, oefenwoorden: [], stickers: [] }, rekenspel: {} },
  ],
};

function open(opslag, extra = {}) {
  return maakSpel({ woordenlijst: testWoordenlijst, stickers: ['vlinder', 'zebra'], opslag, random: vasteRandom(2), ...extra });
}

// The saved record is what the gezin module merges with other devices (docs/adr/0003), so these
// tests check it directly.
const opgeslagenSpeler = (opslag, naam) => opslag.laad().spelers.find((s) => s.naam === naam);

function speelRonde(spel) {
  spel.startRonde(1);
  while (spel.toestand().fase === 'woord') speelWoord(spel, 'goed');
}

test('progress saved by version 2 is all still there', () => {
  const opslag = opslagMet(VERSIE_2);
  const spel = open(opslag);
  assert.deepEqual(spel.spelers().map(({ id, ...rest }) => rest), [
    { naam: 'Sam', dier: 'uil', hoogsteLevel: 2, oefenwoorden: ['bel'], stickers: ['vlinder', 'vlinder'] },
    { naam: 'Daan', dier: 'vos', hoogsteLevel: 1, oefenwoorden: [], stickers: [] },
  ]);
  assert.deepEqual(opgeslagenSpeler(opslag, 'Sam').rekenspel, VERSIE_2.spelers[0].rekenspel);
  assert.equal(opslag.laad().versie, 6);
  assert.deepEqual(opslag.laadReservekopie('versie-2'), VERSIE_2);
});

test('migrated and new spelers get ids from the id maker, never the old numbers', () => {
  const spel = open(opslagMet(VERSIE_2), { maakId: telIds() });
  assert.deepEqual(spel.spelers().map((s) => s.id), ['id-1', 'id-2']);
  assert.equal(spel.voegSpelerToe('Mila', 'aap'), 'id-3');
});

test('by default, ids are long random strings that another device will not make', () => {
  const ids = [];
  for (let apparaat = 0; apparaat < 20; apparaat++) {
    const spel = open(opslagMet(VERSIE_2));
    ids.push(idVan(spel, 'Sam'), idVan(spel, 'Daan'), spel.voegSpelerToe('Mila', 'aap'));
  }
  assert.ok(ids.every((id) => typeof id === 'string' && id.length >= 12));
  assert.equal(new Set(ids).size, ids.length);
});

test('an id stays the same when the game is opened again', () => {
  const opslag = opslagMet(null);
  const id = open(opslag).voegSpelerToe('Mila', 'aap');
  assert.equal(idVan(open(opslag), 'Mila'), id);
});

test('a deleted speler is remembered as deleted', () => {
  const opslag = opslagMet(VERSIE_2);
  const spel = open(opslag);
  const daan = idVan(spel, 'Daan');
  spel.verwijderSpeler(daan);
  spel.verwijderSpeler('bestaat-niet');
  assert.deepEqual(open(opslag).spelers().map((s) => s.naam), ['Sam']);
  assert.deepEqual(opslag.laad().verwijderd, [daan]);
});

test('starting a spel over is counted per spel', () => {
  const opslag = opslagMet(VERSIE_2);
  const spel = open(opslag);
  const sam = idVan(spel, 'Sam');
  assert.deepEqual(opgeslagenSpeler(opslag, 'Sam').opnieuwBegonnen, { letterspel: 0, rekenspel: 0, leesspel: 0, schrijfspel: 0, telspel: 0 });
  spel.startSpelOpnieuw(sam, 'rekenspel');
  spel.startSpelOpnieuw(sam, 'rekenspel');
  spel.startSpelOpnieuw(sam, 'letterspel');
  assert.deepEqual(opgeslagenSpeler(opslag, 'Sam').opnieuwBegonnen, { letterspel: 1, rekenspel: 2, leesspel: 0, schrijfspel: 0, telspel: 0 });
  assert.deepEqual(opgeslagenSpeler(opslag, 'Daan').opnieuwBegonnen, { letterspel: 0, rekenspel: 0, leesspel: 0, schrijfspel: 0, telspel: 0 });
});

test('the time of the last finished letterspel ronde is kept, a stopped ronde does not count', () => {
  let nu = 1000;
  const opslag = opslagMet(VERSIE_2);
  const spel = open(opslag, { klok: () => nu });
  spel.kiesSpeler(idVan(spel, 'Daan'));
  assert.equal(opgeslagenSpeler(opslag, 'Daan').letterspel.laatsteRonde, 0, 'never played');
  speelRonde(spel);
  assert.equal(opgeslagenSpeler(opslag, 'Daan').letterspel.laatsteRonde, 1000);
  nu = 5000;
  spel.startRonde(1);
  speelWoord(spel, 'goed');
  spel.stopRonde();
  assert.equal(opgeslagenSpeler(opslag, 'Daan').letterspel.laatsteRonde, 1000);
});

test('a version-3 record gets a fresh leesspel for every speler, and keeps the rest', () => {
  const opslag = opslagMet(VERSIE_2);
  open(opslag); // now version 4
  const v3 = opslag.laad();
  v3.versie = 3;
  for (const s of v3.spelers) {
    for (const spelNaam of ['leesspel', 'schrijfspel', 'telspel']) {
      delete s[spelNaam];
      delete s.opnieuwBegonnen[spelNaam];
    }
  }
  const opnieuw = opslagMet(v3);
  open(opnieuw);
  const sam = opgeslagenSpeler(opnieuw, 'Sam');
  assert.deepEqual(sam.leesspel, {});
  assert.equal(sam.opnieuwBegonnen.leesspel, 0);
  assert.deepEqual(sam.schrijfspel, {}, 'and a fresh schrijfspel (version 5)');
  assert.equal(sam.opnieuwBegonnen.schrijfspel, 0);
  assert.deepEqual(sam.rekenspel, VERSIE_2.spelers[0].rekenspel);
  assert.equal(opnieuw.laad().versie, 6);
  assert.equal(opnieuw.laadReservekopie('versie-3').versie, 3);
});

test('a version-4 record gets a fresh schrijfspel, and keeps the rest', () => {
  const opslag = opslagMet(VERSIE_2);
  open(opslag); // now the current version
  const v4 = opslag.laad();
  v4.versie = 4;
  for (const s of v4.spelers) {
    for (const spelNaam of ['schrijfspel', 'telspel']) {
      delete s[spelNaam];
      delete s.opnieuwBegonnen[spelNaam];
    }
  }
  const opnieuw = opslagMet(v4);
  open(opnieuw);
  const sam = opgeslagenSpeler(opnieuw, 'Sam');
  assert.deepEqual(sam.schrijfspel, {});
  assert.equal(sam.opnieuwBegonnen.schrijfspel, 0);
  assert.deepEqual(sam.leesspel, opgeslagenSpeler(opslag, 'Sam').leesspel);
  assert.equal(opnieuw.laad().versie, 6);
  assert.equal(opnieuw.laadReservekopie('versie-4').versie, 4);
});

test('a version-5 record gets a fresh telspel, and keeps the rest', () => {
  const opslag = opslagMet(VERSIE_2);
  open(opslag); // now the current version
  const v5 = opslag.laad();
  v5.versie = 5;
  for (const s of v5.spelers) {
    delete s.telspel;
    delete s.opnieuwBegonnen.telspel;
  }
  const opnieuw = opslagMet(v5);
  open(opnieuw);
  const sam = opgeslagenSpeler(opnieuw, 'Sam');
  assert.deepEqual(sam.telspel, {});
  assert.equal(sam.opnieuwBegonnen.telspel, 0);
  assert.deepEqual(sam.schrijfspel, opgeslagenSpeler(opslag, 'Sam').schrijfspel);
  assert.equal(opnieuw.laad().versie, 6);
  assert.equal(opnieuw.laadReservekopie('versie-5').versie, 5);
});
