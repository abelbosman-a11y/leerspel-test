// Telspel: all rules of the telspel (how many things are there? count them, then pick the kaartje
// with that many), for a child who cannot read yet. No screen or browser code.
// Needs js/stickerset.js (loaded first): the sticker set and shuffling it shares with the other spellen.
(function (root, factory) {
  const gedeeld = typeof module === 'object' && module.exports ? require('./stickerset.js') : root.Leerspel;
  const api = factory(gedeeld);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Leerspel = Object.assign(root.Leerspel || {}, api);
})(typeof self !== 'undefined' ? self : this, function (gedeeld) {
  'use strict';

  const { schud, maakStickerSet } = gedeeld;

  const GROEPJES_PER_RONDE = 5;
  const START_MAX = 3; // she can count to 3 already
  const MAX_AANTAL = 10;
  const MAX_KEREN_HET_GROOTSTE = 2; // the biggest groepje of the moment comes exactly this many times in a ronde
  const AANTAL_KAARTJES = 4;
  const MAX_FOUTEN_OM_DOOR_TE_GAAN = 2;

  // `dingen`: the pictures a groepje can be made of (one kind of thing per groepje). `voortgang`:
  // the chosen speler's telspel progress from the spel module (docs/adr/0002): `lees()` gives it
  // (null without a speler), `bewaar()` saves it. Progress: { hoogsteAantal, kaart, stickers }:
  // hoogsteAantal is the biggest groepje she gets now (missing means START_MAX); kaart is what the
  // kaartjes show, 'stippen' (stippen with the cijfer, the start) or 'cijfers' (the cijfer alone).
  function maakTelspel({ dingen, stickers = [], random, voortgang }) {
    let ronde = null;
    const stickerSet = maakStickerSet({ stickers, random, voortgang });

    function hoogsteAantal() {
      const v = voortgang.lees();
      return Math.min((v && v.hoogsteAantal) || START_MAX, MAX_AANTAL);
    }

    const kaartSoort = () => {
      const v = voortgang.lees();
      return v && v.kaart === 'cijfers' ? 'cijfers' : 'stippen';
    };

    // The sizes of the groepjes of a ronde: the biggest one exactly twice, the others smaller (from
    // 1 up, as varied as can be), in a mixed order where the same size never comes twice in a row
    // if that can be done (it can, unless every groepje is 1).
    function maakAantallen(max) {
      const kleiner = [];
      while (kleiner.length < GROEPJES_PER_RONDE - MAX_KEREN_HET_GROOTSTE) {
        kleiner.push(...schud(Array.from({ length: Math.max(max - 1, 1) }, (_, i) => i + 1), random));
      }
      const aantallen = Array.from({ length: MAX_KEREN_HET_GROOTSTE }, () => max)
        .concat(kleiner.slice(0, GROEPJES_PER_RONDE - MAX_KEREN_HET_GROOTSTE));
      let mix = schud(aantallen, random);
      const naastElkaar = (rij) => rij.some((n, i) => i > 0 && n === rij[i - 1]);
      for (let poging = 0; poging < 200 && naastElkaar(mix) && max > 1; poging++) mix = schud(aantallen, random);
      return mix;
    }

    // The kaartjes of a groepje: the right number and three others, mixed. The others come from
    // 1 up to a bit above the biggest groepje (at least 5), so there is always something to choose.
    function maakKaartjes(aantal, max) {
      const bovengrens = Math.min(MAX_AANTAL, Math.max(AANTAL_KAARTJES + 1, max + 2));
      const anderen = [];
      for (let n = 1; n <= bovengrens; n++) if (n !== aantal) anderen.push(n);
      return schud(schud(anderen, random).slice(0, AANTAL_KAARTJES - 1).concat(aantal), random);
    }

    function startRonde() {
      if (!voortgang.lees()) throw new Error('Kies eerst een speler');
      if (dingen.length < GROEPJES_PER_RONDE) throw new Error('Te weinig dingen om te tellen');
      const max = hoogsteAantal();
      const soorten = schud(dingen, random);
      ronde = {
        max,
        kaart: kaartSoort(),
        groepjes: maakAantallen(max).map((aantal, i) => ({
          ding: soorten[i], aantal, geteld: [], kaartjes: maakKaartjes(aantal, max), antwoord: null,
        })),
        index: 0,
        fouten: 0,
        sticker: null,
        naarCijfers: false,
      };
    }

    function stopRonde() {
      ronde = null;
    }

    const reeksOp = () => ronde.index >= ronde.groepjes.length;
    const huidig = () => ronde.groepjes[ronde.index];

    // Tap one thing of the groepje: it is counted, in the order she taps. This only helps her
    // count; it never answers the question. A thing that is counted already, or one that isn't
    // there, changes nothing, and neither does a tap once the question is answered.
    function tik(id) {
      if (!ronde || reeksOp() || huidig().antwoord) return { uitkomst: 'niets' };
      const g = huidig();
      if (!Number.isInteger(id) || id < 0 || id >= g.aantal) return { uitkomst: 'niets' };
      if (g.geteld.includes(id)) return { uitkomst: 'al-geteld' };
      g.geteld.push(id);
      return { uitkomst: 'geteld', nummer: g.geteld.length };
    }

    // Pick a kaartje. Right or wrong, the question is answered: after a wrong one the screen shows
    // the right answer (`juist`) at once and she goes on, with no new try. Only a wrong one is a fout.
    function kies(waarde) {
      if (!ronde || reeksOp() || huidig().antwoord || !huidig().kaartjes.includes(waarde)) return { uitkomst: 'niets' };
      const g = huidig();
      const goed = waarde === g.aantal;
      g.antwoord = { goed, gekozen: waarde };
      if (!goed) ronde.fouten++;
      return { uitkomst: goed ? 'goed' : 'fout', juist: g.aantal };
    }

    // The ronde is saved once, at the end. With at most 2 fouten the biggest groepje grows by one;
    // at 10 the kaartjes change from stippen with cijfers to cijfers alone, and she starts at 3 again.
    function eindig() {
      const v = voortgang.lees();
      ronde.sticker = stickerSet.geef();
      if (ronde.fouten <= MAX_FOUTEN_OM_DOOR_TE_GAAN) {
        if (ronde.kaart === 'stippen' && ronde.max >= MAX_AANTAL) {
          v.kaart = 'cijfers';
          v.hoogsteAantal = START_MAX;
          ronde.naarCijfers = true;
        } else {
          v.hoogsteAantal = Math.min(Math.max(hoogsteAantal(), ronde.max + 1), MAX_AANTAL);
        }
      }
      voortgang.bewaar();
    }

    // On to the next groepje once this one is answered.
    function volgende() {
      if (!ronde || reeksOp() || !huidig().antwoord) return;
      ronde.index++;
      if (reeksOp()) eindig();
    }

    function toestand() {
      if (!ronde) return { fase: 'geen-ronde' };
      if (reeksOp()) {
        return {
          fase: 'klaar',
          sticker: ronde.sticker,
          aantalGroepjes: ronde.groepjes.length,
          fouten: ronde.fouten,
          groter: ronde.fouten <= MAX_FOUTEN_OM_DOOR_TE_GAAN,
          naarCijfers: ronde.naarCijfers,
        };
      }
      const g = huidig();
      return {
        fase: 'tel',
        positie: ronde.index + 1,
        aantalGroepjes: ronde.groepjes.length,
        ding: g.ding,
        plaatje: g.ding + '.png',
        aantal: g.aantal,
        // Every thing with its number once counted (1 = the first she tapped), null until then.
        dingen: Array.from({ length: g.aantal }, (_, id) => {
          const plek = g.geteld.indexOf(id);
          return { id, nummer: plek === -1 ? null : plek + 1 };
        }),
        geteld: g.geteld.length,
        kaart: ronde.kaart,
        kaartjes: g.kaartjes.slice(),
        antwoord: g.antwoord && { ...g.antwoord, juist: g.aantal },
      };
    }

    return { stickerboek: stickerSet.stickerboek, hoogsteAantal, startRonde, stopRonde, tik, kies, volgende, toestand };
  }

  return { maakTelspel, GROEPJES_PER_RONDE, START_MAX, MAX_AANTAL, AANTAL_KAARTJES, MAX_FOUTEN_OM_DOOR_TE_GAAN };
});
