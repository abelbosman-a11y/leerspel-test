// Telspel: all rules of the telspel (counting a groepje by tapping each thing once), for a child who
// cannot read yet. No screen or browser code.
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
  const MAX_KEREN_HET_GROOTSTE = 2; // the biggest groepje of the moment comes this many times in a ronde

  // `dingen`: the pictures a groepje can be made of (one kind of thing per groepje). `voortgang`:
  // the chosen speler's telspel progress from the spel module (docs/adr/0002): `lees()` gives it
  // (null without a speler), `bewaar()` saves it. Progress: { hoogsteAantal, stickers }, where
  // hoogsteAantal is the biggest groepje she gets now (missing means START_MAX).
  function maakTelspel({ dingen, stickers = [], random, voortgang }) {
    let ronde = null;
    const stickerSet = maakStickerSet({ stickers, random, voortgang });

    function hoogsteAantal() {
      const v = voortgang.lees();
      return Math.min((v && v.hoogsteAantal) || START_MAX, MAX_AANTAL);
    }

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

    function startRonde() {
      if (!voortgang.lees()) throw new Error('Kies eerst een speler');
      if (dingen.length < GROEPJES_PER_RONDE) throw new Error('Te weinig dingen om te tellen');
      const max = hoogsteAantal();
      const soorten = schud(dingen, random);
      ronde = {
        max,
        groepjes: maakAantallen(max).map((aantal, i) => ({ ding: soorten[i], aantal, geteld: [] })),
        index: 0,
        sticker: null,
        klaar: false,
      };
    }

    function stopRonde() {
      ronde = null;
    }

    const reeksOp = () => ronde.index >= ronde.groepjes.length;
    const huidig = () => ronde.groepjes[ronde.index];
    const groepjeKlaar = () => huidig().geteld.length === huidig().aantal;

    // Tap one thing of the groepje: it is counted, in the order she taps. A thing that is
    // counted already, or one that isn't there, changes nothing.
    function tik(id) {
      if (!ronde || reeksOp() || groepjeKlaar()) return { uitkomst: 'niets' };
      const g = huidig();
      if (!Number.isInteger(id) || id < 0 || id >= g.aantal) return { uitkomst: 'niets' };
      if (g.geteld.includes(id)) return { uitkomst: 'al-geteld' };
      g.geteld.push(id);
      return { uitkomst: 'geteld', nummer: g.geteld.length, klaar: groepjeKlaar() };
    }

    // On to the next groepje once this one is counted. After the last: a sticker, and the biggest
    // groepje grows by one (up to 10) for the next ronde. Saved once, at the end.
    function volgende() {
      if (!ronde || reeksOp() || !groepjeKlaar()) return;
      ronde.index++;
      if (!reeksOp()) return;
      const v = voortgang.lees();
      ronde.sticker = stickerSet.geef();
      v.hoogsteAantal = Math.min(Math.max(hoogsteAantal(), ronde.max + 1), MAX_AANTAL);
      voortgang.bewaar();
    }

    function toestand() {
      if (!ronde) return { fase: 'geen-ronde' };
      if (reeksOp()) {
        return { fase: 'klaar', sticker: ronde.sticker, aantalGroepjes: ronde.groepjes.length };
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
        klaar: groepjeKlaar(),
      };
    }

    return { stickerboek: stickerSet.stickerboek, hoogsteAantal, startRonde, stopRonde, tik, volgende, toestand };
  }

  return { maakTelspel, GROEPJES_PER_RONDE, START_MAX, MAX_AANTAL };
});
