const { test } = require('node:test');
const assert = require('node:assert/strict');
const { maakTelspel, GROEPJES_PER_RONDE, START_MAX, MAX_AANTAL } = require('../js/telspel.js');
const { maakSpel } = require('../js/spel.js');
const { maakGeheugenOpslag } = require('../js/opslag.js');
const { vasteRandom, testWoordenlijst } = require('./helpers.js');

const DINGEN = ['appel', 'bal', 'ster', 'bloem', 'banaan', 'vis', 'ballon'];

function maak({ stickers = ['eend', 'trein'], opslag = maakGeheugenOpslag(), kies = true } = {}) {
  const spel = maakSpel({ woordenlijst: testWoordenlijst, opslag, random: vasteRandom(1) });
  const id = spel.spelers().length ? spel.spelers()[0].id : spel.voegSpelerToe('Kleintje', 'poes');
  if (kies) spel.kiesSpeler(id);
  const tel = maakTelspel({ dingen: DINGEN, stickers, random: vasteRandom(7), voortgang: spel.telOpslag });
  return { tel, spel, opslag, id };
}

// Count every thing of the groepje on screen, one tap each.
function telAlles(tel) {
  for (const d of tel.toestand().dingen) tel.tik(d.id);
}

// Play a whole ronde and return the sizes of its groepjes.
function speelRonde(tel) {
  tel.startRonde();
  const aantallen = [];
  while (tel.toestand().fase === 'tel') {
    aantallen.push(tel.toestand().aantal);
    telAlles(tel);
    tel.volgende();
  }
  return aantallen;
}

test('a ronde needs a speler', () => {
  const { tel } = maak({ kies: false });
  assert.throws(() => tel.startRonde(), /speler/);
});

test('she starts with groepjes of 1 to 3, the biggest exactly twice, five to a ronde', () => {
  const { tel } = maak();
  assert.equal(tel.hoogsteAantal(), START_MAX);
  tel.startRonde();
  const aantallen = [];
  for (let i = 0; i < GROEPJES_PER_RONDE; i++) {
    aantallen.push(tel.toestand().aantal);
    telAlles(tel);
    tel.volgende();
  }
  assert.equal(aantallen.length, 5);
  assert.ok(aantallen.every((n) => n >= 1 && n <= 3), String(aantallen));
  assert.equal(aantallen.filter((n) => n === 3).length, 2, 'the biggest comes exactly twice: ' + aantallen);
  assert.equal(tel.toestand().fase, 'klaar');
});

test('every groepje in a ronde is another kind of thing', () => {
  const { tel } = maak();
  tel.startRonde();
  const soorten = [];
  while (tel.toestand().fase === 'tel') {
    soorten.push(tel.toestand().ding);
    telAlles(tel);
    tel.volgende();
  }
  assert.equal(new Set(soorten).size, soorten.length);
  assert.ok(soorten.every((s) => DINGEN.includes(s)));
});

test('a tap counts a thing, in the order she taps, and a thing counts only once', () => {
  const { tel } = maak();
  tel.startRonde();
  while (tel.toestand().aantal < 2) { // a groepje of one is done with its first tap
    telAlles(tel);
    tel.volgende();
  }
  const aantal = tel.toestand().aantal;
  assert.deepEqual(tel.toestand().dingen.map((d) => d.nummer), Array(aantal).fill(null));
  assert.deepEqual(tel.tik(aantal - 1), { uitkomst: 'geteld', nummer: 1, klaar: aantal === 1 });
  assert.equal(tel.toestand().dingen[aantal - 1].nummer, 1, 'the first she tapped is 1, wherever it is');
  assert.deepEqual(tel.tik(aantal - 1), { uitkomst: 'al-geteld' });
  assert.equal(tel.toestand().geteld, 1, 'a thing never counts twice');
});

test('a tap on something that is not there changes nothing', () => {
  const { tel } = maak();
  tel.startRonde();
  const voor = JSON.stringify(tel.toestand());
  for (const id of [-1, 99, 1.5, 'a', undefined]) assert.deepEqual(tel.tik(id), { uitkomst: 'niets' });
  assert.equal(JSON.stringify(tel.toestand()), voor);
});

test('the next groepje comes only when all things are counted', () => {
  const { tel } = maak();
  tel.startRonde();
  const eerste = tel.toestand().ding;
  if (tel.toestand().aantal > 1) {
    tel.tik(0);
    tel.volgende();
    assert.equal(tel.toestand().positie, 1, 'not yet counted all: still the first groepje');
  }
  telAlles(tel);
  assert.equal(tel.toestand().klaar, true);
  assert.deepEqual(tel.tik(0), { uitkomst: 'niets' }, 'nothing to count in a counted groepje');
  tel.volgende();
  assert.equal(tel.toestand().positie, 2);
  assert.notEqual(tel.toestand().ding, eerste);
});

test('there is no wrong answer: finishing a ronde always gives a sticker', () => {
  const { tel, spel } = maak();
  speelRonde(tel);
  const t = tel.toestand();
  assert.equal(t.fase, 'klaar');
  assert.ok(['eend', 'trein'].includes(t.sticker));
  assert.equal(tel.stickerboek().reduce((som, s) => som + s.aantal, 0), 1);
  assert.equal(spel.spelers().length, 1);
});

test('each finished ronde makes the biggest groepje one bigger, up to 10', () => {
  const { tel } = maak();
  const grootsten = [];
  for (let i = 0; i < 9; i++) {
    const aantallen = speelRonde(tel);
    grootsten.push(Math.max(...aantallen));
  }
  assert.deepEqual(grootsten, [3, 4, 5, 6, 7, 8, 9, 10, 10]);
  assert.equal(tel.hoogsteAantal(), MAX_AANTAL);
});

test('stopping a ronde halfway changes nothing', () => {
  const { tel } = maak();
  tel.startRonde();
  telAlles(tel);
  tel.volgende();
  tel.stopRonde();
  assert.equal(tel.toestand().fase, 'geen-ronde');
  assert.equal(tel.hoogsteAantal(), START_MAX);
  assert.equal(tel.stickerboek().reduce((som, s) => som + s.aantal, 0), 0);
});

test('progress is kept when the game is opened again, per speler', () => {
  const opslag = maakGeheugenOpslag();
  const eerste = maak({ opslag });
  speelRonde(eerste.tel);
  speelRonde(eerste.tel);
  const tweede = maak({ opslag });
  assert.equal(tweede.tel.hoogsteAantal(), 5);
  assert.equal(tweede.tel.stickerboek().reduce((som, s) => som + s.aantal, 0), 2);
  const andere = tweede.spel.voegSpelerToe('Sam', 'uil');
  tweede.spel.kiesSpeler(andere);
  assert.equal(tweede.tel.hoogsteAantal(), START_MAX, 'another speler starts at 3');
});

test('starting the telspel over brings her back to groepjes of 3', () => {
  const { tel, spel, id } = maak();
  speelRonde(tel);
  speelRonde(tel);
  assert.equal(tel.hoogsteAantal(), 5);
  spel.startSpelOpnieuw(id, 'telspel');
  assert.equal(tel.hoogsteAantal(), START_MAX);
  assert.equal(tel.stickerboek().reduce((som, s) => som + s.aantal, 0), 0);
});

test('the same size does not come twice in a row, at every biggest size above 1', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const spel = maakSpel({ woordenlijst: testWoordenlijst, opslag: maakGeheugenOpslag(), random: vasteRandom(1) });
    spel.kiesSpeler(spel.voegSpelerToe('Kleintje', 'poes'));
    const tel = maakTelspel({ dingen: DINGEN, stickers: [], random: vasteRandom(seed), voortgang: spel.telOpslag });
    for (let ronde = 0; ronde < 9; ronde++) {
      const aantallen = speelRonde(tel);
      assert.ok(aantallen.every((n, i) => i === 0 || n !== aantallen[i - 1]), `seed ${seed}: ${aantallen}`);
      assert.equal(aantallen.filter((n) => n === Math.max(...aantallen)).length, 2, `seed ${seed}: ${aantallen}`);
    }
  }
});
