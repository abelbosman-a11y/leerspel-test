const { test } = require('node:test');
const assert = require('node:assert/strict');
const { maakTelspel, GROEPJES_PER_RONDE, START_MAX, MAX_AANTAL, AANTAL_KAARTJES, MAX_FOUTEN_OM_DOOR_TE_GAAN } = require('../js/telspel.js');
const { maakSpel } = require('../js/spel.js');
const { maakGeheugenOpslag } = require('../js/opslag.js');
const { vasteRandom, testWoordenlijst } = require('./helpers.js');

const DINGEN = ['appel', 'bal', 'ster', 'bloem', 'banaan', 'vis', 'ballon'];

function maak({ stickers = ['eend', 'trein'], opslag = maakGeheugenOpslag(), kies = true, seed = 7 } = {}) {
  const spel = maakSpel({ woordenlijst: testWoordenlijst, opslag, random: vasteRandom(1) });
  const id = spel.spelers().length ? spel.spelers()[0].id : spel.voegSpelerToe('Kleintje', 'poes');
  if (kies) spel.kiesSpeler(id);
  const tel = maakTelspel({ dingen: DINGEN, stickers, random: vasteRandom(seed), voortgang: spel.telOpslag });
  return { tel, spel, opslag, id };
}

const kaartjesSom = (tel) => tel.stickerboek().reduce((som, s) => som + s.aantal, 0);

// A wrong kaartje of the groepje on screen.
const foutKaartje = (t) => t.kaartjes.find((k) => k !== t.aantal);

// Play a whole ronde, getting `fouten` groepjes wrong (the first ones). Returns the sizes.
function speelRonde(tel, fouten = 0) {
  tel.startRonde();
  const aantallen = [];
  let gemist = 0;
  while (tel.toestand().fase === 'tel') {
    const t = tel.toestand();
    aantallen.push(t.aantal);
    if (gemist < fouten) {
      tel.kies(foutKaartje(t));
      gemist++;
    } else {
      tel.kies(t.aantal);
    }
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
  const aantallen = speelRonde(tel);
  assert.equal(aantallen.length, GROEPJES_PER_RONDE);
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
    tel.kies(tel.toestand().aantal);
    tel.volgende();
  }
  assert.equal(new Set(soorten).size, soorten.length);
  assert.ok(soorten.every((s) => DINGEN.includes(s)));
});

test('every groepje has four different kaartjes, the right number among them once', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { tel } = maak({ seed });
    for (let ronde = 0; ronde < 9; ronde++) {
      tel.startRonde();
      while (tel.toestand().fase === 'tel') {
        const t = tel.toestand();
        assert.equal(t.kaartjes.length, AANTAL_KAARTJES);
        assert.equal(new Set(t.kaartjes).size, AANTAL_KAARTJES, `seed ${seed}: ${t.kaartjes}`);
        assert.equal(t.kaartjes.filter((k) => k === t.aantal).length, 1);
        assert.ok(t.kaartjes.every((k) => k >= 1 && k <= MAX_AANTAL), String(t.kaartjes));
        tel.kies(t.aantal);
        tel.volgende();
      }
    }
  }
});

test('tapping a thing only helps her count: in order, never twice, and it answers nothing', () => {
  const { tel } = maak();
  tel.startRonde();
  while (tel.toestand().aantal < 2) {
    tel.kies(tel.toestand().aantal);
    tel.volgende();
  }
  const aantal = tel.toestand().aantal;
  assert.deepEqual(tel.toestand().dingen.map((d) => d.nummer), Array(aantal).fill(null));
  assert.deepEqual(tel.tik(aantal - 1), { uitkomst: 'geteld', nummer: 1 });
  assert.equal(tel.toestand().dingen[aantal - 1].nummer, 1, 'the first she tapped is 1, wherever it is');
  assert.deepEqual(tel.tik(aantal - 1), { uitkomst: 'al-geteld' });
  assert.equal(tel.toestand().geteld, 1, 'a thing never counts twice');
  for (let id = 0; id < aantal; id++) tel.tik(id);
  assert.equal(tel.toestand().geteld, aantal);
  assert.equal(tel.toestand().antwoord, null, 'counting everything is not an answer');
  assert.equal(tel.toestand().positie > 0 && tel.toestand().fase, 'tel');
});

test('a tap on something that is not there changes nothing', () => {
  const { tel } = maak();
  tel.startRonde();
  const voor = JSON.stringify(tel.toestand());
  for (const id of [-1, 99, 1.5, 'a', undefined]) assert.deepEqual(tel.tik(id), { uitkomst: 'niets' });
  assert.equal(JSON.stringify(tel.toestand()), voor);
});

test('the right kaartje is a right answer, and it can be given once', () => {
  const { tel } = maak();
  tel.startRonde();
  const t = tel.toestand();
  assert.deepEqual(tel.kies(t.aantal), { uitkomst: 'goed', juist: t.aantal });
  assert.deepEqual(tel.toestand().antwoord, { goed: true, gekozen: t.aantal, juist: t.aantal });
  assert.deepEqual(tel.kies(foutKaartje(t)), { uitkomst: 'niets' }, 'answered: no second pick');
  assert.deepEqual(tel.tik(0), { uitkomst: 'niets' }, 'and nothing to count any more');
});

test('a wrong kaartje is a fout and shows the right answer at once, with no new try', () => {
  const { tel } = maak();
  tel.startRonde();
  const t = tel.toestand();
  const fout = foutKaartje(t);
  assert.deepEqual(tel.kies(fout), { uitkomst: 'fout', juist: t.aantal });
  assert.deepEqual(tel.toestand().antwoord, { goed: false, gekozen: fout, juist: t.aantal });
  assert.deepEqual(tel.kies(t.aantal), { uitkomst: 'niets' }, 'no second try: the answer is shown');
});

test('a kaartje that is not on screen changes nothing', () => {
  const { tel } = maak();
  tel.startRonde();
  const t = tel.toestand();
  const ontbreekt = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 'a', undefined].find((k) => !t.kaartjes.includes(k));
  assert.deepEqual(tel.kies(ontbreekt), { uitkomst: 'niets' });
  assert.equal(tel.toestand().antwoord, null);
});

test('the next groepje comes only after the question is answered', () => {
  const { tel } = maak();
  tel.startRonde();
  const eerste = tel.toestand().ding;
  tel.volgende();
  assert.equal(tel.toestand().positie, 1, 'not answered yet: still the first groepje');
  tel.kies(tel.toestand().aantal);
  tel.volgende();
  assert.equal(tel.toestand().positie, 2);
  assert.notEqual(tel.toestand().ding, eerste);
});

test('a sticker every ronde, even when every groepje was wrong', () => {
  const { tel } = maak();
  speelRonde(tel, GROEPJES_PER_RONDE);
  const t = tel.toestand();
  assert.equal(t.fase, 'klaar');
  assert.equal(t.fouten, GROEPJES_PER_RONDE);
  assert.ok(['eend', 'trein'].includes(t.sticker));
  assert.equal(kaartjesSom(tel), 1);
});

test('with at most 2 fouten the biggest groepje grows by one, up to 10', () => {
  const { tel } = maak();
  const grootsten = [];
  for (let i = 0; i < 8; i++) grootsten.push(Math.max(...speelRonde(tel, i % 3 === 2 ? MAX_FOUTEN_OM_DOOR_TE_GAAN : 0)));
  assert.deepEqual(grootsten, [3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(tel.toestand().naarCijfers, true, 'a good ronde at 10 is the last one with stippen');
});

test('with more than 2 fouten it stays as big as it was', () => {
  const { tel } = maak();
  speelRonde(tel, MAX_FOUTEN_OM_DOOR_TE_GAAN + 1);
  assert.equal(tel.toestand().groter, false);
  assert.equal(tel.hoogsteAantal(), START_MAX);
  speelRonde(tel, MAX_FOUTEN_OM_DOOR_TE_GAAN);
  assert.equal(tel.toestand().groter, true);
  assert.equal(tel.hoogsteAantal(), START_MAX + 1);
});

test('after a good ronde at 10, the kaartjes show only the cijfers and she starts at 3 again', () => {
  const { tel } = maak();
  for (let i = 0; i < 7; i++) speelRonde(tel); // 3 up to 10
  assert.equal(tel.hoogsteAantal(), 10);
  tel.startRonde();
  assert.equal(tel.toestand().kaart, 'stippen');
  tel.stopRonde();
  speelRonde(tel, 0);
  assert.equal(tel.toestand().naarCijfers, true);
  assert.equal(tel.hoogsteAantal(), START_MAX);
  tel.startRonde();
  assert.equal(tel.toestand().kaart, 'cijfers');
  tel.stopRonde();
  const grootsten = [];
  for (let i = 0; i < 9; i++) {
    grootsten.push(Math.max(...speelRonde(tel)));
    assert.equal(tel.toestand().naarCijfers, false);
  }
  assert.deepEqual(grootsten, [3, 4, 5, 6, 7, 8, 9, 10, 10]);
  tel.startRonde();
  assert.equal(tel.toestand().kaart, 'cijfers', 'and it stays cijfers');
});

test('at 10 with too many fouten she stays on the stippen', () => {
  const { tel } = maak();
  for (let i = 0; i < 7; i++) speelRonde(tel);
  speelRonde(tel, MAX_FOUTEN_OM_DOOR_TE_GAAN + 1);
  tel.startRonde();
  assert.equal(tel.toestand().kaart, 'stippen');
  assert.equal(tel.hoogsteAantal(), 10);
});

test('stopping a ronde halfway changes nothing', () => {
  const { tel } = maak();
  tel.startRonde();
  tel.kies(tel.toestand().aantal);
  tel.volgende();
  tel.stopRonde();
  assert.equal(tel.toestand().fase, 'geen-ronde');
  assert.equal(tel.hoogsteAantal(), START_MAX);
  assert.equal(kaartjesSom(tel), 0);
});

test('progress is kept when the game is opened again, per speler', () => {
  const opslag = maakGeheugenOpslag();
  const eerste = maak({ opslag });
  speelRonde(eerste.tel);
  speelRonde(eerste.tel);
  const tweede = maak({ opslag });
  assert.equal(tweede.tel.hoogsteAantal(), 5);
  assert.equal(kaartjesSom(tweede.tel), 2);
  const andere = tweede.spel.voegSpelerToe('Sam', 'uil');
  tweede.spel.kiesSpeler(andere);
  assert.equal(tweede.tel.hoogsteAantal(), START_MAX, 'another speler starts at 3');
});

test('starting the telspel over brings her back to stippen and groepjes of 3', () => {
  const { tel, spel, id } = maak();
  for (let i = 0; i < 8; i++) speelRonde(tel);
  tel.startRonde();
  assert.equal(tel.toestand().kaart, 'cijfers');
  tel.stopRonde();
  spel.startSpelOpnieuw(id, 'telspel');
  assert.equal(tel.hoogsteAantal(), START_MAX);
  tel.startRonde();
  assert.equal(tel.toestand().kaart, 'stippen');
  assert.equal(kaartjesSom(tel), 0);
});

test('the same size does not come twice in a row, at every biggest size above 1', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { tel } = maak({ seed, stickers: [] });
    for (let ronde = 0; ronde < 9; ronde++) {
      const aantallen = speelRonde(tel);
      assert.ok(aantallen.every((n, i) => i === 0 || n !== aantallen[i - 1]), `seed ${seed}: ${aantallen}`);
      assert.equal(aantallen.filter((n) => n === Math.max(...aantallen)).length, 2, `seed ${seed}: ${aantallen}`);
    }
  }
});
