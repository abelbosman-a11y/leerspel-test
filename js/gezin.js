// Gezin: sharing progress between the devices of a gezin. No screen or browser code.
// See docs/adr/0003: progress only grows, so two records are merged by taking the most of each,
// except for deleted spelers and spellen that were started over, which win over growth.
// Needs the spel module (js/spel.js, loaded first), which owns the saved record (docs/adr/0002).
(function (root, factory) {
  const spel = typeof module === 'object' && module.exports ? require('./spel.js') : root.Leerspel;
  const api = factory(spel);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Leerspel = Object.assign(root.Leerspel || {}, api);
})(typeof self !== 'undefined' ? self : this, function (spel) {
  'use strict';

  const { OPSLAG_VERSIE, SPELLEN, willekeurigeCode, naarHuidigeVersie } = spel;

  const kopie = (x) => JSON.parse(JSON.stringify(x));

  // On first linking, the same child on two devices: same dier, and the same name apart from
  // capitals (a parent may have typed "sam" on one device and "Sam" on the other).
  const zelfdeKind = (a, b) => a.dier === b.dier && a.naam.toLowerCase() === b.naam.toLowerCase();

  // Per sticker the highest count of both lists: `a` as it is, plus the copies only `b` has more of.
  // (Two devices that each earned a sticker offline at the same time keep only one: accepted.)
  function voegStickersSamen(a = [], b = []) {
    const samen = a.slice();
    for (const sticker of new Set(b)) {
      const meerInB = b.filter((s) => s === sticker).length - a.filter((s) => s === sticker).length;
      for (let i = 0; i < meerInB; i++) samen.push(sticker);
    }
    return samen;
  }

  // Of two different choices that tie, always the same one, whichever side is `a`, so merging
  // in either order agrees.
  function vasteKeuze(a, b) {
    return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  }

  // Levels and stickers only grow, so the most of both is kept, and "last level passed" stays
  // once either side has it. Oefenwoorden do shrink when learned, so they are not combined: they
  // come from the side whose last ronde finished latest, which has the newest picture of them.
  function voegLetterspelSamen(a, b) {
    const nieuwste = a.laatsteRonde === b.laatsteRonde ? vasteKeuze(a, b) : a.laatsteRonde > b.laatsteRonde ? a : b;
    const samen = {
      hoogsteLevel: Math.max(a.hoogsteLevel, b.hoogsteLevel),
      oefenwoorden: kopie(nieuwste.oefenwoorden),
      stickers: voegStickersSamen(a.stickers, b.stickers),
      laatsteRonde: Math.max(a.laatsteRonde, b.laatsteRonde),
    };
    if (a.laatsteLevelGehaald || b.laatsteLevelGehaald) samen.laatsteLevelGehaald = true;
    return samen;
  }

  // The progress of a spel with sporen (the rekenspel and the schrijfspel) only grows: per spoor the
  // highest open level, per sticker the highest count. A part neither side has yet stays missing.
  function voegSporenSamen(a, b) {
    const samen = {};
    if (a.hoogsteLevel || b.hoogsteLevel) {
      samen.hoogsteLevel = { ...a.hoogsteLevel };
      for (const [spoor, level] of Object.entries(b.hoogsteLevel || {})) {
        samen.hoogsteLevel[spoor] = Math.max(samen.hoogsteLevel[spoor] || 0, level);
      }
    }
    if (a.stickers || b.stickers) samen.stickers = voegStickersSamen(a.stickers, b.stickers);
    return samen;
  }

  // The leesspel's progress (see js/leesspel.js) only grows: the highest open level, per sticker
  // the highest count, and per verhaaltje the latest time it was read. A part neither side has
  // yet stays missing.
  function voegLeesspelSamen(a, b) {
    const samen = {};
    if (a.hoogsteLevel || b.hoogsteLevel) samen.hoogsteLevel = Math.max(a.hoogsteLevel || 0, b.hoogsteLevel || 0);
    if (a.stickers || b.stickers) samen.stickers = voegStickersSamen(a.stickers, b.stickers);
    if (a.gezien || b.gezien) {
      samen.gezien = { ...a.gezien };
      for (const [id, wanneer] of Object.entries(b.gezien || {})) samen.gezien[id] = Math.max(samen.gezien[id] || 0, wanneer);
    }
    return samen;
  }

  // The telspel's progress (see js/telspel.js) only grows: how far she has come (the cijfers
  // kaartjes are further than the stippen ones, then the biggest groepje), and per sticker the
  // highest count. A part neither side has yet stays missing.
  function voegTelspelSamen(a, b) {
    const samen = {};
    const trap = (x) => (x.kaart === 'cijfers' ? 1 : 0);
    const verder = (trap(a) - trap(b) || (a.hoogsteAantal || 0) - (b.hoogsteAantal || 0)) >= 0 ? a : b;
    if (verder.hoogsteAantal) samen.hoogsteAantal = verder.hoogsteAantal;
    if (verder.kaart) samen.kaart = verder.kaart;
    if (a.stickers || b.stickers) samen.stickers = voegStickersSamen(a.stickers, b.stickers);
    return samen;
  }

  const VOEG_SPEL_SAMEN = {
    letterspel: voegLetterspelSamen, rekenspel: voegSporenSamen, leesspel: voegLeesspelSamen, schrijfspel: voegSporenSamen,
    telspel: voegTelspelSamen,
  };
  for (const spelNaam of SPELLEN) {
    if (!VOEG_SPEL_SAMEN[spelNaam]) throw new Error('Geen regel om samen te voegen voor ' + spelNaam);
  }

  // One speler as both sides know them; keeps `a`'s id, name and dier. Per spel: the side that
  // started it over more often wins entirely (its progress is newer than anything the other side
  // has); otherwise merged.
  function voegSpelerSamen(a, b) {
    const samen = { id: a.id, naam: a.naam, dier: a.dier, opnieuwBegonnen: {} };
    for (const spelNaam of SPELLEN) {
      const keerA = a.opnieuwBegonnen[spelNaam];
      const keerB = b.opnieuwBegonnen[spelNaam];
      samen.opnieuwBegonnen[spelNaam] = Math.max(keerA, keerB);
      if (keerA === keerB) samen[spelNaam] = VOEG_SPEL_SAMEN[spelNaam](a[spelNaam], b[spelNaam]);
      else samen[spelNaam] = kopie(keerA > keerB ? a[spelNaam] : b[spelNaam]);
    }
    return samen;
  }

  // Merges a device's saved record (version 3 or newer) into the gezin's, giving a new record; neither is
  // changed. Call it as voegSamen(gezin, apparaat): the gezin's spelers come first, in its order,
  // then the device's new ones. The progress is the same in either order, but the order of
  // spelers and stickers is not, so compare results by content, not as text.
  // Spelers are matched by id. With `koppelen` (the device joins the gezin for the first time), a
  // device speler that is the same child as a gezin speler without a match becomes that speler:
  // the gezin's id is kept and the device's id is added to `verwijderd`, so it never comes back.
  function voegSamen(gezinZoalsBewaard, apparaatZoalsBewaard, { koppelen = false } = {}) {
    // Records from before the current version are brought up to date first; a newer one is
    // refused (this device is behind, and updates the next time the game opens with internet).
    for (const record of [gezinZoalsBewaard, apparaatZoalsBewaard]) {
      if (!(record.versie >= 3 && record.versie <= OPSLAG_VERSIE)) {
        throw new Error(`Kan opslagversie ${record.versie} niet samenvoegen (dit spel kent ${OPSLAG_VERSIE})`);
      }
    }
    const gezin = naarHuidigeVersie(gezinZoalsBewaard);
    const apparaat = naarHuidigeVersie(apparaatZoalsBewaard);
    const verwijderd = new Set(gezin.verwijderd.concat(apparaat.verwijderd));

    // The device's spelers not matched yet; a match is taken out of this list.
    const nietGevonden = apparaat.spelers.slice();
    function haalUitNietGevonden(past) {
      const i = nietGevonden.findIndex(past);
      return i < 0 ? null : nietGevonden.splice(i, 1)[0];
    }

    const paren = gezin.spelers.map((g) => ({ gezin: g, apparaat: haalUitNietGevonden((a) => a.id === g.id) }));
    if (koppelen) {
      for (const paar of paren.filter((p) => !p.apparaat)) {
        paar.apparaat = haalUitNietGevonden((a) => zelfdeKind(a, paar.gezin));
        if (paar.apparaat) verwijderd.add(paar.apparaat.id);
      }
    }
    const spelers = paren
      .map((p) => (p.apparaat ? voegSpelerSamen(p.gezin, p.apparaat) : kopie(p.gezin)))
      .concat(nietGevonden.map(kopie))
      .filter((s) => !verwijderd.has(s.id));
    return { versie: OPSLAG_VERSIE, spelers, verwijderd: [...verwijderd] };
  }

  // --- the gezinscode and the link ----------------------------------------------

  const CODE_LENGTE = 28; // the database rules ask for at least 24
  const LINK_CODE = /^#gezin=([a-z0-9]{24,64})$/;

  // A new gezinscode: long and random, so it can't be guessed.
  const maakGezinscode = () => willekeurigeCode(CODE_LENGTE);

  // The gezinscode in a link's `#gezin=...` part (location.hash), or null.
  function gezinscodeUitLink(hash) {
    const gevonden = LINK_CODE.exec(hash || '');
    return gevonden ? gevonden[1] : null;
  }

  // --- syncing --------------------------------------------------------------------

  const POGINGEN = 5; // writes that lose the race to another device are tried again this often

  // The same text for the same content, whatever the order of an object's keys.
  function alsTekst(x) {
    if (Array.isArray(x)) return '[' + x.map(alsTekst).join(',') + ']';
    if (x && typeof x === 'object') {
      return '{' + Object.keys(x).sort().map((k) => JSON.stringify(k) + ':' + alsTekst(x[k])).join(',') + '}';
    }
    return JSON.stringify(x);
  }

  const zelfde = (a, b) => alsTekst(a) === alsTekst(b);

  // Shares one device's progress with its gezin. `wolk` stores one record per gezinscode (the
  // real one is maakFirestoreWolk); `spel` is the spel module, which owns the device's record;
  // `gezinsGeheugen` keeps { code, nogKoppelen } on the device; `magVervangen()` says whether the
  // device's record may be replaced now (not while a ronde is being played).
  // `nogKoppelen` stays on until this device has merged with a record already in the gezin, also
  // on the device that made the gezin: if it was made offline, another device may be first in the
  // database, and the same child must still become one speler.
  function maakGezinsSync({ wolk, spel, gezinsGeheugen, magVervangen = () => true, maakCode = maakGezinscode }) {
    let gedeeld = null; // the record as it was last shared with the gezin, on this page
    let bezig = null; // the sync that is running, so two never run at once

    function gezinscode() {
      const gezin = gezinsGeheugen.laad();
      return gezin ? gezin.code : null;
    }

    // 'geen-gezin', 'gedeeld' (everything on this device is in the gezin) or 'niet-gedeeld'.
    function status() {
      if (!gezinscode()) return 'geen-gezin';
      if (!gedeeld) return 'niet-gedeeld';
      return zelfde(voegSamen(gedeeld, spel.record()), gedeeld) ? 'gedeeld' : 'niet-gedeeld';
    }

    // This device joins the gezin of `code`; its progress is merged in with the next sync.
    function koppel(code) {
      gezinsGeheugen.bewaar({ code, nogKoppelen: true });
      gedeeld = null;
    }

    // This device starts a gezin with its own progress. Returns the new gezinscode.
    async function maakGezin() {
      const code = maakCode();
      gezinsGeheugen.bewaar({ code, nogKoppelen: true });
      gedeeld = null;
      await synchroniseer();
      return code;
    }

    // Read the gezin, merge, write back if anything is new (only if nobody wrote in between,
    // otherwise again), then take the result over on the device. Without internet nothing
    // changes on the device: it plays on and shares next time. Returns the status.
    async function deel() {
      const gezin = gezinsGeheugen.laad();
      if (!gezin) return 'geen-gezin';
      try {
        for (let poging = 0; poging < POGINGEN; poging++) {
          const online = await wolk.lees(gezin.code);
          const samen = online ? voegSamen(online.record, spel.record(), { koppelen: gezin.nogKoppelen }) : spel.record();
          if (!online || !zelfde(samen, online.record)) {
            const geschreven = await wolk.schrijf(gezin.code, samen, online ? online.versie : null);
            if (geschreven.conflict) continue;
          }
          gedeeld = samen;
          if (gezin.nogKoppelen && online) gezinsGeheugen.bewaar({ code: gezin.code, nogKoppelen: false });
          if (magVervangen()) {
            // Anything played while this sync was waiting is kept too.
            const nu = voegSamen(samen, spel.record());
            if (!zelfde(nu, spel.record())) spel.neemOver(nu);
          }
          return status();
        }
        return 'niet-gedeeld';
      } catch (e) {
        // Mostly no internet: play on and share next time. Logged, so a real bug can be found.
        console.warn('Delen met het gezin lukte niet:', e);
        return 'niet-gedeeld';
      }
    }

    function synchroniseer() {
      if (bezig) return bezig.then(synchroniseer);
      bezig = deel().finally(() => {
        bezig = null;
      });
      return bezig;
    }

    return { gezinscode, status, koppel, maakGezin, synchroniseer };
  }

  // --- Firestore -------------------------------------------------------------------

  // The gezin records in Firestore, through its REST API with plain `fetch` (docs/adr/0003).
  // One document `gezinnen/<code>` with one field: the record as JSON text. The document's
  // updateTime is its version: a write only goes through if nobody wrote since it was read.
  function maakFirestoreWolk({ projectId, fetch = (...args) => globalThis.fetch(...args) }) {
    const basis = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gezinnen/`;

    async function lees(code) {
      const antwoord = await fetch(basis + code);
      if (antwoord.status === 404) return null;
      if (!antwoord.ok) throw new Error('Firestore gaf ' + antwoord.status);
      const document = await antwoord.json();
      return { record: JSON.parse(document.fields.record.stringValue), versie: document.updateTime };
    }

    async function schrijf(code, record, versie) {
      const voorwaarde = versie === null
        ? 'currentDocument.exists=false'
        : 'currentDocument.updateTime=' + encodeURIComponent(versie);
      const antwoord = await fetch(basis + code + '?' + voorwaarde, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { record: { stringValue: JSON.stringify(record) } } }),
      });
      const inhoud = await antwoord.json();
      if (antwoord.ok) return { versie: inhoud.updateTime };
      const fout = inhoud && inhoud.error && inhoud.error.status;
      if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(fout)) return { conflict: true };
      throw new Error('Firestore gaf ' + antwoord.status + ' ' + fout);
    }

    return { lees, schrijf };
  }

  return { voegSamen, maakGezinsSync, maakGezinscode, gezinscodeUitLink, maakFirestoreWolk };
});
