# Woorden bouwen (Leerspel)

A Dutch learning game for groep 3: in the letterspel you see a picture and build the
word from klank-tegels; in the rekenspel you answer sommen on sporen that get harder; in the telspel, for a younger child who cannot read yet, you count things by tapping each one.
See `SPEC.md` for what it does and `GLOSSARY.md` for the words we use.

## Play

Online: **https://abelbosman-a11y.github.io/leerspel/** (GitHub Pages, updated on every push to `main`).
After one visit it also opens without internet (a service worker keeps a copy of the game).

Test version: **https://abelbosman-a11y.github.io/leerspel-test/** (repository `leerspel-test`).
Every change goes there first; only after the parent has tried it does it go to the real game.
It saves its progress separately (under its own name, `leerspel-test`) and is not linked to the
gezin unless linked by hand, so trying things there never touches the real progress.

Or offline: open `index.html` in a browser (double-click it). No installation or internet needed.

Progress is saved in the browser, per address and per browser: the online game, the local
file, Edge and Chrome each keep their own progress, and it does not move between them.

## Test

The spel module (all game rules) is tested with Node's built-in test runner:

    npm test

Node is only needed for the tests, not for playing.

The woordenlijst (`data/woordenlijst.js`) is checked with pytest: every woord has a
picture, its klanken spell the woord, no duplicates, enough woorden per level, and
the early levels only use their own klank patterns:

    python -m pytest test

After adding or removing a file of the game (a picture, a script), update the list of
files the service worker keeps for offline play (pytest checks it):

    python tools/bestandenlijst.py

The verhaaltjes of the leesspel (`data/verhaaltjes.js`) are checked with pytest as well: every
foutje is a real Dutch word (the OpenTaal word list in `test/opentaal/`), one klank away from
the right word. After changing them, update the overview for the parent (`docs/verhaaltjes.md`):

    python tools/verhaaltjesoverzicht.py

## Credits

- Pictures (woorden, dieren, stickers, gouden stickers, rekenstickers, leesstickers and schrijfstickers): [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji), MIT license (`img/LICENSE-fluentui-emoji.txt`).
- Dutch word list for checking the leesspel's foutjes (tests only): [OpenTaal](https://github.com/OpenTaal/opentaal-wordlist), Revised BSD License or CC BY 3.0 (`test/opentaal/LICENSE.txt`, version in `test/opentaal/datetimeversion.txt`).
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT license (`js/vendor/LICENSE-qrcode-generator.txt`).
- Font: [Andika](https://software.sil.org/andika/) by SIL International, SIL Open Font License (`fonts/OFL.txt`).
