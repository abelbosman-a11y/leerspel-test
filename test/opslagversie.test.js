const { test } = require('node:test');
const assert = require('node:assert/strict');
const { maakSpel } = require('../js/spel.js');
const { opslagMet, idVan, vasteRandom, testWoordenlijst, speelWoord } = require('./helpers.js');

// What the first version of the game saved: Sam at level 2 with an oefenwoord that is
// halfway learned, stickers, and Daan who just started.
const VERSIE_1 = {
  versie: 1,
  volgendId: 3,
  spelers: [
    {
      id: 1,
      naam: 'Sam',
      dier: 'uil',
      hoogsteLevel: 2,
      laatsteLevelGehaald: true,
      oefenwoorden: [{ spelling: 'bel', streak: 1 }, { spelling: 'vis', streak: 0 }],
      stickers: ['vlinder', 'trofee', 'vlinder'],
    },
    { id: 2, naam: 'Daan', dier: 'vos', hoogsteLevel: 1, oefenwoorden: [], stickers: [] },
  ],
};

function open(opslag) {
  return maakSpel({ woordenlijst: testWoordenlijst, stickers: ['vlinder', 'zebra'], opslag, random: vasteRandom(2) });
}

test('progress saved by the first version is all still there', () => {
  const spel = open(opslagMet(VERSIE_1));
  assert.deepEqual(spel.spelers().map(({ id, ...rest }) => rest), [
    { naam: 'Sam', dier: 'uil', hoogsteLevel: 2, oefenwoorden: ['bel', 'vis'], stickers: ['vlinder', 'trofee', 'vlinder'] },
    { naam: 'Daan', dier: 'vos', hoogsteLevel: 1, oefenwoorden: [], stickers: [] },
  ]);
  spel.kiesSpeler(idVan(spel, 'Sam'));
  assert.equal(spel.levels()[1].open, true);
  assert.equal(spel.stickerboek().find((s) => s.sticker === 'vlinder').aantal, 2);
});

test('an oefenwoord keeps its streak through the update', () => {
  const spel = open(opslagMet(VERSIE_1));
  spel.kiesSpeler(idVan(spel, 'Sam'));
  spel.startRonde(1);
  assert.equal(spel.toestand().woord.tekst, 'bel');
  speelWoord(spel, 'goed'); // bel had one right already: now it is learned
  spel.stopRonde();
  assert.deepEqual(spel.spelers()[0].oefenwoorden, ['vis']);
});

test('the update saves the new version at once and keeps the old record as a backup', () => {
  const opslag = opslagMet(VERSIE_1);
  open(opslag);
  assert.equal(opslag.laad().versie, 6);
  assert.deepEqual(opslag.laadReservekopie('versie-1'), VERSIE_1);

  // Reopening reads the new version without migrating again.
  const weer = open(opslag);
  assert.deepEqual(weer.spelers().map((s) => s.naam), ['Sam', 'Daan']);
  assert.deepEqual(opslag.laadReservekopie('versie-1'), VERSIE_1);
});

test('passing the last level survives the update', () => {
  const woordenlijst = {
    levels: testWoordenlijst.levels,
    uitdagingen: [{ uitdaging: 4, naLevel: 12, paren: [['b', 'd']], afleiders: 1, sticker: 'trofee', woorden: testWoordenlijst.levels[0].woorden }],
  };
  const spel = maakSpel({ woordenlijst, opslag: opslagMet(VERSIE_1), random: vasteRandom(2) });
  spel.kiesSpeler(idVan(spel, 'Sam'));
  assert.equal(spel.uitdagingen()[0].open, true);
  spel.kiesSpeler(idVan(spel, 'Daan'));
  assert.equal(spel.uitdagingen()[0].open, false);
});

test('letterspel progress is kept apart from the rekenspel', () => {
  const opslag = opslagMet(VERSIE_1);
  const spel = open(opslag);
  const id = spel.voegSpelerToe('Mila', 'aap');
  spel.kiesSpeler(id);
  spel.startRonde(1);
  while (spel.toestand().fase === 'woord') speelWoord(spel, 'goed');
  const mila = opslag.laad().spelers.find((s) => s.id === id);
  assert.equal(mila.letterspel.hoogsteLevel, 2);
  assert.equal(mila.letterspel.stickers.length, 1);
  assert.deepEqual(mila.rekenspel, {});
});

test('if the backup cannot be written, the old record is never overwritten', () => {
  const opslag = opslagMet(VERSIE_1);
  opslag.bewaarReservekopie = () => false; // e.g. the browser's storage is full
  const spel = open(opslag);
  spel.kiesSpeler(idVan(spel, 'Sam'));
  spel.startRonde(1);
  while (spel.toestand().fase === 'woord') speelWoord(spel, 'goed');
  assert.equal(spel.toestand().fase, 'klaar', 'the game still works this session');
  assert.deepEqual(opslag.laad(), VERSIE_1);
});
