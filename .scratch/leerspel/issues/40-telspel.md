# 40: Telspel (a counting game for the little sister)

**What to build:** A fifth spel for a child of 3 who cannot read: tap each thing of a groepje once and see the dots and then the number. A ronde of 5 groepjes, the biggest one growing with every finished ronde from 3 up to 10, a sticker at the end from its own set (animals, toys and things) in its own stickerboek. No text, no wrong answers, no sound. New telspel module with the rules (no DOM), tested through its interface. Saved and shared progress as opslag version 6.

See `SPEC.md` (user stories 114-122; Sixth version).

**Blocked by:** none

**Status:** done on the test version, waiting for the parent to try it

- [x] Telspel tile (three apples) on the spel choice screen; long press starts it over
- [x] Tap and count, dots, the number at the end, happy animation, ✓ on counted things
- [x] Ronde of 5, growing biggest groepje (3 to 10), sticker every ronde, stickerboek
- [x] Opslag version 6 with migration and merge rule
- [x] Tests through the telspel's interface, pytest for the pictures
- [ ] Tried by the parent with the child, then to the real game

## Comments

- Decisions from the interview with the parent: she can count to 10 by heart (9 before 7) but not things above 3, so the game trains one tap per thing; it must explain itself (no text, no voice for now); every spel stays visible for every speler (a separate link or hiding spellen can come later); growth is automatic.
- 20 stickers: the Fluent Emoji set had few pictures left that are not used elsewhere in the game (the test forbids reuse), so the set is animals, toys and things.
- The things she counts are woorden pictures (appel, bal, ster, bloem, banaan, vis, ballon, peer, taart, auto).
