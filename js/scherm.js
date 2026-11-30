// Scherm: renders screens from spel state and turns taps into spel actions.
// Kept thin: every rule lives in the spel module.
(function () {
  'use strict';

  const { maakSpel, maakRekenspel, maakLeesspel, maakSchrijfspel, maakTelspel, maakLocalStorageOpslag, opslagNaamVoor, maakGezinsSync, maakFirestoreWolk, gezinscodeUitLink } = window.Leerspel;
  const WOORD_PLAATJES = 'img/woorden/';
  const DIER_PLAATJES = 'img/dieren/';
  const STICKER_PLAATJES = 'img/stickers/';
  const REKENSTICKER_PLAATJES = 'img/rekenstickers/';
  const LEESSTICKER_PLAATJES = 'img/leesstickers/';
  const SCHRIJFSTICKER_PLAATJES = 'img/schrijfstickers/';
  const TELSTICKER_PLAATJES = 'img/telstickers/';
  const FEEST_PLAATJE = 'img/beloning/feest.png'; // the end of a ronde without a sticker
  const DIEREN = ['uil', 'vos', 'leeuw', 'tijger', 'panda', 'konijn', 'hond', 'poes',
    'kikker', 'pinguin', 'eenhoorn', 'koala', 'aap', 'varken', 'hamster', 'beer'];
  const LANG_INDRUKKEN = 700; // ms a speler button must be held to ask for deleting
  const SLEEP_DREMPEL = 8; // px a finger must move before a press becomes a drag
  const PAUZE_NA_GOED = 1400; // ms the happy animation shows before the next woord
  const PAUZE_NA_MIS = 900; // ms wrong tegels stay marked before they go back
  const LANG_VERHAALTJE = 5; // this many sentences or more: smaller letters, so most sentences fit on one line
  const MAX_KLANKEN_GROOT = 5; // more vakjes or tegels than this in a row: lower tiles (long woorden, see the woordenlijst checks)
  const MAX_TEGELS_OP_EEN_REGEL = 7; // more tegels than this may wrap onto a second row (the woord itself never does)

  // Online, a service worker keeps a copy of the game so it also opens without internet
  // (serviceworker.js). Not for the local file: browsers don't allow it on file://.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('serviceworker.js', { updateViaCache: 'none' }).catch(() => {});
  }

  // Saving on the device; with a gezin, every save is also shared shortly after (a finished ronde,
  // a new or deleted speler, a spel started over), so no screen action can forget it.
  const DELEN_NA_OPSLAAN = 1000; // ms: one share for a burst of saves
  const OPSLAG_NAAM = opslagNaamVoor(location); // 'leerspel', or 'leerspel-test' for the test version
  const lokaleOpslag = maakLocalStorageOpslag(OPSLAG_NAAM);
  let delenTimer = null;
  const opslag = {
    ...lokaleOpslag,
    bewaar(data) {
      lokaleOpslag.bewaar(data);
      clearTimeout(delenTimer);
      // Taking over the gezin's record also saves; then everything is shared already.
      delenTimer = setTimeout(() => {
        if (gezin && gezin.status() === 'niet-gedeeld') deelMetGezin();
      }, DELEN_NA_OPSLAAN);
    },
  };

  const spel = maakSpel({
    woordenlijst: window.WOORDENLIJST,
    stickers: window.STICKERS,
    opslag,
    random: Math.random,
  });
  const reken = maakRekenspel({
    sporen: window.SPOREN,
    stickers: window.REKENSTICKERS,
    random: Math.random,
    klok: () => performance.now(),
    voortgang: spel.rekenOpslag,
  });
  const lees = maakLeesspel({
    verhaaltjes: window.VERHAALTJES,
    stickers: window.LEESSTICKERS,
    random: Math.random,
    voortgang: spel.leesOpslag,
  });
  const schrijf = maakSchrijfspel({
    woordenlijst: window.WOORDENLIJST,
    stickers: window.SCHRIJFSTICKERS,
    random: Math.random,
    voortgang: spel.schrijfOpslag,
  });
  const tel = maakTelspel({
    dingen: window.TELDINGEN,
    stickers: window.TELSTICKERS,
    random: Math.random,
    voortgang: spel.telOpslag,
  });
  const scherm = document.getElementById('scherm');

  // Pages outside a ronde: progress from other devices may show up there straight away.
  const RUSTIGE_PAGINAS = ['spelers', 'nieuw', 'spellen', 'levels', 'stickerboek', 'rekenstickerboek', 'sporen', 'leeslevels', 'leesstickerboek', 'schrijfsporen', 'schrijfstickerboek', 'telstickerboek'];

  // --- the gezin: the same spelers and progress on every linked device (js/gezin.js) ----
  // Only online: the local file plays on its own, without a ☁️.
  const GEZIN_SLEUTEL = OPSLAG_NAAM + '-gezin';
  const gezinsGeheugen = {
    laad() {
      try {
        return JSON.parse(localStorage.getItem(GEZIN_SLEUTEL));
      } catch (e) {
        return null;
      }
    },
    bewaar(gezin) {
      try {
        localStorage.setItem(GEZIN_SLEUTEL, JSON.stringify(gezin));
      } catch (e) {
        // Storage blocked: the device just isn't linked after a reload.
      }
    },
  };
  const gezin = location.protocol.startsWith('http') && window.FIREBASE
    ? maakGezinsSync({
      wolk: maakFirestoreWolk({ projectId: window.FIREBASE.projectId }),
      spel,
      gezinsGeheugen,
      // Progress from other devices never changes a ronde that is being played or just ended.
      magVervangen: () => RUSTIGE_PAGINAS.includes(pagina),
    })
    : null;

  // Which page is shown: the speler choice, the new-speler form, the spel choice,
  // the level choice, the stickerboek, the letterspel game, the sporen choice, or the rekenspel game.
  let pagina = 'spelers';
  let paginaWissels = 0;
  let pauze = false; // true while the happy animation or the wrong-tegel marks are showing

  function maak(tag, klasse, eigenschappen = {}) {
    const el = document.createElement(tag);
    if (klasse) el.className = klasse;
    Object.assign(el, eigenschappen);
    return el;
  }

  function dierPlaatje(dier) {
    return DIER_PLAATJES + dier + '.png';
  }

  // Each spel keeps its sticker pictures in its own folder.
  const plaatjeIn = (map) => (sticker) => map + sticker + '.png';
  const stickerPlaatje = plaatjeIn(STICKER_PLAATJES);
  const rekenstickerPlaatje = plaatjeIn(REKENSTICKER_PLAATJES);
  const leesstickerPlaatje = plaatjeIn(LEESSTICKER_PLAATJES);
  const schrijfstickerPlaatje = plaatjeIn(SCHRIJFSTICKER_PLAATJES);
  const telstickerPlaatje = plaatjeIn(TELSTICKER_PLAATJES);

  function knop(klasse, tekst, label, bijTik) {
    const el = maak('button', klasse, { textContent: tekst, type: 'button' });
    if (label) el.setAttribute('aria-label', label);
    if (bijTik) el.addEventListener('click', bijTik);
    return el;
  }

  function naar(nieuwePagina) {
    pagina = nieuwePagina;
    paginaWissels++;
    teken();
    // Back at the start: show what other devices played meanwhile.
    if (pagina === 'spelers') deelMetGezin();
  }

  // Run `doe` after a pause, unless the speler went to another page in the meantime
  // (e.g. stopped the ronde with 🏠): an old timer must never act on a later ronde.
  function straks(ms, doe) {
    const wissel = paginaWissels;
    setTimeout(() => {
      if (wissel === paginaWissels) doe();
    }, ms);
  }

  // Share with the gezin, then redraw if the page may show what came in. If the chosen speler
  // was deleted on another device, back to the spelers.
  function deelMetGezin() {
    if (!gezin) return;
    gezin.synchroniseer().then(() => {
      // Not over a parent window, and not over the new-speler form while a name is being typed.
      if (!RUSTIGE_PAGINAS.includes(pagina) || pagina === 'nieuw' || document.querySelector('.vraag-laag')) return;
      if (pagina !== 'spelers' && !spel.toestand().speler) naar('spelers');
      else teken();
    });
  }

  function teken() {
    pauze = false;
    scherm.replaceChildren();
    scherm.classList.remove('goed', 'voorgedaan', 'uitdaging');
    if (pagina === 'spelers') return tekenSpelers();
    if (pagina === 'nieuw') return tekenNieuweSpeler();
    if (pagina === 'spellen') return tekenSpellen();
    if (pagina === 'levels') return tekenLevels();
    if (pagina === 'stickerboek') return tekenStickerboek(spel.stickerboek(), stickerPlaatje, 'levels');
    if (pagina === 'rekenstickerboek') return tekenStickerboek(reken.stickerboek(), rekenstickerPlaatje, 'sporen');
    if (pagina === 'leesstickerboek') return tekenStickerboek(lees.stickerboek(), leesstickerPlaatje, 'leeslevels');
    if (pagina === 'schrijfstickerboek') return tekenStickerboek(schrijf.stickerboek(), schrijfstickerPlaatje, 'schrijfsporen');
    if (pagina === 'schrijfsporen') return tekenSchrijfSporen();
    if (pagina === 'schrijf') return tekenSchrijf();
    if (pagina === 'telstickerboek') return tekenStickerboek(tel.stickerboek(), telstickerPlaatje, 'spellen');
    if (pagina === 'tel') return tekenTel();
    if (pagina === 'reken') return tekenReken();
    if (pagina === 'sporen') return tekenSporen();
    if (pagina === 'leeslevels') return tekenLeesLevels();
    if (pagina === 'lees') return tekenLees();
    const t = spel.toestand();
    if (t.fase === 'woord') tekenWoord(t);
    else if (t.fase === 'klaar') tekenEinde(t);
  }

  // --- start screen: one big button per speler, "+" to add one ---------------

  function tekenSpelers() {
    const lijst = maak('div', 'spelers');
    for (const speler of spel.spelers()) {
      const spelerKnop = maak('button', 'speler', { type: 'button' });
      spelerKnop.append(
        maak('img', '', { src: dierPlaatje(speler.dier), alt: '', draggable: false }),
        maak('span', 'naam', { textContent: speler.naam }),
      );
      bijTikOfLangIndrukken(spelerKnop, () => {
        spel.kiesSpeler(speler.id);
        naar('spellen');
      }, () => vraagVerwijderen(speler));
      lijst.append(spelerKnop);
    }
    lijst.append(knop('speler nieuw', '+', 'Nieuwe speler', () => naar('nieuw')));
    if (gezin) scherm.append(wolkKnop());
    scherm.append(lijst);
  }

  // --- the ☁️: for the parent, behind a long press ----------------------------

  // Shows whether everything on this device is shared with the gezin (a stripe: not yet).
  function wolkKnop() {
    const status = gezin.status();
    const wolk = knop('wolk ' + status, '☁️', status === 'niet-gedeeld' ? 'Nog niet gedeeld' : 'Op meer apparaten spelen');
    bijTikOfLangIndrukken(wolk, () => toonHint(wolk, 'Houd het wolkje even ingedrukt'), toonGezin);
    return wolk;
  }

  // A short note next to a button for the parent, gone again after a moment.
  function toonHint(naast, tekst) {
    document.querySelectorAll('.hint').forEach((h) => h.remove());
    const hint = maak('div', 'hint', { textContent: tekst });
    naast.after(hint);
    setTimeout(() => hint.remove(), 2500);
  }

  // The link as a QR code picture (js/vendor/qrcode.js, MIT): a phone camera opens it.
  function qrPlaatje(link) {
    const qr = window.qrcode(0, 'M'); // 0: as small as the link allows; M: still readable if a bit is hidden
    qr.addData(link);
    qr.make();
    return qr.createDataURL(6, 4); // 6 px per square, and the 4-square white border scanners need
  }

  function gezinsLink() {
    return location.origin + location.pathname + '#gezin=' + gezin.gezinscode();
  }

  // The parent screen: start a gezin, or show how to link another device.
  function toonGezin() {
    const { vraag, sluit } = ouderVenster('gezin');

    function tekenInhoud() {
      vraag.replaceChildren();
      const knoppen = maak('div', 'vraag-knoppen');
      if (!gezin.gezinscode()) {
        vraag.append(maak('p', '', { textContent: 'Op meer apparaten spelen? Dan zijn alle spelers en hun voortgang op elk apparaat hetzelfde.' }));
        knoppen.append(
          knop('nee', 'Nee', null, sluit),
          knop('ja', 'Op meer apparaten spelen', null, () => {
            gezin.maakGezin().then(tekenInhoud);
            tekenInhoud();
          }),
        );
      } else {
        const link = gezinsLink();
        vraag.append(
          maak('p', '', { textContent: 'Scan deze code met de camera van het andere apparaat:' }),
          maak('img', 'gezin-qr', { src: qrPlaatje(link), alt: 'QR-code met de link' }),
          maak('p', '', { textContent: 'Of open deze link daar:' }),
          maak('p', 'gezin-link', { textContent: link }),
        );
        if (navigator.clipboard) {
          const kopieer = knop('nee', 'Kopieer link', null, () => {
            navigator.clipboard.writeText(link).then(() => { kopieer.textContent = 'Gekopieerd'; }, () => {});
          });
          knoppen.append(kopieer);
        }
        knoppen.append(knop('ja', 'Klaar', null, sluit));
      }
      vraag.append(knoppen);
    }
    tekenInhoud();
  }

  // A tap does `bijTik`; holding the button down does `bijLang` instead (the click that follows
  // a long press is ignored).
  function bijTikOfLangIndrukken(el, bijTik, bijLang) {
    let timer = null;
    let langGedrukt = false;
    const stop = () => clearTimeout(timer);
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; // only a finger or the main mouse button
      langGedrukt = false;
      timer = setTimeout(() => {
        langGedrukt = true;
        bijLang();
      }, LANG_INDRUKKEN);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => el.addEventListener(e, stop));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('click', () => {
      if (!langGedrukt) bijTik();
    });
  }

  // Deleting needs a long press and then this confirmation (for the parent, so it has words).
  function vraagVerwijderen(speler) {
    vraagOuder(speler, `${speler.naam} weghalen? Alles van ${speler.naam} is dan weg.`, 'Ja, weghalen',
      () => spel.verwijderSpeler(speler.id));
  }

  // What starting a spel over clears, for the parent's question.
  const WAT_WEG_GAAT = {
    letterspel: 'levels, oefenwoorden en stickers',
    rekenspel: 'sporen, levels en stickers',
    leesspel: 'levels en stickers',
    schrijfspel: 'sporen, levels en stickers',
    telspel: 'stickers en hoe groot de groepjes zijn',
  };

  // Starting a spel over, also after a long press: only this spel of this speler is cleared.
  function vraagOpnieuwBeginnen(spelNaam) {
    const speler = spel.toestand().speler;
    vraagOuder(speler, `Het ${spelNaam} van ${speler.naam} opnieuw beginnen? De ${WAT_WEG_GAAT[spelNaam]} van het ${spelNaam} zijn dan weg.`,
      'Ja, opnieuw', () => spel.startSpelOpnieuw(speler.id, spelNaam));
  }

  // A window for the parent over the page. `sluit()` closes it and redraws the page.
  function ouderVenster(klasse = '') {
    const laag = maak('div', 'vraag-laag');
    const vraag = maak('div', ('vraag ' + klasse).trim());
    laag.append(vraag);
    document.body.append(laag);
    const sluit = () => {
      laag.remove();
      teken();
    };
    return { vraag, sluit };
  }

  // A question for the parent: Nee closes it, the ja-button does `bijJa` and redraws.
  function vraagOuder(speler, tekst, jaTekst, bijJa) {
    const { vraag, sluit } = ouderVenster();
    const knoppen = maak('div', 'vraag-knoppen');
    knoppen.append(
      knop('nee', 'Nee', null, sluit),
      knop('ja', jaTekst, null, () => {
        bijJa();
        sluit();
      }),
    );
    vraag.append(
      maak('img', '', { src: dierPlaatje(speler.dier), alt: '' }),
      maak('p', '', { textContent: tekst }),
      knoppen,
    );
  }

  // --- spel choice: the letterspel or the rekenspel ----------------------------

  // Each button shows what the spel looks like (letter tegels, a som), so no reading is needed.
  function tekenSpellen() {
    const kop = spelerKop('Andere speler', 'spelers');
    const lijst = maak('div', 'spellen');
    const letterspel = maak('button', 'spel-knop letterspel', { type: 'button' });
    letterspel.setAttribute('aria-label', 'Letterspel');
    for (const letter of ['a', 'b', 'c']) letterspel.append(maak('span', 'mini-tegel', { textContent: letter }));
    bijTikOfLangIndrukken(letterspel, () => naar('levels'), () => vraagOpnieuwBeginnen('letterspel'));
    const rekenspel = maak('button', 'spel-knop rekenspel', { type: 'button' });
    rekenspel.setAttribute('aria-label', 'Rekenspel');
    rekenspel.append(maak('span', 'som', { textContent: '1+2' }));
    bijTikOfLangIndrukken(rekenspel, () => naar('sporen'), () => vraagOpnieuwBeginnen('rekenspel'));
    // A line of text with one word underlined in red: find the foutje.
    const leesspel = maak('button', 'spel-knop leesspel', { type: 'button' });
    leesspel.setAttribute('aria-label', 'Leesspel');
    leesspel.append(maak('span', 'mini-zin', { textContent: 'de ' }));
    leesspel.lastChild.append(maak('span', 'mini-foutje', { textContent: 'kas' }));
    bijTikOfLangIndrukken(leesspel, () => naar('leeslevels'), () => vraagOpnieuwBeginnen('leesspel'));
    // A half-written woord with a blinking cursor: write it yourself.
    const schrijfspel = maak('button', 'spel-knop schrijfspel', { type: 'button' });
    schrijfspel.setAttribute('aria-label', 'Schrijfspel');
    schrijfspel.append(maak('span', 'mini-zin', { textContent: 'ma' }), maak('span', 'mini-cursor', { textContent: '_' }));
    bijTikOfLangIndrukken(schrijfspel, () => naar('schrijfsporen'), () => vraagOpnieuwBeginnen('schrijfspel'));
    // Three apples: count them.
    const telspel = maak('button', 'spel-knop telspel', { type: 'button' });
    telspel.setAttribute('aria-label', 'Telspel');
    for (let i = 0; i < 3; i++) telspel.append(maak('img', 'mini-ding', { src: WOORD_PLAATJES + 'appel.png', alt: '', draggable: false }));
    bijTikOfLangIndrukken(telspel, speelTel, () => vraagOpnieuwBeginnen('telspel'));
    lijst.append(letterspel, rekenspel, leesspel, schrijfspel, telspel);
    scherm.append(kop, lijst);
  }

  // --- level choice: 12 tiles, locked ones locked, the reached one marked ----

  function speelLevel(nummer) {
    spel.startRonde(nummer);
    naar('spel');
  }

  function speelUitdaging(nummer) {
    spel.startUitdaging(nummer);
    naar('spel');
  }

  // The top of a speler's own pages: ← back, their animal and name, and maybe more buttons.
  function spelerKop(terugLabel, terugNaar, ...extra) {
    const speler = spel.toestand().speler;
    const kop = maak('div', 'level-kop');
    kop.append(
      knop('terug', '←', terugLabel, () => naar(terugNaar)),
      maak('img', 'kop-dier', { src: dierPlaatje(speler.dier), alt: '', draggable: false }),
      maak('span', 'kop-naam', { textContent: speler.naam }),
      ...extra,
    );
    return kop;
  }

  function tekenLevels() {
    const kop = spelerKop('Ander spel', 'spellen', knop('boek-knop', '📖', 'Stickerboek', () => naar('stickerboek')));
    // Four in a row: three levels and, after them, their uitdaging.
    const raster = maak('div', 'levels met-uitdagingen');
    const uitdagingen = spel.uitdagingen();
    for (const level of spel.levels()) {
      const klassen = ['level'];
      if (!level.open) klassen.push('dicht');
      else if (!level.speelbaar) klassen.push('leeg');
      if (level.bereikt) klassen.push('bereikt');
      const tegel = knop(klassen.join(' '), level.open ? String(level.nummer) : '🔒', 'Level ' + level.nummer,
        () => speelLevel(level.nummer));
      tegel.disabled = !level.speelbaar;
      raster.append(tegel);
      // An uitdaging is a golden tile right after its level, at the end of the row.
      for (const u of uitdagingen.filter((u) => u.naLevel === level.nummer)) raster.append(uitdagingTegel(u));
    }
    scherm.append(kop, raster);
  }

  // Shows the uitdaging's gouden sticker: dark while it is locked, with a ⭐ once earned.
  function uitdagingTegel(u) {
    const klassen = ['uitdaging-tegel'];
    if (!u.open) klassen.push('dicht');
    if (u.gehaald) klassen.push('gehaald');
    const tegel = knop(klassen.join(' '), '', 'Uitdaging ' + u.nummer, () => speelUitdaging(u.nummer));
    tegel.append(maak('img', '', { src: stickerPlaatje(u.sticker), alt: '', draggable: false }));
    if (!u.open) tegel.append(maak('span', 'slot', { textContent: '🔒' }));
    tegel.disabled = !u.speelbaar;
    return tegel;
  }

  // --- stickerboek: collected stickers in colour, the rest still to collect ---
  // Each spel has its own: `plaatje` finds a sticker's picture, `terugNaar` is the page ← goes to.

  function tekenStickerboek(stickers, plaatje, terugNaar) {
    const kop = spelerKop('Terug', terugNaar);
    const boek = maak('div', 'stickerboek');
    for (const { sticker, aantal, gouden } of stickers) {
      const vak = maak('div', ['sticker', aantal ? '' : 'nog-niet', gouden ? 'goud' : ''].join(' ').trim());
      vak.append(maak('img', '', { src: plaatje(sticker), alt: '', draggable: false }));
      if (aantal > 1) vak.append(maak('span', 'aantal', { textContent: '×' + aantal }));
      boek.append(vak);
    }
    scherm.append(kop, boek);
  }

  // --- new speler: type a name, pick an animal ------------------------------

  function tekenNieuweSpeler() {
    let gekozenDier = null;
    const naam = maak('input', 'naam-invoer', { type: 'text', maxLength: 20, placeholder: 'Naam', autocomplete: 'off' });
    naam.setAttribute('aria-label', 'Naam');
    const dieren = maak('div', 'dieren');
    const klaar = knop('ok', '✓', 'Klaar', () => {
      if (spel.voegSpelerToe(naam.value, gekozenDier) !== null) naar('spelers');
    });
    const kanKlaar = () => (klaar.disabled = !naam.value.trim() || !gekozenDier);
    for (const dier of DIEREN) {
      const dierKnop = maak('button', 'dier', { type: 'button' });
      dierKnop.append(maak('img', '', { src: dierPlaatje(dier), alt: dier, draggable: false }));
      dierKnop.addEventListener('click', () => {
        gekozenDier = dier;
        dieren.querySelectorAll('.dier').forEach((d) => d.classList.toggle('gekozen', d === dierKnop));
        kanKlaar();
      });
      dieren.append(dierKnop);
    }
    naam.addEventListener('input', kanKlaar);
    kanKlaar();
    scherm.append(knop('terug', '←', 'Terug', () => naar('spelers')), naam, dieren, klaar);
  }

  // One dot per woord or som. In the herhaalstapel the dots turn blue and get a ↻ in front:
  // the extra part of the ronde.
  function voortgangStippen(positie, aantal, herhaal) {
    const voortgang = maak('div', herhaal ? 'voortgang herhaal' : 'voortgang');
    if (herhaal) voortgang.append(maak('span', 'herhaal-teken', { textContent: '↻' }));
    for (let i = 1; i <= aantal; i++) {
      const klasse = i < positie ? 'stip klaar' : i === positie ? 'stip nu' : 'stip';
      voortgang.append(maak('span', klasse));
    }
    return voortgang;
  }

  function tekenWoord(t) {
    const voortgang = voortgangStippen(t.positie, t.aantalWoorden, t.inHerhaalstapel);

    const plaatje = maak('img', 'plaatje', { src: WOORD_PLAATJES + t.woord.plaatje, alt: '', draggable: false });

    // Long woorden get smaller tiles, so a row still fits on a phone.
    // The woord always on one row: the vakjes share its width (--aantal sets their size).
    const vakjes = maak('div', t.vakjes.length > MAX_KLANKEN_GROOT ? 'vakjes lang' : 'vakjes');
    vakjes.style.setProperty('--aantal', t.vakjes.length);
    t.vakjes.forEach((vakje, i) => {
      let el;
      if (vakje) {
        el = maak('button', 'vakje vol', { textContent: vakje.klank, type: 'button', disabled: t.voorgedaan });
        el.addEventListener('click', () => {
          if (netGesleept()) return;
          spel.haalTegelTerug(vakje.tegelId);
          teken();
        });
        maakSleepbaar(el, vakje.tegelId, true);
      } else {
        el = maak('div', 'vakje');
      }
      el.dataset.vakje = i; // a drop target for dragged tegels
      vakjes.append(el);
    });

    const tegels = maak('div', ['tegels', t.tegels.length > MAX_KLANKEN_GROOT ? 'lang' : '',
      t.tegels.length > MAX_TEGELS_OP_EEN_REGEL ? 'twee-regels' : ''].join(' ').trim());
    tegels.style.setProperty('--aantal', Math.min(t.tegels.length, MAX_TEGELS_OP_EEN_REGEL));
    for (const tegel of t.tegels) {
      const knop = maak('button', tegel.geplaatst ? 'tegel weg' : 'tegel', {
        textContent: tegel.klank,
        type: 'button',
        disabled: tegel.geplaatst || t.voorgedaan,
      });
      knop.addEventListener('click', () => {
        if (netGesleept()) return;
        spel.plaatsTegel(tegel.id);
        teken();
      });
      maakSleepbaar(knop, tegel.id, false);
      tegels.append(knop);
    }

    const boven = maak('div', 'spel-boven');
    boven.append(
      knop('thuis klein', '🏠', 'Stoppen', () => {
        spel.stopRonde();
        naar('spellen');
      }),
      voortgang,
    );
    scherm.append(boven, plaatje, vakjes, tegels, t.voorgedaan ? verderKnop() : okKnop(t));
    if (t.voorgedaan) scherm.classList.add('voorgedaan');
    if (t.uitdaging) scherm.classList.add('uitdaging');
  }

  // --- dragging: tap stays the main way, but a tegel can also be dragged to a chosen vakje ---

  // After a drag, the browser may still send a click, also to the dragged element after it was
  // redrawn away. Tegel and vakje taps check this and ignore that click.
  let negeerKlikTot = 0;
  const netGesleept = () => Date.now() < negeerKlikTot;
  let sleeptAl = false; // one drag at a time: a second finger is ignored

  // `uitVakje`: the tegel lies in a vakje; dropped outside the vakjes it goes back to the row.
  function maakSleepbaar(el, tegelId, uitVakje) {
    el.addEventListener('pointerdown', (e) => {
      if (el.disabled || e.button > 0 || sleeptAl) return;
      sleeptAl = true;
      const vinger = e.pointerId;
      const start = { x: e.clientX, y: e.clientY };
      let kloon = null;

      const beweeg = (ev) => {
        if (ev.pointerId !== vinger) return;
        if (!kloon) {
          if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < SLEEP_DREMPEL) return;
          const vorm = el.getBoundingClientRect();
          kloon = el.cloneNode(true);
          kloon.classList.add('sleept');
          kloon.style.width = vorm.width + 'px';
          kloon.style.height = vorm.height + 'px';
          document.body.append(kloon);
          el.classList.add('wordt-gesleept');
        }
        kloon.style.left = ev.clientX - kloon.offsetWidth / 2 + 'px';
        kloon.style.top = ev.clientY - kloon.offsetHeight / 2 + 'px';
      };
      const stop = () => {
        sleeptAl = false;
        window.removeEventListener('pointermove', beweeg);
        window.removeEventListener('pointerup', los);
        window.removeEventListener('pointercancel', breekAf);
      };
      const los = (ev) => {
        if (ev.pointerId !== vinger) return;
        stop();
        if (!kloon) return; // just a tap: the click handler does the work
        kloon.remove();
        negeerKlikTot = Date.now() + 300;
        if (pauze) return; // dropped during an animation: nothing happens, the pause finishes as planned
        const onder = document.elementFromPoint(ev.clientX, ev.clientY);
        const vakjeEl = onder && onder.closest('[data-vakje]');
        if (vakjeEl) spel.plaatsTegelIn(tegelId, Number(vakjeEl.dataset.vakje));
        else if (uitVakje) spel.haalTegelTerug(tegelId);
        teken();
      };
      const breekAf = (ev) => {
        if (ev.pointerId !== vinger) return;
        stop();
        if (kloon) {
          kloon.remove();
          if (!pauze) teken();
        }
      };
      window.addEventListener('pointermove', beweeg);
      window.addEventListener('pointerup', los);
      window.addEventListener('pointercancel', breekAf);
    });
  }

  function okKnop(t) {
    const ok = maak('button', 'ok', { textContent: '✓', type: 'button', disabled: !t.okMogelijk });
    ok.setAttribute('aria-label', 'Klaar');
    ok.addEventListener('click', () => {
      const antwoord = spel.drukOk();
      if (antwoord.uitkomst === 'goed') vier();
      else if (antwoord.uitkomst === 'opnieuw' || antwoord.uitkomst === 'voorgedaan') {
        markeerEnWacht(antwoord.verkeerdeVakjes);
      }
    });
    return ok;
  }

  // After the correct woord was shown: the speler taps → to go on.
  function verderKnop() {
    const verder = maak('button', 'verder', { textContent: '→', type: 'button' });
    verder.setAttribute('aria-label', 'Verder');
    verder.addEventListener('click', () => {
      spel.volgendWoord();
      teken();
    });
    return verder;
  }

  // Mark the wrong vakjes for a moment, then redraw: the spel already sent those tegels back
  // (or, after the second try, filled in the correct woord).
  function markeerEnWacht(verkeerdeVakjes) {
    const vakjes = scherm.querySelectorAll('.vakje');
    pauze = true;
    for (const i of verkeerdeVakjes) vakjes[i].classList.add('mis');
    scherm.querySelectorAll('button').forEach((b) => (b.disabled = true));
    straks(PAUZE_NA_MIS, teken);
  }

  function vier() {
    strooiSterren();
    vierEnDan(() => spel.volgendWoord());
  }

  // A right answer: a happy pause with every button off, then `daarna` and a redraw.
  function vierEnDan(daarna) {
    pauze = true;
    scherm.classList.add('goed');
    scherm.querySelectorAll('button').forEach((b) => (b.disabled = true));
    straks(PAUZE_NA_GOED, () => {
      daarna();
      teken();
    });
  }

  function strooiSterren() {
    const laag = maak('div', 'sterren');
    const plaatje = (scherm.querySelector('.plaatje') || scherm.querySelector('.tel-veld')).getBoundingClientRect();
    const x = plaatje.left + plaatje.width / 2;
    const y = plaatje.top + plaatje.height / 2;
    for (let i = 0; i < 12; i++) {
      const hoek = (i / 12) * Math.PI * 2;
      const afstand = 120 + Math.random() * 80;
      const ster = maak('span', 'ster', { textContent: i % 2 ? '⭐' : '✨' });
      ster.style.left = x + 'px';
      ster.style.top = y + 'px';
      ster.style.setProperty('--dx', Math.cos(hoek) * afstand + 'px');
      ster.style.setProperty('--dy', Math.sin(hoek) * afstand + 'px');
      laag.append(ster);
    }
    document.body.append(laag);
    setTimeout(() => laag.remove(), 1200);
  }

  // End of a ronde. With a newly unlocked level, ▶ goes straight into it; otherwise ↻ plays again.
  // A gouden sticker from an uitdaging gets a golden glow.
  function tekenEinde(t) {
    const einde = maak('div', 'einde');
    const beloning = t.sticker
      ? maak('img', t.gouden ? 'plaatje nieuwe-sticker goud' : 'plaatje nieuwe-sticker', { src: stickerPlaatje(t.sticker), alt: '', draggable: false })
      : maak('img', 'plaatje', { src: FEEST_PLAATJE, alt: '', draggable: false });
    einde.append(beloning);
    if (t.nieuwLevel) einde.append(maak('div', 'level nieuw-level', { textContent: String(t.nieuwLevel) }));
    const knoppen = maak('div', 'einde-knoppen');
    knoppen.append(
      knop('thuis', '🏠', 'Naar huis', () => naar('spellen')),
      t.doorNaarNieuwLevel
        ? knop('opnieuw', '▶', 'Volgend level', () => speelLevel(t.nieuwLevel))
        : knop('opnieuw', '↻', 'Nog een keer', () => (t.uitdaging ? speelUitdaging(t.uitdaging) : speelLevel(t.level))),
    );
    einde.append(knoppen);
    scherm.append(einde);
  }

  // --- rekenspel: one som at a time, typed on big number keys -----------------

  function speelSpoor(spoor, level) {
    reken.startRonde(spoor, level);
    naar('reken');
  }

  // The sporen: one row per spoor, its example som and its 4 levels (locked ones locked).
  function tekenSporen() {
    const kop = spelerKop('Ander spel', 'spellen', knop('boek-knop', '📖', 'Stickerboek', () => naar('rekenstickerboek')));
    const rooster = maak('div', 'sporen');
    for (const spoor of reken.sporenOverzicht()) {
      const rij = maak('div', 'spoor-rij');
      rij.append(maak('span', 'spoor-voorbeeld', { textContent: spoor.voorbeeld }));
      for (const { level, open } of spoor.levels) {
        const tegel = knop(open ? 'level spoor-level' : 'level spoor-level dicht', open ? String(level) : '🔒',
          `Spoor ${spoor.spoor} level ${level}`, () => speelSpoor(spoor.spoor, level));
        tegel.disabled = !open;
        rij.append(tegel);
      }
      rooster.append(rij);
    }
    scherm.append(kop, rooster);
  }

  function tekenReken() {
    const t = reken.toestand();
    if (t.fase === 'som') tekenSom(t);
    else if (t.fase === 'klaar') tekenRekenEinde(t);
  }

  // The som in big numbers, with the typed answer in the box. After ✓ the sterren appear
  // (never a clock while she thinks); a wrong answer shows the right one, and → goes on.
  function tekenSom(t) {
    const boven = maak('div', 'spel-boven');
    boven.append(
      knop('thuis klein', '🏠', 'Stoppen', () => {
        reken.stopRonde();
        naar('sporen');
      }),
      voortgangStippen(t.positie, t.aantal, t.inHerhaalstapel),
    );

    const b = t.beantwoord;
    const antwoord = maak('span', b ? (b.goed ? 'antwoord goed' : 'antwoord juist') : 'antwoord',
      { textContent: b && !b.goed ? String(b.antwoord) : t.invoer });
    const regel = maak('div', 'som-regel');
    for (const deel of t.som.regel) regel.append(deel === '?' ? antwoord : maak('span', '', { textContent: deel }));

    const sterren = maak('div', 'som-sterren', { textContent: b && b.goed ? '⭐'.repeat(b.sterren) : '' });

    const toetsen = maak('div', 'cijfertoetsen');
    for (const cijfer of [1, 2, 3, 4, 5, 6, 7, 8, 9]) toetsen.append(cijferToets(cijfer, t.kanTypen));
    const wis = knop('toets wis', '←', 'Weg', () => {
      reken.wisCijfer();
      teken();
    });
    wis.disabled = !t.kanTypen || t.invoer === '';
    toetsen.append(wis, cijferToets(0, t.kanTypen));

    if (b && !b.goed) {
      const verder = knop('toets verder-toets', '→', 'Verder', () => {
        reken.volgendeSom();
        teken();
      });
      toetsen.append(verder);
    } else {
      const ok = knop('toets ok-toets', '✓', 'Klaar', () => {
        const uitkomst = reken.drukOk().uitkomst;
        teken();
        if (uitkomst === 'goed') vierEnDan(() => reken.volgendeSom());
      });
      ok.disabled = !t.okMogelijk;
      toetsen.append(ok);
    }
    scherm.append(boven, regel, sterren, toetsen);
  }

  function cijferToets(cijfer, kanTypen) {
    const toets = knop('toets', String(cijfer), null, () => {
      reken.typCijfer(cijfer);
      teken();
    });
    toets.disabled = !kanTypen;
    return toets;
  }

  // End of a rekenspel ronde: the sterren earned out of the most possible, and any newly opened
  // levels. With the next level of this spoor open, ▶ goes straight into it; otherwise ↻ plays again.
  function tekenRekenEinde(t) {
    const einde = maak('div', 'einde');
    einde.append(
      t.sticker
        ? maak('img', 'plaatje nieuwe-sticker', { src: rekenstickerPlaatje(t.sticker), alt: '', draggable: false })
        : maak('img', 'plaatje', { src: FEEST_PLAATJE, alt: '', draggable: false }),
      maak('div', 'sterren-totaal', { textContent: `⭐ ${t.sterren} / ${t.maxSterren}` }),
    );
    if (t.volgendLevel || t.nieuweSporen.length > 0) {
      const nieuw = maak('div', 'nieuwe-levels');
      if (t.volgendLevel) nieuw.append(maak('div', 'level nieuw-level', { textContent: String(t.volgendLevel.level) }));
      for (const s of t.nieuweSporen) nieuw.append(maak('div', 'level nieuw-level', { textContent: s.voorbeeld }));
      einde.append(nieuw);
    }
    const volgende = t.volgendLevel;
    const knoppen = maak('div', 'einde-knoppen');
    knoppen.append(
      knop('thuis', '🏠', 'Naar de sporen', () => naar('sporen')),
      volgende
        ? knop('opnieuw', '▶', 'Volgend level', () => speelSpoor(volgende.spoor, volgende.level))
        : knop('opnieuw', '↻', 'Nog een keer', () => speelSpoor(t.spoor, t.level)),
    );
    einde.append(knoppen);
    scherm.append(einde);
  }

  // --- schrijfspel: write the woord without the letterspel's hints ------------------

  function speelSchrijfSpoor(spoor, level) {
    schrijf.startRonde(spoor, level);
    naar('schrijf');
  }

  function tekenSchrijfSporen() {
    const kop = spelerKop('Ander spel', 'spellen', knop('boek-knop', '📖', 'Stickerboek', () => naar('schrijfstickerboek')));
    const rooster = maak('div', 'sporen');
    for (const spoor of schrijf.sporenOverzicht()) {
      const rij = maak('div', 'spoor-rij');
      rij.append(maak('span', 'spoor-voorbeeld', { textContent: spoor.voorbeeld }));
      for (const { level, open } of spoor.levels) {
        const tegel = knop(open ? 'level spoor-level' : 'level spoor-level dicht', open ? String(level) : '🔒',
          `Spoor ${spoor.spoor} level ${level}`, () => speelSchrijfSpoor(spoor.spoor, level));
        tegel.disabled = !open;
        rij.append(tegel);
      }
      rooster.append(rij);
    }
    scherm.append(kop, rooster);
  }

  function tekenSchrijf() {
    const t = schrijf.toestand();
    if (t.fase === 'woord') tekenSchrijfWoord(t);
    else if (t.fase === 'klaar') tekenSchrijfEinde(t);
  }

  // The picture, the woord as she types it (in vakjes, or growing), and the klankenkaart or the
  // ABC keyboard. Wrong places turn red until she changes the woord; after the second miss the
  // right woord is shown in blue.
  function tekenSchrijfWoord(t) {
    const boven = maak('div', 'spel-boven');
    boven.append(
      knop('thuis klein', '🏠', 'Stoppen', () => {
        schrijf.stopRonde();
        naar('schrijfsporen');
      }),
      voortgangStippen(t.positie, t.aantal, t.inHerhaalstapel),
    );
    const plaatje = maak('img', 'plaatje schrijf-plaatje', { src: WOORD_PLAATJES + t.plaatje, alt: '', draggable: false });

    const regel = maak('div', 'schrijf-regel');
    const getoond = t.beantwoord && !t.beantwoord.goed
      ? t.beantwoord.tekens.map((k) => ({ tekst: k, klasse: 'schrijf-vak juist' }))
      : t.invoer.map((tekst, i) => ({ tekst, klasse: t.verkeerd.includes(i) ? 'schrijf-vak vol mis' : 'schrijf-vak vol' }));
    for (const vak of getoond) regel.append(maak('span', vak.klasse, { textContent: vak.tekst }));
    if (!t.beantwoord) {
      if (t.vakjes) for (let i = t.invoer.length; i < t.vakjes; i++) regel.append(maak('span', 'schrijf-vak'));
      else if (t.kanTypen) regel.append(maak('span', 'schrijf-vak schrijf-cursor', { textContent: '_' }));
    }
    regel.style.setProperty('--aantal', Math.max(getoond.length + 1, t.vakjes || 0, 4));

    // The keys in their rows (vowel rows have 5 places, so aa sits right below a); ← and ✓ end the
    // last row, so everything fits on a small phone without scrolling.
    const toetsen = maak('div', t.invoerSoort === 'klanken' ? 'schrijf-toetsen klankenkaart' : 'schrijf-toetsen abc');
    const kolommen = Math.max(...t.toetsRijen.map((rij) => rij.length));
    t.toetsRijen.forEach((rij, r) => {
      const rijEl = maak('div', 'toets-rij');
      rijEl.style.setProperty('--kolommen', rij.every((x) => x.klinker) ? 5 : kolommen);
      for (const { teken: klank, klinker } of rij) {
        const toets = knop(klinker ? 'toets schrijf-toets klinker' : 'toets schrijf-toets', klank, null, () => {
          schrijf.tik(klank);
          teken();
        });
        toets.disabled = !t.kanTypen;
        rijEl.append(toets);
      }
      if (r === t.toetsRijen.length - 1) {
        const wis = knop('toets schrijf-toets wis', '←', 'Weg', () => {
          schrijf.wis();
          teken();
        });
        wis.disabled = Boolean(t.beantwoord) || t.invoer.length === 0;
        rijEl.append(wis, schrijfOkToets(t));
      }
      toetsen.append(rijEl);
    });
    scherm.append(boven, plaatje, regel, toetsen);
  }

  // ✓ checks the woord; after the second miss it becomes → to go on.
  function schrijfOkToets(t) {
    if (t.beantwoord && !t.beantwoord.goed) {
      return knop('toets schrijf-toets verder-toets', '→', 'Verder', () => {
        schrijf.volgendWoord();
        teken();
      });
    }
    const ok = knop('toets schrijf-toets ok-toets', '✓', 'Klaar', () => {
      const antwoord = schrijf.drukOk();
      teken();
      if (antwoord.uitkomst === 'goed') vierEnDan(() => schrijf.volgendWoord());
      else if (antwoord.uitkomst === 'nog-eens' && antwoord.teKort && !antwoord.verkeerd.length) wiebel('.schrijf-cursor');
    });
    ok.disabled = !t.okMogelijk;
    return ok;
  }

  function tekenSchrijfEinde(t) {
    const einde = maak('div', 'einde');
    einde.append(t.sticker
      ? maak('img', 'plaatje nieuwe-sticker', { src: schrijfstickerPlaatje(t.sticker), alt: '', draggable: false })
      : maak('img', 'plaatje', { src: FEEST_PLAATJE, alt: '', draggable: false }));
    if (t.volgendLevel || t.nieuweSporen.length > 0) {
      const nieuw = maak('div', 'nieuwe-levels');
      if (t.volgendLevel) nieuw.append(maak('div', 'level nieuw-level', { textContent: String(t.volgendLevel.level) }));
      for (const s of t.nieuweSporen) nieuw.append(maak('div', 'level nieuw-level', { textContent: s.voorbeeld }));
      einde.append(nieuw);
    }
    const volgende = t.volgendLevel;
    const knoppen = maak('div', 'einde-knoppen');
    knoppen.append(
      knop('thuis', '🏠', 'Naar de sporen', () => naar('schrijfsporen')),
      volgende
        ? knop('opnieuw', '▶', 'Volgend level', () => speelSchrijfSpoor(volgende.spoor, volgende.level))
        : knop('opnieuw', '↻', 'Nog een keer', () => speelSchrijfSpoor(t.spoor, t.level)),
    );
    einde.append(knoppen);
    scherm.append(einde);
  }

  // --- telspel: how many things? Count them (tapping helps) and pick the kaartje -------------
  // No text: the kaartjes show stippen with the cijfer, later the cijfer alone. There is a right
  // and a wrong kaartje, but a wrong one is no punishment: the things count themselves, one by
  // one, and the right kaartje lights up, then she goes on.
  const TEL_TELT_ZELF_MS = 550; // ms per thing when the screen counts for her after a wrong kaartje
  const TEL_NA_DEMO_MS = 1600; // ms the right kaartje stays lit after that

  function speelTel() {
    tel.startRonde();
    naar('tel');
  }

  function tekenTel() {
    const t = tel.toestand();
    if (t.fase === 'tel') tekenTelGroepje(t);
    else if (t.fase === 'klaar') tekenTelEinde(t);
  }

  // Up to 5 in a row; more are split over two rows, as even as they go.
  function telRijen(aantal) {
    if (aantal <= 5) return [aantal];
    const eerste = Math.ceil(aantal / 2);
    return [eerste, aantal - eerste];
  }

  // Tapping a thing only helps her count: it is marked, and that is all.
  function telTik(id) {
    tel.tik(id);
    teken();
  }

  function telKies(waarde) {
    const antwoord = tel.kies(waarde);
    if (antwoord.uitkomst === 'niets') return;
    teken();
    if (antwoord.uitkomst === 'goed') {
      strooiSterren();
      vierEnDan(() => tel.volgende());
    } else {
      pauze = true;
      scherm.querySelectorAll('button').forEach((b) => (b.disabled = true));
      straks(antwoord.juist * TEL_TELT_ZELF_MS + TEL_NA_DEMO_MS, () => {
        tel.volgende();
        teken();
      });
    }
  }

  // A kaartje: the stippen (rows of at most 5) with the cijfer under them, or the cijfer alone.
  function telKaartje(waarde, soort) {
    const el = maak('button', 'tel-kaartje ' + soort, { type: 'button' });
    el.setAttribute('aria-label', String(waarde));
    if (soort === 'stippen') {
      const stippen = maak('div', 'kaartje-stippen');
      for (const inRij of telRijen(waarde)) {
        const rij = maak('div', 'kaartje-rij');
        for (let i = 0; i < inRij; i++) rij.append(maak('span', 'kaartje-stip'));
        stippen.append(rij);
      }
      el.append(stippen);
    }
    el.append(maak('span', 'kaartje-cijfer', { textContent: String(waarde) }));
    return el;
  }

  function tekenTelGroepje(t) {
    const boven = maak('div', 'spel-boven');
    boven.append(
      knop('thuis klein', '🏠', 'Stoppen', () => {
        tel.stopRonde();
        naar('spellen');
      }),
      voortgangStippen(t.positie, t.aantalGroepjes, false),
    );
    const fout = t.antwoord && !t.antwoord.goed;
    // The fewer things, the bigger they are (n1 to n5: the most in one row; more are two rows).
    const veld = maak('div', ['tel-veld', 'n' + Math.min(t.aantal, 5), t.geteld === 0 && !t.antwoord ? 'wenk' : ''].join(' ').trim());
    let volgende = 0;
    for (const aantalInRij of telRijen(t.aantal)) {
      const rij = maak('div', 'tel-rij');
      for (let i = 0; i < aantalInRij; i++) {
        const ding = t.dingen[volgende++];
        const klasse = ['tel-ding', fout ? 'demo' : ding.nummer ? 'geteld' : '', !fout && ding.nummer === t.geteld ? 'net-geteld' : '']
          .join(' ').replace(/\s+/g, ' ').trim();
        const el = maak('button', klasse, { type: 'button' });
        el.setAttribute('aria-label', 'Tellen');
        el.append(maak('img', '', { src: WOORD_PLAATJES + t.plaatje, alt: '', draggable: false }));
        if (fout) el.style.setProperty('--vertraging', (volgende - 1) * TEL_TELT_ZELF_MS + 'ms');
        if (fout || ding.nummer) el.append(maak('span', 'tel-vink', { textContent: '✓' }));
        if (!t.antwoord && !ding.nummer) el.addEventListener('click', () => telTik(ding.id));
        rij.append(el);
      }
      veld.append(rij);
    }
    const kaartjes = maak('div', 'tel-kaartjes');
    if (fout) kaartjes.style.setProperty('--wacht', t.antwoord.juist * TEL_TELT_ZELF_MS + 'ms');
    for (const waarde of t.kaartjes) {
      const kaartje = telKaartje(waarde, t.kaart);
      if (t.antwoord) {
        if (waarde === t.antwoord.juist) kaartje.classList.add('juist');
        else if (waarde === t.antwoord.gekozen) kaartje.classList.add('mis');
        else kaartje.classList.add('weg');
      } else {
        kaartje.addEventListener('click', () => telKies(waarde));
      }
      kaartjes.append(kaartje);
    }
    scherm.append(boven, veld, kaartjes);
  }

  function tekenTelEinde(t) {
    const einde = maak('div', 'einde');
    einde.append(t.sticker
      ? maak('img', 'plaatje nieuwe-sticker', { src: telstickerPlaatje(t.sticker), alt: '', draggable: false })
      : maak('img', 'plaatje', { src: FEEST_PLAATJE, alt: '', draggable: false }));
    const knoppen = maak('div', 'einde-knoppen');
    knoppen.append(
      knop('thuis', '🏠', 'Naar huis', () => naar('spellen')),
      knop('opnieuw', '↻', 'Nog een keer', speelTel),
    );
    einde.append(knoppen, knop('boek-knop', '📖', 'Stickerboek', () => naar('telstickerboek')));
    scherm.append(einde);
  }

  // --- leesspel: find the foutje in a verhaaltje ------------------------------

  function speelLeesLevel(nummer) {
    lees.startRonde(nummer);
    naar('lees');
  }

  function tekenLeesLevels() {
    const kop = spelerKop('Ander spel', 'spellen', knop('boek-knop', '📖', 'Stickerboek', () => naar('leesstickerboek')));
    const raster = maak('div', 'levels');
    for (const level of lees.levels()) {
      const tegel = knop(level.open ? 'level' : 'level dicht', level.open ? String(level.level) : '🔒', 'Level ' + level.level,
        () => speelLeesLevel(level.level));
      tegel.disabled = !level.open;
      raster.append(tegel);
    }
    scherm.append(kop, raster);
  }

  function tekenLees() {
    const t = lees.toestand();
    if (t.fase === 'verhaaltje') tekenVerhaaltje(t);
    else if (t.fase === 'klaar') tekenLeesEinde(t);
  }

  // The verhaaltje in big letters, every word a button. A tap frames a word, ✓ checks it. Once
  // answered, the foutje shows the right word: in its place when found, above it when missed.
  function tekenVerhaaltje(t) {
    const boven = maak('div', 'spel-boven');
    boven.append(
      knop('thuis klein', '🏠', 'Stoppen', () => {
        lees.stopRonde();
        naar('leeslevels');
      }),
      voortgangStippen(t.positie, t.aantal, t.inHerhaalstapel),
    );

    // Every sentence on its own line, as in her reading books.
    const verhaal = maak('div', t.zinnen.length >= LANG_VERHAALTJE ? 'verhaaltje lang' : 'verhaaltje');
    t.zinnen.forEach((zin, z) => {
      const regel = maak('div', 'zin');
      zin.forEach((woord, w) => regel.append(leesWoord(woord, z, w, t.beantwoord), ' '));
      verhaal.append(regel);
    });

    // "Alles klopt": a button in the last level; once answered, a verhaaltje without a foutje
    // says so (green when she found it, blue when it is shown to her).
    const allesKlopt = maak('div', 'alles-klopt-plek');
    if (t.allesKloptKnop && !t.beantwoord) {
      const knopKlopt = knop(t.allesKloptGemarkeerd ? 'alles-klopt gemarkeerd' : 'alles-klopt', 'alles klopt 👍', null, () => {
        lees.tikAllesKlopt();
        teken();
      });
      allesKlopt.append(knopKlopt);
    } else if (t.beantwoord && t.beantwoord.geenFoutje) {
      allesKlopt.append(maak('div', t.beantwoord.goed ? 'alles-klopt verbeterd' : 'alles-klopt getoond', { textContent: 'alles klopt 👍' }));
    }

    let knopOnder;
    if (t.beantwoord) {
      knopOnder = knop('verder', '→', 'Verder', () => {
        lees.volgendVerhaaltje();
        teken();
      });
    } else {
      knopOnder = knop('ok', '✓', 'Klaar', () => {
        const antwoord = lees.drukOk();
        teken();
        if (antwoord.uitkomst === 'goed') vierEnDan(() => lees.volgendVerhaaltje());
        else if (antwoord.uitkomst === 'nog-eens') wiebel(antwoord.allesKlopt ? '.alles-klopt' : `[data-plek="${antwoord.zin}-${antwoord.woord}"]`);
      });
      knopOnder.disabled = !t.okMogelijk;
    }
    scherm.append(boven, verhaal, allesKlopt, knopOnder);
  }

  function leesWoord(woord, z, w, beantwoord) {
    if (woord.foutje && woord.foutje.gevonden) {
      return maak('span', 'lees-woord verbeterd', { textContent: woord.foutje.goed });
    }
    if (woord.foutje) {
      // Missed: the foutje stays, with the right word above it.
      const gemist = maak('span', 'lees-woord gemist');
      gemist.append(maak('span', 'goed-erboven', { textContent: woord.foutje.goed }), maak('span', 'fout-woord', { textContent: woord.tekst }));
      return gemist;
    }
    const el = knop(woord.gemarkeerd ? 'lees-woord gemarkeerd' : 'lees-woord', woord.tekst, null, () => {
      lees.tikWoord(z, w);
      teken();
    });
    el.dataset.plek = z + '-' + w;
    el.disabled = Boolean(beantwoord);
    return el;
  }

  // A wrong choice (a right word, or "alles klopt" while there is a foutje) wiggles, and she
  // tries once more.
  function wiebel(selector) {
    const el = scherm.querySelector(selector);
    if (!el) return;
    pauze = true;
    el.classList.add('mis');
    scherm.querySelectorAll('button').forEach((b) => (b.disabled = true));
    straks(PAUZE_NA_MIS, teken);
  }

  function tekenLeesEinde(t) {
    const einde = maak('div', 'einde');
    einde.append(t.sticker
      ? maak('img', 'plaatje nieuwe-sticker', { src: leesstickerPlaatje(t.sticker), alt: '', draggable: false })
      : maak('img', 'plaatje', { src: FEEST_PLAATJE, alt: '', draggable: false }));
    if (t.nieuwLevel) einde.append(maak('div', 'level nieuw-level', { textContent: String(t.nieuwLevel) }));
    const knoppen = maak('div', 'einde-knoppen');
    knoppen.append(
      knop('thuis', '🏠', 'Naar de levels', () => naar('leeslevels')),
      t.nieuwLevel
        ? knop('opnieuw', '▶', 'Volgend level', () => speelLeesLevel(t.nieuwLevel))
        : knop('opnieuw', '↻', 'Nog een keer', () => speelLeesLevel(t.level)),
    );
    einde.append(knoppen);
    scherm.append(einde);
  }

  // Opened from a gezin's link (or its QR code): link this device, and take the code out of the
  // address bar so it isn't shared further by accident.
  if (gezin) {
    const code = gezinscodeUitLink(location.hash);
    if (code) {
      if (code !== gezin.gezinscode()) gezin.koppel(code);
      history.replaceState(null, '', location.pathname + location.search);
    }
  }
  teken();
  deelMetGezin();
  // Share again when the internet comes back, and when the game comes back to the front (a
  // phone often keeps the page open in the background for days).
  window.addEventListener('online', deelMetGezin);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') deelMetGezin();
  });
})();
