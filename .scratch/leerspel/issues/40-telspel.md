# 40: Telspel (a how-many game for the little sister)

**What to build:** A fifth spel for a child of 3 who cannot read: a groepje of things, and she answers "how many?" by picking one of four kaartjes (stippen with their cijfer, later the cijfer alone). Tapping the things only helps her count. A wrong kaartje is a fout without punishment: the things count themselves and the right kaartje lights up. A ronde of 5 groepjes, the biggest one growing from 3 up to 10 (at most 2 fouten), a sticker at the end from its own set (animals, toys and things) in its own stickerboek. No text, no sound. New telspel module with the rules (no DOM), tested through its interface. Saved and shared progress as opslag version 6.

See `SPEC.md` (user stories 114-123; Sixth version).

**Blocked by:** none

**Status:** done on the test version, waiting for the parent to try it

- [x] Telspel tile (three apples) on the spel choice screen; long press starts it over
- [x] A groepje, tapping to count as a help, four kaartjes (stippen with cijfer, later cijfers)
- [x] Right: the happy animation; wrong: the things count themselves and the right kaartje lights up
- [x] Ronde of 5, growing biggest groepje (3 to 10, at most 2 fouten), cijfers after 10, sticker every ronde, stickerboek
- [x] Opslag version 6 with migration and merge rule
- [x] Tests through the telspel's interface, pytest for the pictures
- [ ] Tried by the parent with the child, then to the real game

## Comments

- First built as "tap each thing and see the dots", with no wrong answer. The parent found it was nothing to play: it could only be done right. Rebuilt as a how-many question with a right and a wrong answer.
- Decisions from the interview with the parent: she can count to 10 by heart (9 before 7) but not things above 3; the game must explain itself (no text, no voice for now); four kaartjes; stippen with cijfers first, then cijfers alone; a wrong kaartje shows the right answer at once instead of another try; every spel stays visible for every speler (a separate link or hiding spellen can come later).
- Choices made by the builder, to try out: at most 2 fouten still grows the biggest groepje; after 10 the cijfers start at 3 again; no herhaalstapel for the groepjes she got wrong.
- 20 stickers: the Fluent Emoji set had few pictures left that are not used elsewhere in the game (the test forbids reuse), so the set is animals, toys and things.
- The things she counts are woorden pictures (appel, bal, ster, bloem, banaan, vis, ballon, peer, taart, auto).
