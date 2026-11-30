// Spel: all rules and state of a speler's game. No screen or browser code.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Leerspel = Object.assign(root.Leerspel || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WOORDEN_PER_RONDE = 8;
  const AANTAL_LEVELS = 12;
  const MAX_FOUTEN_OM_DOOR_TE_GAAN = 1;
  const MAX_OEFENWOORDEN_PER_RONDE = 3;
  const GOED_OP_RIJ_OM_TE_LEREN = 2; // right first time this many times in a row: no longer an oefenwoord
  const OPSLAG_VERSIE = 6;
  const CODE_TEKENS = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const ID_LENGTE = 16;

  // Everything that is saved: all spelers and their progress, as one versioned record (version 6):
  // { versie, spelers, verwijderd }, where `verwijderd` keeps the ids of deleted spelers so that
  // merging with another device never brings them back (see docs/adr/0003).
  // Per speler: { id, naam, dier, opnieuwBegonnen, letterspel, rekenspel, leesspel, schrijfspel, telspel }. `id` is a random
  // string, so two devices never make the same one; `opnieuwBegonnen` counts per spel how often
  // it was started over. Letterspel: { hoogsteLevel, oefenwoorden: [{ spelling, streak }],
  // stickers, laatsteRonde }, plus laatsteLevelGehaald once the last level is passed (missing
  // means not yet); `laatsteRonde` is when the last ronde finished (ms, 0 = never), so merging
  // knows whose oefenwoorden are newest. The other spellen fill in their own progress
  // (js/rekenspel.js, js/leesspel.js, js/schrijfspel.js, js/telspel.js).
  function legeOpslag() {
    return { versie: OPSLAG_VERSIE, spelers: [], verwijderd: [] };
  }

  // A speler's progress in each spel when they start it (the rekenspel fills in its own).
  const NIEUWE_VOORTGANG = {
    letterspel: () => ({ hoogsteLevel: 1, oefenwoorden: [], stickers: [], laatsteRonde: 0 }),
    rekenspel: () => ({}),
    leesspel: () => ({}),
    schrijfspel: () => ({}),
    telspel: () => ({}),
  };

  function nieuweSpeler(id, naam, dier) {
    return {
      id, naam, dier, opnieuwBegonnen: nogNooitOpnieuw(),
      letterspel: NIEUWE_VOORTGANG.letterspel(), rekenspel: NIEUWE_VOORTGANG.rekenspel(), leesspel: NIEUWE_VOORTGANG.leesspel(),
      schrijfspel: NIEUWE_VOORTGANG.schrijfspel(), telspel: NIEUWE_VOORTGANG.telspel(),
    };
  }

  // How often each spel was started over: 0 for every spel.
  function nogNooitOpnieuw() {
    return Object.fromEntries(Object.keys(NIEUWE_VOORTGANG).map((spelNaam) => [spelNaam, 0]));
  }

  // A random code of lowercase letters and digits that no other device will make, from the
  // crypto randomness that every browser (also on file://) and Node have. Used for speler ids
  // and, by js/gezin.js, for gezinscodes.
  function willekeurigeCode(lengte) {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(lengte));
    return Array.from(bytes, (b) => CODE_TEKENS[b % CODE_TEKENS.length]).join('');
  }

  const willekeurigeId = () => willekeurigeCode(ID_LENGTE);

  // Version 1 (before the rekenspel) kept the letterspel progress on the speler itself.
  function vanVersie1(oud) {
    return {
      versie: 2,
      spelers: oud.spelers.map(({ id, naam, dier, ...letterspel }) => ({ id, naam, dier, letterspel, rekenspel: NIEUWE_VOORTGANG.rekenspel() })),
    };
  }

  // Version 2 numbered spelers per device; version 3 gives them ids that are unique everywhere.
  function vanVersie2(oud, maakId) {
    return {
      versie: 3,
      spelers: oud.spelers.map(({ naam, dier, letterspel, rekenspel }) => ({
        id: maakId(), naam, dier, opnieuwBegonnen: nogNooitOpnieuw(), letterspel: { laatsteRonde: 0, ...letterspel }, rekenspel,
      })),
      verwijderd: [],
    };
  }

  // A new spel: every speler starts it fresh (version 4 added the leesspel, 5 the schrijfspel, 6 the telspel).
  function metNieuwSpel(oud, versie, spelNaam) {
    return {
      ...oud,
      versie,
      spelers: oud.spelers.map((s) => ({
        ...s, opnieuwBegonnen: { ...nogNooitOpnieuw(), ...s.opnieuwBegonnen }, [spelNaam]: NIEUWE_VOORTGANG[spelNaam](),
      })),
    };
  }

  // Older versions are migrated step by step (`gemigreerd` says so, so the caller can keep the old
  // record and save the new one). An unknown version is refused, never overwritten.
  function leesOpgeslagen(opgeslagen, maakId) {
    if (opgeslagen === null || opgeslagen === undefined) return { record: legeOpslag(), gemigreerd: false };
    let record = opgeslagen;
    if (record.versie === 1) record = vanVersie1(record);
    if (record.versie === 2) record = vanVersie2(record, maakId);
    if (record.versie === 3) record = metNieuwSpel(record, 4, 'leesspel');
    if (record.versie === 4) record = metNieuwSpel(record, 5, 'schrijfspel');
    if (record.versie === 5) record = metNieuwSpel(record, 6, 'telspel');
    if (record.versie !== OPSLAG_VERSIE) {
      throw new Error('Onbekende opslagversie: ' + opgeslagen.versie);
    }
    return { record, gemigreerd: record !== opgeslagen };
  }

  // A speler as the letterspel shows them.
  function spelerSamenvatting({ id, naam, dier, letterspel: { hoogsteLevel, oefenwoorden, stickers } }) {
    return { id, naam, dier, hoogsteLevel, oefenwoorden: oefenwoorden.map((o) => o.spelling), stickers: stickers.slice() };
  }

  function schud(lijst, random) {
    const uit = lijst.slice();
    for (let i = uit.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [uit[i], uit[j]] = [uit[j], uit[i]];
    }
    return uit;
  }

  // `stickers` lists the sticker pictures a finished ronde can earn. `maakId` makes speler ids and
  // `klok` tells the time (ms); both can be injected so tests know what they get.
  function maakSpel({ woordenlijst, stickers = [], opslag, random, maakId = willekeurigeId, klok = () => Date.now() }) {
    const geladen = opslag.laad();
    const gelezen = leesOpgeslagen(geladen, maakId);
    let opgeslagen = gelezen.record;
    const gemigreerd = gelezen.gemigreerd;
    // After an update the old record is kept aside first. If even that can't be written, nothing
    // is saved this session: the old record stays as it is, rather than risk losing it.
    let opslaan = true;
    if (gemigreerd) {
      opslaan = opslag.bewaarReservekopie('versie-' + geladen.versie, geladen);
      if (opslaan) opslag.bewaar(opgeslagen);
    }
    let speler = null;
    let letterVoortgang = null; // the chosen speler's letterspel progress; always set together with `speler`
    let ronde = null;

    function bewaar() {
      if (opslaan) opslag.bewaar(opgeslagen);
    }

    function spelers() {
      return opgeslagen.spelers.map(spelerSamenvatting);
    }

    // Returns the new speler's id, or null without a name or an animal.
    function voegSpelerToe(naam, dier) {
      naam = String(naam || '').trim();
      if (!naam || !dier) return null;
      const id = maakId();
      opgeslagen.spelers.push(nieuweSpeler(id, naam, dier));
      bewaar();
      return id;
    }

    function verwijderSpeler(id) {
      if (!opgeslagen.spelers.some((s) => s.id === id)) return;
      opgeslagen.spelers = opgeslagen.spelers.filter((s) => s.id !== id);
      opgeslagen.verwijderd.push(id);
      if (speler && speler.id === id) {
        speler = null;
        letterVoortgang = null;
      }
      bewaar();
    }

    // Start one spel over for one speler: that spel's progress is cleared, everything else stays.
    function startSpelOpnieuw(id, spelNaam) {
      if (!(spelNaam in NIEUWE_VOORTGANG)) throw new Error('Onbekend spel: ' + spelNaam);
      const record = opgeslagen.spelers.find((s) => s.id === id);
      if (!record) return;
      record[spelNaam] = NIEUWE_VOORTGANG[spelNaam]();
      record.opnieuwBegonnen[spelNaam]++;
      if (record === speler && spelNaam === 'letterspel') {
        letterVoortgang = record.letterspel;
        ronde = null;
      }
      bewaar();
    }

    // A copy of the saved record, for sharing it with the gezin (js/gezin.js).
    function record() {
      return JSON.parse(JSON.stringify(opgeslagen));
    }

    // Takes over a record merged with the gezin's (js/gezin.js), and saves it. The chosen speler
    // stays chosen while they are still there. The caller makes sure no ronde is being played.
    function neemOver(nieuw) {
      if (nieuw.versie !== OPSLAG_VERSIE) throw new Error('Onbekende opslagversie: ' + nieuw.versie);
      opgeslagen = JSON.parse(JSON.stringify(nieuw));
      speler = (speler && opgeslagen.spelers.find((s) => s.id === speler.id)) || null;
      letterVoortgang = speler && speler.letterspel;
      if (!speler) ronde = null;
      bewaar();
    }

    function kiesSpeler(id) {
      speler = opgeslagen.spelers.find((s) => s.id === id) || null;
      letterVoortgang = speler && speler.letterspel;
      ronde = null;
    }

    function zoekLevel(nummer) {
      return woordenlijst.levels.find((l) => l.level === nummer);
    }

    // Uitdagingen: bonus levels after some levels, with confusable klanken as afleiders.
    const uitdagingLijst = woordenlijst.uitdagingen || [];

    // Every woord in the woordenlijst by its spelling. A woord in several levels or uitdagingen
    // is the same woord everywhere (same klanken and picture, see the woordenlijst checks).
    const alleWoorden = new Map();
    for (const groep of woordenlijst.levels.concat(uitdagingLijst)) {
      for (const woord of groep.woorden) alleWoorden.set(woord.woord, woord);
    }

    // --- oefenwoorden: fouten that come back until right twice in a row on the first try ---

    function zoekOefenRecord(woord) {
      return letterVoortgang.oefenwoorden.find((o) => o.spelling === woord.woord);
    }

    // A fout makes the woord an oefenwoord, or starts its streak again from zero.
    // An oefenwoord keeps its place in the queue: "oldest" means oldest since it first became one.
    function telFout(woord) {
      const record = zoekOefenRecord(woord);
      if (record) record.streak = 0;
      else letterVoortgang.oefenwoorden.push({ spelling: woord.woord, streak: 0 });
      bewaar();
    }

    function telGoedEersteKeer(woord) {
      const record = zoekOefenRecord(woord);
      if (!record) return;
      record.streak++;
      if (record.streak >= GOED_OP_RIJ_OM_TE_LEREN) {
        letterVoortgang.oefenwoorden = letterVoortgang.oefenwoorden.filter((o) => o !== record);
      }
      bewaar();
    }

    // --- stickers: one for every finished ronde, new ones first ----------------

    // The gouden sticker of an uitdaging: always the same one, so earning it again adds to its count.
    function geefGoudenSticker(uitdaging) {
      letterVoortgang.stickers.push(uitdaging.sticker);
      bewaar();
      return uitdaging.sticker;
    }

    function geefSticker() {
      if (stickers.length === 0) return null;
      const nieuw = stickers.filter((sticker) => !letterVoortgang.stickers.includes(sticker));
      const keuze = nieuw.length > 0 ? nieuw : stickers;
      const sticker = keuze[Math.floor(random() * keuze.length)];
      letterVoortgang.stickers.push(sticker);
      bewaar();
      return sticker;
    }

    // The chosen speler's stickerboek: first the gouden stickers of the uitdagingen, then every
    // sticker in the set, each with how often the speler has it (0 = still to collect), followed
    // by any saved sticker that is no longer in either.
    function stickerboek() {
      if (!speler) return [];
      const gouden = uitdagingLijst.map((u) => u.sticker);
      const oud = [...new Set(letterVoortgang.stickers)].filter((s) => !stickers.includes(s) && !gouden.includes(s));
      return gouden.concat(stickers, oud).map((sticker) => ({
        sticker,
        aantal: letterVoortgang.stickers.filter((s) => s === sticker).length,
        gouden: gouden.includes(sticker),
      }));
    }

    // A ronde: first the oldest oefenwoorden (any level, at most MAX_OEFENWOORDEN_PER_RONDE),
    // then new woorden from the level. Oefenwoorden no longer in the woordenlijst are skipped.
    // An uitdaging only takes oefenwoorden with a klank from its pairs, so it stays about them.
    function kiesRondeWoorden(bron, paren) {
      const pastBij = (woord) => !paren || paren.flat().some((k) => woord.klanken.includes(k));
      const oefenWoorden = letterVoortgang.oefenwoorden
        .map((o) => alleWoorden.get(o.spelling))
        .filter((woord) => woord && pastBij(woord))
        .slice(0, MAX_OEFENWOORDEN_PER_RONDE);
      const alGekozen = oefenWoorden.map((w) => w.woord); // by spelling: a woord can be in several levels
      const nieuw = schud(bron.woorden.filter((w) => !alGekozen.includes(w.woord)), random);
      return oefenWoorden.concat(nieuw).slice(0, WOORDEN_PER_RONDE);
    }

    function heeftWoorden(nummer) {
      const level = zoekLevel(nummer);
      return Boolean(level && level.woorden.length > 0);
    }

    // All 12 levels for the chosen speler: which are open, which can be played (have woorden),
    // and which one the speler has reached.
    function levels() {
      const lijst = [];
      for (let nummer = 1; nummer <= AANTAL_LEVELS; nummer++) {
        const open = Boolean(speler) && nummer <= letterVoortgang.hoogsteLevel;
        lijst.push({ nummer, open, speelbaar: open && heeftWoorden(nummer), bereikt: open && nummer === letterVoortgang.hoogsteLevel });
      }
      return lijst;
    }

    function zoekUitdaging(nummer) {
      return uitdagingLijst.find((u) => u.uitdaging === nummer);
    }

    // An uitdaging opens once the level before it is passed. It never blocks the next level.
    // After the last level there is no next level to open, so passing it is remembered separately.
    function uitdagingOpen(uitdaging) {
      if (!speler) return false;
      if (uitdaging.naLevel === AANTAL_LEVELS) return Boolean(letterVoortgang.laatsteLevelGehaald);
      return letterVoortgang.hoogsteLevel > uitdaging.naLevel;
    }

    // All uitdagingen for the chosen speler: which are open and which have earned their gouden sticker.
    function uitdagingen() {
      return uitdagingLijst.map((u) => {
        const open = uitdagingOpen(u);
        return {
          nummer: u.uitdaging,
          naLevel: u.naLevel,
          sticker: u.sticker,
          open,
          speelbaar: open && u.woorden.length > 0,
          gehaald: Boolean(speler) && letterVoortgang.stickers.includes(u.sticker),
        };
      });
    }

    // At the end of a ronde: with at most 1 fout among the first attempts the level is passed.
    // That opens the next level, or, for the last level, the uitdaging after it. Returns the
    // newly opened level, if any. Replaying an easier level never lowers (or skips) how far
    // the speler has come.
    function verwerkGehaaldLevel() {
      if (ronde.fouten.length > MAX_FOUTEN_OM_DOOR_TE_GAAN) return null;
      if (ronde.level === AANTAL_LEVELS) {
        letterVoortgang.laatsteLevelGehaald = true;
        bewaar();
        return null;
      }
      const volgende = ronde.level + 1;
      if (volgende <= letterVoortgang.hoogsteLevel) return null;
      letterVoortgang.hoogsteLevel = volgende;
      bewaar();
      return volgende;
    }

    // The woorden being played now: the ronde's own woorden, then the herhaalstapel.
    function reeks() {
      return ronde.inHerhaalstapel ? ronde.herhaalstapel : ronde.woorden;
    }

    function huidigWoord() {
      return reeks()[ronde.index];
    }

    function reeksOp() {
      return ronde.index >= reeks().length;
    }

    // Tegel ids are stable labels, not positions: look tegels up by id.
    function klankVan(tegelId) {
      return ronde.tegels.find((t) => t.id === tegelId).klank;
    }

    // Afleiders: klanken from the ronde's level that don't occur in the woord, as many as the
    // level asks for (fewer only if the level has too few other klanken). An oefenwoord from an
    // easier level gets the afleiders of the ronde it is played in.
    // In an uitdaging they are the confusable partners of the woord's klanken instead.
    function kiesAfleiders(woord) {
      if (ronde.paren) return kiesPartners(woord);
      const kandidaten = ronde.bronKlanken.filter((k) => !woord.klanken.includes(k));
      return schud(kandidaten, random).slice(0, ronde.aantalAfleiders);
    }

    // The partners of the woord's klanken (`d` and `p` for `b`) that aren't in the woord, then,
    // if there are too few, other klanken from the uitdaging's pairs.
    function kiesPartners(woord) {
      const nietInWoord = (k) => !woord.klanken.includes(k);
      const partners = [...new Set(ronde.paren
        .filter((paar) => paar.some((k) => woord.klanken.includes(k)))
        .flat())].filter(nietInWoord);
      const anderen = [...new Set(ronde.paren.flat())].filter((k) => nietInWoord(k) && !partners.includes(k));
      return schud(partners, random).concat(schud(anderen, random)).slice(0, ronde.aantalAfleiders);
    }

    // Deal the tegels for the current woord: its klanken plus the afleiders, shuffled so the
    // woord never already lies there in the right order at the start.
    function zetWoordKlaar() {
      const woord = huidigWoord();
      const tegelKlanken = woord.klanken.concat(kiesAfleiders(woord));
      const kanAnders = new Set(woord.klanken).size > 1 || tegelKlanken.length > woord.klanken.length;
      const opVolgorde = (volgorde) => woord.klanken.every((k, i) => volgorde[i] === k);
      let volgorde;
      do {
        volgorde = schud(tegelKlanken, random);
      } while (kanAnders && opVolgorde(volgorde));
      ronde.tegels = volgorde.map((klank, i) => ({ id: i, klank }));
      ronde.vakjes = woord.klanken.map(() => null);
      ronde.woordGoed = false;
      ronde.voorgedaan = false;
      ronde.mislukteOks = 0;
    }

    // A woord is af (done) when it was spelled right, or shown after the second wrong try.
    function woordAf() {
      return ronde.woordGoed || ronde.voorgedaan;
    }

    // Put the tegels in the vakjes in the right order, to show the correct woord.
    function doeVoor() {
      const vrij = ronde.tegels.slice();
      ronde.vakjes = huidigWoord().klanken.map((klank) => {
        const tegel = vrij.splice(vrij.findIndex((t) => t.klank === klank), 1)[0];
        return tegel.id;
      });
      ronde.voorgedaan = true;
    }

    function allesVol() {
      return ronde.vakjes.every((id) => id !== null);
    }

    function startRonde(levelNummer) {
      if (!speler) throw new Error('Kies eerst een speler');
      if (levelNummer > letterVoortgang.hoogsteLevel) throw new Error('Level ' + levelNummer + ' is nog op slot');
      if (!heeftWoorden(levelNummer)) throw new Error('Level ' + levelNummer + ' heeft nog geen woorden');
      begin({ level: levelNummer, uitdaging: null, paren: null }, zoekLevel(levelNummer));
    }

    function startUitdaging(nummer) {
      if (!speler) throw new Error('Kies eerst een speler');
      const uitdaging = zoekUitdaging(nummer);
      if (!uitdaging || !uitdagingOpen(uitdaging) || uitdaging.woorden.length === 0) {
        throw new Error('Uitdaging ' + nummer + ' is nog op slot');
      }
      begin({ level: null, uitdaging: nummer, paren: uitdaging.paren }, uitdaging);
    }

    // A ronde in a level or an uitdaging. `herkomst` says which one (the other is null);
    // `bron` is that level or uitdaging, where the woorden and the afleider count come from.
    function begin(herkomst, bron) {
      ronde = {
        ...herkomst,
        bronKlanken: [...new Set(bron.woorden.flatMap((w) => w.klanken))],
        aantalAfleiders: bron.afleiders,
        woorden: kiesRondeWoorden(bron, herkomst.paren),
        index: 0,
        inHerhaalstapel: false,
        nieuwLevel: null,
        sticker: null,
        gouden: false,
        herhaalstapel: [],
        fouten: [],
        tegels: [],
        vakjes: [],
      };
      zetWoordKlaar();
    }

    // Stop a ronde halfway: no sticker, no new level. Fouten made so far are already saved
    // as oefenwoorden, because they are counted the moment they happen.
    function stopRonde() {
      ronde = null;
    }

    function plaatsTegel(tegelId) {
      if (!ronde || woordAf() || ronde.vakjes.includes(tegelId)) return;
      const leeg = ronde.vakjes.indexOf(null);
      if (leeg === -1) return;
      ronde.vakjes[leeg] = tegelId;
    }

    // Put a tegel in a chosen vakje (dragging). A tegel already there goes back to the row,
    // or, when the dragged tegel came from another vakje, the two swap places.
    function plaatsTegelIn(tegelId, vakjeNr) {
      if (!ronde || woordAf()) return;
      if (!(vakjeNr >= 0 && vakjeNr < ronde.vakjes.length)) return;
      if (!ronde.tegels.some((t) => t.id === tegelId)) return;
      const vanNr = ronde.vakjes.indexOf(tegelId);
      if (vanNr === vakjeNr) return;
      const tegelDaar = ronde.vakjes[vakjeNr];
      ronde.vakjes[vakjeNr] = tegelId;
      if (vanNr !== -1) ronde.vakjes[vanNr] = tegelDaar;
    }

    function haalTegelTerug(tegelId) {
      if (!ronde || woordAf()) return;
      const vakje = ronde.vakjes.indexOf(tegelId);
      if (vakje !== -1) ronde.vakjes[vakje] = null;
    }

    function drukOk() {
      if (!ronde) return { uitkomst: 'geen-ronde' };
      if (ronde.woordGoed) return { uitkomst: 'goed' };
      if (ronde.voorgedaan) return { uitkomst: 'voorgedaan' };
      if (!allesVol()) return { uitkomst: 'niet-vol' };
      // Compare klanken, not tegels: two tegels with the same klank are interchangeable.
      const woord = huidigWoord();
      const verkeerdeVakjes = [];
      ronde.vakjes.forEach((id, i) => {
        if (klankVan(id) !== woord.klanken[i]) verkeerdeVakjes.push(i);
      });
      // Only first attempts in the ronde's own woorden count; the herhaalstapel is practice.
      const eersteKeerTelt = ronde.mislukteOks === 0 && !ronde.inHerhaalstapel;
      if (verkeerdeVakjes.length === 0) {
        ronde.woordGoed = true;
        if (eersteKeerTelt) telGoedEersteKeer(woord);
        return { uitkomst: 'goed' };
      }
      if (eersteKeerTelt) {
        ronde.fouten.push(woord);
        telFout(woord);
      }
      ronde.mislukteOks++;
      if (ronde.mislukteOks === 1) {
        for (const i of verkeerdeVakjes) ronde.vakjes[i] = null;
        return { uitkomst: 'opnieuw', verkeerdeVakjes };
      }
      doeVoor();
      return { uitkomst: 'voorgedaan', verkeerdeVakjes };
    }

    function volgendWoord() {
      if (!ronde || reeksOp() || !woordAf()) return;
      ronde.index++;
      if (reeksOp() && !ronde.inHerhaalstapel && ronde.fouten.length > 0) {
        // The herhaalstapel: this ronde's fouten, played exactly once.
        ronde.inHerhaalstapel = true;
        ronde.herhaalstapel = ronde.fouten.slice();
        ronde.index = 0;
      }
      if (reeksOp()) {
        // The ronde is finished (herhaalstapel included): maybe a new level, always a sticker.
        // An uitdaging opens no level; passing it earns its gouden sticker instead.
        letterVoortgang.laatsteRonde = klok();
        if (ronde.uitdaging) {
          ronde.gouden = ronde.fouten.length <= MAX_FOUTEN_OM_DOOR_TE_GAAN;
          ronde.sticker = ronde.gouden ? geefGoudenSticker(zoekUitdaging(ronde.uitdaging)) : geefSticker();
        } else {
          ronde.nieuwLevel = verwerkGehaaldLevel();
          ronde.sticker = geefSticker();
        }
      } else {
        zetWoordKlaar();
      }
    }

    function toestand() {
      if (!ronde) return { fase: 'geen-ronde', speler: spelerInfo() };
      if (reeksOp()) {
        return {
          fase: 'klaar',
          speler: spelerInfo(),
          level: ronde.level,
          uitdaging: ronde.uitdaging,
          nieuwLevel: ronde.nieuwLevel,
          sticker: ronde.sticker,
          gouden: ronde.gouden,
          // The game continues straight into a newly unlocked level, if it has woorden yet.
          doorNaarNieuwLevel: Boolean(ronde.nieuwLevel && heeftWoorden(ronde.nieuwLevel)),
          fouten: ronde.fouten.map((w) => w.woord),
        };
      }
      const woord = huidigWoord();
      return {
        fase: 'woord',
        speler: spelerInfo(),
        level: ronde.level,
        uitdaging: ronde.uitdaging,
        inHerhaalstapel: ronde.inHerhaalstapel,
        positie: ronde.index + 1,
        aantalWoorden: reeks().length,
        okMogelijk: !woordAf() && allesVol(),
        woordGoed: ronde.woordGoed,
        voorgedaan: ronde.voorgedaan,
        woord: { tekst: woord.woord, klanken: woord.klanken.slice(), plaatje: woord.plaatje },
        tegels: ronde.tegels.map((t) => ({ id: t.id, klank: t.klank, geplaatst: ronde.vakjes.includes(t.id) })),
        vakjes: ronde.vakjes.map((id) => (id === null ? null : { tegelId: id, klank: klankVan(id) })),
      };
    }

    function spelerInfo() {
      return speler && spelerSamenvatting(speler);
    }

    // Where the rekenspel and leesspel modules keep their progress: the chosen speler's part for
    // that spel (null without a speler), saved with the one record of all spelers (docs/adr/0002).
    const spelOpslag = (spelNaam) => ({
      lees: () => speler && speler[spelNaam],
      bewaar,
    });
    const rekenOpslag = spelOpslag('rekenspel');
    const leesOpslag = spelOpslag('leesspel');
    const schrijfOpslag = spelOpslag('schrijfspel');
    const telOpslag = spelOpslag('telspel');

    return { record, neemOver, rekenOpslag, leesOpslag, schrijfOpslag, telOpslag, spelers, voegSpelerToe, verwijderSpeler, startSpelOpnieuw, kiesSpeler, levels, uitdagingen, stickerboek, startRonde, startUitdaging, stopRonde, plaatsTegel, plaatsTegelIn, haalTegelTerug, drukOk, volgendWoord, toestand };
  }

  // The spellen a speler has progress in, for the gezin module's merge rules.
  const SPELLEN = Object.keys(NIEUWE_VOORTGANG);

  // A saved record (from this device or the gezin) brought to this version. A newer version than
  // this game knows is refused: an older device must not change it (it updates when it opens).
  const naarHuidigeVersie = (record) => leesOpgeslagen(record, willekeurigeId).record;

  return { maakSpel, naarHuidigeVersie, willekeurigeCode, WOORDEN_PER_RONDE, AANTAL_LEVELS, OPSLAG_VERSIE, SPELLEN };
});
