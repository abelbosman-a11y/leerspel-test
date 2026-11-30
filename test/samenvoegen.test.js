const { test } = require('node:test');
const assert = require('node:assert/strict');
const { voegSamen } = require('../js/gezin.js');
const { maakSpel } = require('../js/spel.js');
const { opslagMet, idVan, vasteRandom, testWoordenlijst } = require('./helpers.js');

// Saved records (the current version) as two devices of one gezin might have them.
function speler(id, naam, dier, { letterspel = {}, rekenspel = {}, leesspel = {}, schrijfspel = {}, telspel = {}, opnieuwBegonnen = {} } = {}) {
  return {
    id,
    naam,
    dier,
    opnieuwBegonnen: { letterspel: 0, rekenspel: 0, leesspel: 0, schrijfspel: 0, telspel: 0, ...opnieuwBegonnen },
    letterspel: { hoogsteLevel: 1, oefenwoorden: [], stickers: [], laatsteRonde: 0, ...letterspel },
    rekenspel,
    leesspel,
    schrijfspel,
    telspel,
  };
}

function record(spelers, verwijderd = []) {
  return { versie: 6, spelers, verwijderd };
}

const kopie = (x) => JSON.parse(JSON.stringify(x));

// Sticker lists compared as counts: the order they were earned in doesn't matter.
function tel(stickers) {
  const telling = {};
  for (const s of stickers) telling[s] = (telling[s] || 0) + 1;
  return telling;
}

function vind(samen, id) {
  return samen.spelers.find((s) => s.id === id);
}

const telefoon = record([
  speler('a', 'Sam', 'uil', {
    letterspel: { hoogsteLevel: 4, stickers: ['vlinder', 'vlinder', 'zebra'], oefenwoorden: [{ spelling: 'bel', streak: 0 }], laatsteRonde: 2000 },
    rekenspel: { hoogsteLevel: { 1: 3, 2: 1 }, stickers: ['taxi'] },
  }),
]);
const laptop = record([
  speler('a', 'Sam', 'uil', {
    letterspel: { hoogsteLevel: 3, stickers: ['vlinder', 'kikker'], oefenwoorden: [{ spelling: 'vis', streak: 1 }], laatsteRonde: 1000, laatsteLevelGehaald: true },
    rekenspel: { hoogsteLevel: { 1: 2, 3: 1 }, stickers: ['taxi', 'taxi', 'raket'] },
  }),
  speler('b', 'Daan', 'vos'),
]);

test('merging never lowers a level and takes the highest count per sticker', () => {
  const sam = vind(voegSamen(telefoon, laptop), 'a');
  assert.equal(sam.letterspel.hoogsteLevel, 4);
  assert.equal(sam.letterspel.laatsteLevelGehaald, true);
  assert.deepEqual(tel(sam.letterspel.stickers), { vlinder: 2, zebra: 1, kikker: 1 });
  assert.deepEqual(sam.rekenspel.hoogsteLevel, { 1: 3, 2: 1, 3: 1 });
  assert.deepEqual(tel(sam.rekenspel.stickers), { taxi: 2, raket: 1 });
});

test('the oefenwoorden come from the side whose last ronde finished latest', () => {
  assert.deepEqual(vind(voegSamen(telefoon, laptop), 'a').letterspel.oefenwoorden, [{ spelling: 'bel', streak: 0 }]);
  assert.deepEqual(vind(voegSamen(laptop, telefoon), 'a').letterspel.oefenwoorden, [{ spelling: 'bel', streak: 0 }]);
  assert.equal(vind(voegSamen(laptop, telefoon), 'a').letterspel.laatsteRonde, 2000);
});

test('a speler on only one side is kept', () => {
  const samen = voegSamen(telefoon, laptop);
  assert.deepEqual(samen.spelers.map((s) => s.naam), ['Sam', 'Daan']);
  assert.deepEqual(vind(samen, 'b'), laptop.spelers[1]);
});

// Same progress, whatever the order: per speler, with stickers counted.
function inhoud(r) {
  const spelers = r.spelers.map((s) => ({
    ...s,
    letterspel: { ...s.letterspel, stickers: tel(s.letterspel.stickers) },
    rekenspel: { ...s.rekenspel, stickers: tel(s.rekenspel.stickers || []) },
    leesspel: { ...s.leesspel, stickers: tel(s.leesspel.stickers || []) },
    schrijfspel: { ...s.schrijfspel, stickers: tel(s.schrijfspel.stickers || []) },
    telspel: { ...s.telspel, stickers: tel(s.telspel.stickers || []) },
  }));
  return { ...r, spelers: spelers.sort((x, y) => (x.id < y.id ? -1 : 1)), verwijderd: r.verwijderd.slice().sort() };
}

test('merging in either order, or with itself, gives the same progress', () => {
  assert.deepEqual(inhoud(voegSamen(telefoon, laptop)), inhoud(voegSamen(laptop, telefoon)));
  assert.deepEqual(inhoud(voegSamen(laptop, laptop)), inhoud(laptop));
  const samen = voegSamen(telefoon, laptop);
  assert.deepEqual(inhoud(voegSamen(samen, telefoon)), inhoud(samen), 'merging again changes nothing');
});

test('merging leaves both records as they were', () => {
  const voor = kopie([telefoon, laptop]);
  voegSamen(telefoon, laptop);
  assert.deepEqual([telefoon, laptop], voor);
});

test('a spel started over on one side wins over more progress on the other', () => {
  const opnieuw = record([speler('a', 'Sam', 'uil', { opnieuwBegonnen: { rekenspel: 1 }, rekenspel: { hoogsteLevel: { 1: 1 } } })]);
  for (const sam of [vind(voegSamen(opnieuw, laptop), 'a'), vind(voegSamen(laptop, opnieuw), 'a')]) {
    assert.deepEqual(sam.rekenspel, { hoogsteLevel: { 1: 1 } });
    assert.equal(sam.opnieuwBegonnen.rekenspel, 1);
    assert.equal(sam.letterspel.hoogsteLevel, 3, 'the letterspel was not started over: merged as usual');
    assert.equal(sam.opnieuwBegonnen.letterspel, 0);
  }
});

test('a speler deleted on one side stays deleted', () => {
  const zonderDaan = record([telefoon.spelers[0]], ['b']);
  for (const samen of [voegSamen(zonderDaan, laptop), voegSamen(laptop, zonderDaan)]) {
    assert.deepEqual(samen.spelers.map((s) => s.naam), ['Sam']);
    assert.deepEqual(samen.verwijderd, ['b']);
  }
});

test('when koppelen, a speler with the same name and dier becomes one speler with the gezin id', () => {
  const gezin = record([speler('g1', 'Sam', 'uil', { letterspel: { hoogsteLevel: 2 } }), speler('g2', 'Daan', 'vos')]);
  const apparaat = record([
    speler('t1', 'sam', 'uil', { letterspel: { hoogsteLevel: 5, stickers: ['zebra'] } }),
    speler('t2', 'Sam', 'aap'), // another dier: someone else
    speler('t3', 'Mila', 'aap'),
  ]);
  const samen = voegSamen(gezin, apparaat, { koppelen: true });
  assert.deepEqual(samen.spelers.map((s) => [s.id, s.naam, s.dier]), [
    ['g1', 'Sam', 'uil'], ['g2', 'Daan', 'vos'], ['t2', 'Sam', 'aap'], ['t3', 'Mila', 'aap'],
  ]);
  assert.equal(vind(samen, 'g1').letterspel.hoogsteLevel, 5);
  assert.deepEqual(vind(samen, 'g1').letterspel.stickers, ['zebra']);

  // The device's old id for that child is gone for good: merging its old record again later
  // (another tab, a retry) doesn't bring a second Sam.
  assert.deepEqual(samen.verwijderd, ['t1']);
  assert.deepEqual(voegSamen(samen, apparaat).spelers.map((s) => s.id), ['g1', 'g2', 't2', 't3']);

  // Without koppelen, the same name is not enough: ids decide.
  assert.equal(voegSamen(gezin, apparaat).spelers.length, 5);
});

test('when koppelen, a speler matched by id is not matched again by name', () => {
  const gezin = record([speler('g1', 'Sam', 'uil'), speler('t1', 'Sam', 'uil', { letterspel: { hoogsteLevel: 3 } })]);
  const apparaat = record([speler('t1', 'Sam', 'uil', { letterspel: { hoogsteLevel: 2 } })]);
  const samen = voegSamen(gezin, apparaat, { koppelen: true });
  assert.deepEqual(samen.spelers.map((s) => [s.id, s.letterspel.hoogsteLevel]), [['g1', 1], ['t1', 3]]);
  assert.deepEqual(samen.verwijderd, []);
});

test('a merged record is one the game opens and plays with', () => {
  const samen = voegSamen(telefoon, laptop);
  const spel = maakSpel({ woordenlijst: testWoordenlijst, stickers: ['vlinder'], opslag: opslagMet(samen), random: vasteRandom(1) });
  spel.kiesSpeler(idVan(spel, 'Sam'));
  assert.equal(spel.spelers()[0].hoogsteLevel, 4);
  assert.deepEqual(spel.spelers()[0].oefenwoorden, ['bel']);
});

test('a version-3 record (a device not updated yet) is brought up to date; a newer one is refused', () => {
  const oud = kopie(laptop);
  oud.versie = 3;
  for (const s of oud.spelers) {
    for (const spelNaam of ['leesspel', 'schrijfspel', 'telspel']) {
      delete s[spelNaam];
      delete s.opnieuwBegonnen[spelNaam];
    }
  }
  assert.deepEqual(inhoud(voegSamen(oud, telefoon)), inhoud(voegSamen(laptop, telefoon)));
  assert.throws(() => voegSamen({ versie: 7, spelers: [], verwijderd: [] }, laptop));
  assert.throws(() => voegSamen({ versie: 2, spelers: [] }, laptop));
});

test('the leesspel merges like the rekenspel, and starting it over wins', () => {
  const a = record([speler('a', 'Sam', 'uil', { leesspel: { hoogsteLevel: 3, stickers: ['krab'], gezien: { v1: 10, v2: 50 } } })]);
  const b = record([speler('a', 'Sam', 'uil', { leesspel: { hoogsteLevel: 2, stickers: ['krab', 'krab', 'vis'], gezien: { v2: 30, v3: 40 } } })]);
  const sam = vind(voegSamen(a, b), 'a');
  assert.equal(sam.leesspel.hoogsteLevel, 3);
  assert.deepEqual(tel(sam.leesspel.stickers), { krab: 2, vis: 1 });
  assert.deepEqual(sam.leesspel.gezien, { v1: 10, v2: 50, v3: 40 }, 'what she read on either device, the latest time');
  const opnieuw = record([speler('a', 'Sam', 'uil', { opnieuwBegonnen: { leesspel: 1 } })]);
  assert.deepEqual(vind(voegSamen(a, opnieuw), 'a').leesspel, {});
});

test('the schrijfspel merges like the rekenspel: highest level per spoor, highest sticker count', () => {
  const a = record([speler('a', 'Sam', 'uil', { schrijfspel: { hoogsteLevel: { 1: 3, 2: 1 }, stickers: ['taart'] } })]);
  const b = record([speler('a', 'Sam', 'uil', { schrijfspel: { hoogsteLevel: { 1: 2, 3: 1 }, stickers: ['taart', 'taart'] } })]);
  const sam = vind(voegSamen(a, b), 'a');
  assert.deepEqual(sam.schrijfspel.hoogsteLevel, { 1: 3, 2: 1, 3: 1 });
  assert.deepEqual(tel(sam.schrijfspel.stickers), { taart: 2 });
});

test('the telspel merges: how far she has come, and the highest sticker count; starting it over wins', () => {
  const a = record([speler('a', 'Kleintje', 'poes', { telspel: { hoogsteAantal: 5, stickers: ['eend'] } })]);
  const b = record([speler('a', 'Kleintje', 'poes', { telspel: { hoogsteAantal: 4, stickers: ['eend', 'eend', 'trein'] } })]);
  const samen = vind(voegSamen(a, b), 'a');
  assert.equal(samen.telspel.hoogsteAantal, 5);
  assert.deepEqual(tel(samen.telspel.stickers), { eend: 2, trein: 1 });
  const opnieuw = record([speler('a', 'Kleintje', 'poes', { telspel: {}, opnieuwBegonnen: { telspel: 1 } })]);
  assert.deepEqual(vind(voegSamen(a, opnieuw), 'a').telspel, {}, 'the side that started over wins entirely');
});

test('in the telspel the cijfers kaartjes are further than the stippen ones, whatever the groepje', () => {
  const stippen = record([speler('a', 'Kleintje', 'poes', { telspel: { hoogsteAantal: 10, stickers: ['eend'] } })]);
  const cijfers = record([speler('a', 'Kleintje', 'poes', { telspel: { hoogsteAantal: 3, kaart: 'cijfers', stickers: [] } })]);
  for (const [x, y] of [[stippen, cijfers], [cijfers, stippen]]) {
    const samen = vind(voegSamen(x, y), 'a');
    assert.equal(samen.telspel.kaart, 'cijfers');
    assert.equal(samen.telspel.hoogsteAantal, 3);
    assert.deepEqual(tel(samen.telspel.stickers), { eend: 1 });
  }
});
