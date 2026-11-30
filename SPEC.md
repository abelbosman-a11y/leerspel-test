# Spec: Leerspel, a Dutch spelling game for groep 3

Status: ready-for-agent

Vocabulary follows `GLOSSARY.md` (woord, klank, tegel, vakje, afleider, level, ronde, fout, herhaalstapel, oefenwoord, sticker, stickerboek, speler, spel, uitdaging, som, spoor, ster, groepje).

The first version (user stories 1–53) is built. The second version adds uitdagingen to the letterspel, a rekenspel, and keeping progress safe across updates (user stories 54–80).

## Problem Statement

Sam is 6, in groep 3, and learning to read and write with Veilig Leren Lezen. She has learned nearly all klanken, but she needs lots of playful practice turning a spoken word into the right klanken in the right order. Existing apps are mostly English, don't follow how Dutch schools teach klanken (`aa`, `oe`, `ij` as one sound), or are full of ads and text she can't read yet. Her parents want a simple, calm game she can play on a phone or a laptop. It should get harder as she gets better, and it should bring back the words she gets wrong until they stick. Siblings should be able to play it too, each with their own progress.

## Solution

A Dutch spelling game that runs in the web browser on a phone or a laptop. A speler picks themselves on the start screen and chooses a level. In each ronde of 8 woorden they see a picture and a row of empty vakjes, one per klank, plus shuffled tegels showing klanken (sometimes with afleiders). They tap tegels into the vakjes and press ✓.

Wrong tegels are marked and go back, and the speler gets one more try. After that, the correct woord is shown. Woorden with a fout are played once more at the end of the ronde (the herhaalstapel) and come back at the start of later rondes as oefenwoorden. A good ronde unlocks the next of 12 levels. Every finished ronde earns a sticker for the speler's stickerboek.

The game is in Dutch, uses minimal text and big icons, and needs no reading to play. The first version runs locally by opening the page on the laptop. Hosting on GitHub Pages and syncing progress across devices come later.

## User Stories

### Spelers

1. As a speler, I want to see a start screen with a big button for every speler, so that I can start playing by tapping my own name.
2. As a speler, I want my button to show my name and an animal picture I chose, so that I can recognise my button without reading.
3. As a parent, I want to add a new speler with a "+" button by typing a name, so that a sibling can also play.
4. As a new speler, I want to choose an animal picture for myself, so that the game feels like mine.
5. As a speler, I want my own levels, oefenwoorden and stickerboek, separate from other spelers, so that my sibling's progress doesn't mix with mine.
6. As a parent, I want to delete a speler with a long press and a confirmation, so that progress can't be wiped with a single accidental tap.
7. As a speler, I want the game to remember my progress when I close and reopen it on the same device, so that I don't have to start over.

### Choosing a level

8. As a speler, I want to see all 12 levels with the locked ones clearly locked, so that I know what I can play and what is still coming.
9. As a speler, I want to pick any unlocked level, so that I can play an easier level again when I want to feel confident.
10. As a new speler, I want level 1 to be unlocked from the start, so that I can play right away.
11. As a speler, I want to clearly see which level I've reached, so that I feel proud of my progress.

### Playing a woord

12. As a speler, I want to see a big, clear picture of the woord, so that I know which word to spell.
13. As a speler, I want to see one empty vakje per klank, so that I know how many sounds the word has.
14. As a speler, I want each tegel to show one klank (like `aa` or `oe` as one tegel), so that it matches how I learn at school.
15. As a speler, I want all tegels in lowercase, in a font where the letters look like the ones I write, so that I'm not confused by capitals or unfamiliar letter shapes.
16. As a speler, I want the tegels shuffled, so that I really have to think about the order.
17. As a speler, I want to tap a tegel to put it in the first empty vakje, so that placing tegels is easy with small fingers.
18. As a speler, I want to tap a placed tegel to send it back, so that I can fix a mistake before pressing ✓.
19. As a speler, I want to also be able to drag a tegel to a specific vakje, so that I can place it where I want.
20. As a speler, I want the ✓ button to only be usable when all vakjes are filled, so that I don't check a half-finished word.
21. As a speler, I want the woord to be checked only when I press ✓, so that I can think about and fix the whole word myself first.
22. As a speler, I want a happy animation when my word is right, so that I feel rewarded.
23. As a speler, I want wrong tegels to turn red and go back while the right ones stay, so that I can see what to fix and try again.
24. As a speler, I want to see the correct word in a friendly way after my second wrong try, so that I learn it and am not stuck.
25. As a speler, I never want to see a score go down, a buzzer or a "fail" message, so that the game stays fun and safe.
26. As a speler in a harder level, I want afleiders among the tegels, so that I have to really know which klanken belong in the word.

### Rondes

27. As a speler, I want a ronde to have 8 woorden, so that it's short enough to finish.
28. As a speler, I want to see how far I am in the ronde, so that I know when it ends.
29. As a speler, I want to play the woorden I got wrong once more right after the 8 woorden (the herhaalstapel), so that I practise them while they're fresh.
30. As a speler, I want the herhaalstapel to be played only once and not repeat endlessly, so that a ronde doesn't drag on.
31. As a speler, I want a sticker at the end of every finished ronde, so that I have something to collect.
32. As a speler, I want to see my stickerboek, so that I can look at all the stickers I've earned.
33. As a speler, I want to be able to stop a ronde halfway and go back home, so that I'm not trapped in a game.

### Oefenwoorden

34. As a speler, I want a woord I got wrong to come back at the start of later rondes, so that I keep practising it until I know it.
35. As a speler, I want at most 3 oefenwoorden at the start of a ronde, so that a ronde isn't only hard words.
36. As a speler, I want oefenwoorden from any level I've played to come back, even when I play another level, so that I don't forget them.
37. As a speler, I want an oefenwoord to stop coming back after I've spelled it right twice in a row on the first try, so that words I've learned leave the list.
38. As a speler, I want a woord I get wrong again to stay an oefenwoord and start counting from zero, so that it really sticks before it disappears.

### Levels and progress

39. As a speler, I want the next level to unlock when I finish a ronde with at most 1 fout, so that I go up when I'm ready.
40. As a speler, I want the game to continue straight into the newly unlocked level, so that I feel I'm moving forward.
41. As a speler, I want only my first attempt at each of the 8 woorden to count towards unlocking, so that the herhaalstapel and second tries don't change whether I passed.
42. As a speler, I want to replay a level I didn't pass without losing anything, so that I can try again.
43. As a speler, I want the levels to slowly get harder: short vowels, long vowels, two-letter klanken, afleiders, consonant clusters, sch/ng/nk/ch, longer words, two-syllable words, so that each step is only a little bit harder.
44. As a speler, I want woorden within a level not to repeat inside one ronde (apart from the herhaalstapel), so that every woord in the 8 is different.

### Interface and devices

45. As a speler who is still learning to read, I want to be able to play without reading any text, so that I can play on my own.
46. As a parent, I want all text in the game to be in Dutch, so that it fits how Sam learns.
47. As a speler, I want the game to fit a phone screen held upright, with big tap targets, so that it's comfortable on a phone.
48. As a speler, I want the game to also work on a laptop with a mouse, so that I can play there too.
49. As a parent, I want to open the game on the laptop by just opening the page, with no installation, so that it's easy to start.
50. As a parent, I want no ads, no accounts and no internet needed to play locally, so that it's safe and simple.

### Woordenlijst

51. As a parent, I want every woord to be a simple Dutch noun that a 6-year-old knows and that has a clear picture, so that the picture leaves no doubt about the word.
52. As a parent, I want each level's woorden to only use the klanken and patterns of that level, so that the difficulty matches the level.
53. As a developer, I want a check that every woord has a picture and that its klanken together spell the woord, so that broken entries are caught before Sam sees them.

### Uitdagingen (second version)

54. As a speler, I want an extra-hard bonus level (an uitdaging) after levels 3, 6, 9 and 12, so that I can practise the klanken I mix up when I feel like it.
55. As a speler, I want an uitdaging to open once I've passed the level before it, and skipping it never to block the next level, so that the normal ladder stays the same.
56. As a speler, I want the afleiders in an uitdaging to be the klanken that look or sound like the woord's own klanken (`d` next to `b`), so that I really practise telling them apart.
57. As a speler, I want the uitdagingen to cover, in order: `b`/`d`/`p`; short versus long (`a`/`aa`, `e`/`ee`, `o`/`oo`, `u`/`uu`); `s`/`z`, `f`/`v`, `m`/`n`, `g`/`ch`; and `ei`/`ij`, `au`/`ou`, `eu`/`ui`, `ie`/`ee` mixed with all earlier pairs.
58. As a speler, I want a gouden sticker when I finish an uitdaging with at most 1 fout, and a normal sticker otherwise, so that it's special to really pass it but always fun to try.
59. As a speler, I want each uitdaging to have its own gouden sticker, shown with a gold frame in my stickerboek, so that I can collect all 4.
60. As a speler, I want herhaalstapel and oefenwoorden to work in an uitdaging just as in a normal level.

### Choosing a spel (second version)

61. As a speler, I want to choose between 🔤 letterspel and 🔢 rekenspel after choosing myself, so that I can play the game I feel like.
62. As a speler, I want my own levels and my own stickerboek in each spel, so that each spel feels like its own collection.
63. As a parent, I want Sam's progress from the first version to be kept when the game updates to the second version, so that she doesn't lose her levels and stickers.

### Rekenspel (second version)

64. As a speler, I want to see one som at a time in big numbers, so that I can read it easily.
65. As a speler, I want to type my answer on big number keys 0–9, with ← to remove a digit and ✓ to check, so that I really work out the answer myself.
66. As a speler, I want ⭐ for a right answer, ⭐⭐ for a faster one and ⭐⭐⭐ for a fast one, so that I'm proud of getting quicker.
67. As a speler, I never want to see a clock running or a time limit while I'm thinking, so that it never feels stressful; the stars only appear after I answer.
68. As a speler, I want a wrong answer to get no stars and show me the right answer in a friendly way, so that I learn it.
69. As a speler, I want the sommen I got wrong to come back once after the 8 sommen of the ronde, so that I practise them while they're fresh (these don't change my stars).
70. As a speler, I want a ronde to have 8 sommen and to pass the level with at least 20 of the 24 possible stars.
71. As a speler, I want a sticker for every finished ronde, even if I didn't pass the level.
72. As a speler, I want the rekenspel split into sporen, each a kind of som, each with 4 levels that ask for the same kind of som but faster answers for 2 and 3 stars.
73. As a speler, I want passing level 1 of a spoor to open both level 2 of that spoor and level 1 of the next spoor, so that I can try new kinds of sommen early and come back later to get faster.
74. As a speler, I want to see the sporen as rows of 4 levels with locks, and to replay anything that's open.
75. As a speler, I want the sporen to go, in order: adding up to 10; subtracting up to 10; adding and subtracting up to 20 without crossing ten; crossing ten; the tables of 1, 2, 5 and 10; the other tables; sommen with a gap (`4 + _ = 9`); adding three numbers; tens up to 100; dividing by the tables of 1, 2, 5 and 10.
76. As a speler, I want no answer ever to be below 0, so that every som is one I've learned.
77. As a parent, I want the time limits for 2 and 3 stars to be in one easy-to-change list, so that they can be tuned after playing.

### Keeping progress (second version)

78. As a parent, I want progress saved automatically, as now, with nothing to remember to press.
79. As a parent, I want to reset one spel for one speler (after a confirmation), so that Sam can start a spel over without losing the other spel.
80. As a parent, I want the game online at one fixed address, so that updates never lose progress and she can play on the phone.

### Playing on more devices (third version)

81. As a parent, I want all spelers and their progress in both spellen to be the same on every device of our gezin, so that she can play on the phone and the laptop and keep her levels and stickers.
82. As a parent, I want to link a device by scanning a QR code shown on a device that is already linked, so that there is no mail, account, password or code to type.
83. As a parent, I want the first device to become a gezin with one long press on a small ☁️ on the spelers screen and one tap, so that setting it up is as simple as possible.
84. As a parent, I want progress already on a device to be merged into the gezin when I link it: a speler with the same name and dier becomes one speler with the best of both, so that nothing is lost.
85. As a speler, I want to keep playing without internet, and have my progress shared once the device is online again, without noticing anything.
86. As a parent, I want the ☁️ to show whether everything is shared or not yet, so that I can check it without asking.
87. As a parent, I want two spelers to be able to play at the same time on different devices, and even one speler on two devices, without losing levels: the highest level counts, per sticker the highest count, and the oefenwoorden of the latest ronde.
88. As a parent, I want deleting a speler or starting a spel over to happen on every device of the gezin, so that the old progress doesn't come back when merging.
89. As a parent, I want the online game to open without internet once it has been opened before, so that she can play in the car.
90. As a parent, I want to set up the online database once with a step-by-step guide, so that I don't need to understand it.

### Leesspel (fourth version)

The speler reads well, but reads too fast: after a few words she predicts the rest of the sentence and fills in words she didn't really read. The leesspel rewards reading every word precisely, and makes guessing fail.

91. As a speler, I want a third spel, the leesspel, on the spel choice screen, so that I can practise reading.
92. As a parent, I want the spel choice screen to have room for more spellen later, so that new spellen can be added without redesigning it.
93. As a speler, I want to read a short verhaaltje in which one word has been swapped for a word that looks almost the same (*kat* → *kas*), and find that foutje, so that I learn to read every word instead of guessing.
94. As a speler, I want to tap a word to mark it and then press ✓ to check it, so that I think once more before answering.
95. As a speler, when I found the foutje, I want it to turn into the right word (*kas* → *kat*) with a happy animation, so that I see what should have been there.
96. As a speler, when I tapped a word that was right, I want it to shake and get one more try; after a second miss I want to see the foutje with the right word above it, so that I see where I read too fast.
97. As a speler, I want verhaaltjes I missed to come back once at the end of the ronde, like the herhaalstapel.
98. As a speler, I want levels that grow from 2 sentences to 5 lines, and foutjes that look more and more like the right word, ending with the confusable letters I find hard (b/d, p, s/z).
99. As a speler, in the last level, I want some verhaaltjes to have no foutje at all, with an "alles klopt 👍" button, so that I learn to read to the end.
100. As a speler, I want no clock and no stars for speed, so that reading slowly is never punished.
101. As a speler, I want a sticker after every ronde from the leesspel's own set (zee en strand), in its own stickerboek.
102. As a parent, I want every foutje to be a real Dutch word that differs from the right word in one klank, checked automatically, so that there is never a second right answer.
103. As a parent, I want an overview of all verhaaltjes that I can read through, so that I can check they are good and fun before she plays them.
104. As a parent, I want the leesspel's progress shared with the gezin like the other spellen.

### Schrijfspel (fifth version)

The letterspel gives two hints: the number of vakjes (how long the woord is) and a few tegels (which klanken are in it). In the end she must spell a woord without them. The schrijfspel takes the hints away step by step.

105. As a speler, I want a fourth spel, the schrijfspel, whose tile shows a half-written woord (`ma_`), so that I can practise writing woorden myself.
106. As a speler, I want to spell the woord for a picture on a klankenkaart with all klanken, like the one in my class (aa next to a), with the vakjes showing how long the woord is.
107. As a speler, later I want the same without vakjes: the woord grows as I tap, and I press ✓ when I think it is complete.
108. As a speler, later still I want to type the woord with single letters on a big ABC keyboard (in alphabet order, without q, x and y), as when writing on paper.
109. As a speler, as an advanced step I want woorden I can't spell by ear (ei/ij, au/ou, g/ch, a -d that sounds like t), so that I learn how they are written.
110. As a speler, I want the sporen as rows of 4 levels, from easy to hard woorden, opening like the rekenspel's.
111. As a speler, I want wrong letters marked and one more try, then the right woord, and my fouten once more at the end of the ronde, like in the letterspel.
112. As a speler, I want a sticker after every ronde from the schrijfspel's own set (eten en snoep), in its own stickerboek, and no clock.
113. As a parent, I want the schrijfspel's progress saved and shared with the gezin like the other spellen.

### Telspel (sixth version)

A second child, 3 years old and almost 4, cannot read yet and counts to 10 by heart (not always in the right order), but cannot reliably count things above 3. She must be able to play alone once a parent has started the game. The telspel asks her "how many?", the one thing she cannot do yet.

114. As a young speler who cannot read, I want a fifth spel, the telspel, whose tile shows three apples, so that I can find my own game by its picture.
115. As a young speler, I want a groepje of things (apples, balls, fish) in big, well-spaced pictures, so that I can see and count them.
116. As a young speler, I want to tap the things to count them, each tapped thing jumping and staying marked with a ✓, so that I can count by touching each thing once; tapping is only a help and never answers the question.
117. As a young speler, I want to answer "how many?" by picking one of four kaartjes, first with stippen and their cijfer, so that I can match the stippen to the things and slowly learn the cijfers.
118. As a young speler, later I want kaartjes with only the cijfer, so that I learn the cijfers themselves.
119. As a young speler, I never want a punishment, a clock, a buzzer or any text I can't read: after a wrong kaartje the things count themselves one by one and the right kaartje lights up, then I go on, so that I learn from it and the game explains itself.
120. As a young speler, I want a happy animation when my kaartje is right.
121. As a young speler, I want to start with groepjes of 1 to 3, and the biggest groepje one bigger after every ronde with at most 2 fouten, up to 10, with nothing locked, so that it grows with me; after a good ronde at 10 the kaartjes show only cijfers and it starts at 3 again.
122. As a young speler, I want a ronde of 5 groepjes and a sticker from the telspel's own set (animals, toys and things) in its own stickerboek at the end, so that I have something to collect.
123. As a parent, I want to start the telspel over for her with a long press (as for the other spellen), and her progress saved and shared with the gezin like the other spellen.

## Implementation Decisions

- **Platform and language**: A static website in plain HTML, CSS and JavaScript. There is no framework and no build step, so the game runs by opening the page in a browser (also from the local file system) and can later be put on GitHub Pages unchanged. Python was considered but doesn't fit: Python in the browser (Pyodide) is too heavy for a phone, and a Python server rules out free static hosting.
- **Modules**:
  - **Spel (game core)**: owns all rules and state of a speler's game: building a ronde, placing and removing tegels, checking on ✓, the second-try rule, the herhaalstapel, oefenwoord bookkeeping, level unlocking and sticker awarding. It contains no screen or browser code. Its interface is small and action-shaped, roughly: start a ronde for a speler at a level; place a tegel; remove a tegel; press ✓ (returns the outcome: correct, try again with the wrong vakjes marked, or shown-correct); move to the next woord; finish the ronde (returns the sticker earned and whether a level unlocked). It can also be asked for the current state to render.
  - **Opslag (storage)**: loads and saves all spelers and their progress. It is passed into the spel module from outside. Version 1 stores everything in the browser's local storage, as one versioned record so that it can be migrated later. A Firebase-backed version can replace it later behind the same interface without changes to the spel module.
  - **Woordenlijst (word list data)**: per level, a list of woorden. Each woord has its spelling, its klanken in order, and its picture. The data lives in a plain data file, separate from code.
  - **Scherm (UI)**: renders screens (speler choice, level choice, playing a woord, end of ronde, stickerboek) from spel state, and turns taps and drags into spel actions. It's kept thin.
  - **Randomness**: the spel module takes its source of randomness (for picking and shuffling woorden and tegels) from outside, so rondes can be reproduced in tests.
- **Rules (settled)**:
  - A ronde is 8 woorden: first up to 3 oefenwoorden (from any level, oldest first), then new woorden from the chosen level. No woord appears twice among the 8.
  - The ✓ check happens only when all vakjes are full. Tegels in the wrong vakje are marked and returned and correct ones stay. A second wrong ✓ shows the correct woord. A woord is a fout if the first ✓ was wrong.
  - Because tegels carry klanken, two identical tegels (e.g. two `p` tegels) are interchangeable. Correctness compares the klank in each vakje, not tegel identity.
  - Afleiders: none in levels 1 to 3, 1 in level 4, then increasing to 3 in level 12, per the level table. Afleiders are klanken from the same level that don't occur in the woord.
  - After the 8 woorden, the herhaalstapel (this ronde's fouten) is played exactly once. Its results don't affect unlocking.
  - The next level unlocks when a ronde had at most 1 fout among the first attempts of its 8 woorden. The game then continues into the new level.
  - An oefenwoord has a streak counter. A correct first try raises it, a fout resets it to 0, and at 2 it stops being an oefenwoord.
  - Every finished ronde (including its herhaalstapel) earns one sticker. A ronde abandoned halfway earns none and doesn't unlock anything, but fouten made so far do become oefenwoorden.
- **Level ladder** (12 levels, about 20 to 30 woorden each; more can be added later):
  1. 3 klanken, short vowels (kat, vis, bal, pop)
  2. 3 klanken, long vowels aa/ee/oo/uu (maan, boom, vuur)
  3. 3 klanken, oe/ie/ui/eu/ij/ei (voet, muis, ijs, geit)
  4. Levels 1 to 3 mixed, 1 afleider
  5. Consonant cluster at the end (kast, tent, wolf)
  6. Consonant cluster at the start (slak, krab, step)
  7. Both, up to 5 klanken (klok, fiets, trein)
  8. sch-, -ng, -nk, ch (schoen, ring, bank)
  9. 4 to 6 klanken, 2 afleiders
  10. Two-syllable words (konijn, tomaat, ballon)
  11. Longer words (olifant, banaan, paraplu)
  12. Mixed hard words, 3 afleiders
- **Klanken**: tegels follow Veilig Leren Lezen: multi-letter klanken (aa, ee, oo, uu, oe, ie, ui, eu, ij, ei, ou, au, ch, sch where taught as a unit, ng, nk) are one tegel. Single-letter tegels may appear in a later version but are out of scope now.
- **Pictures**: Microsoft Fluent Emoji (3D style, MIT license), bundled with the game so every device shows the same picture. Woorden without a fitting picture are left out of the list. The source can be swapped later (e.g. AI-generated images) because each woord refers to its picture through the woordenlijst.
- **Speler data**: each speler has an id, a name, an animal picture, the highest unlocked level, their oefenwoorden (woord plus streak) and their stickers. There is no password and no parent lock. Deleting needs a long press and a confirmation.
- **Interface**: Dutch, minimal text, icons for actions (✓, ←, 🏠). Portrait phone layout first, also usable with a mouse. Large tap targets. Tap to place is the main interaction and drag-and-drop is supported. A child-friendly font with single-storey `a` and `g`.
- **Rewards**: stickers are animal or fun pictures from the same picture set, collected in a stickerboek per speler.

### Second version

- **Order of building**: uitdagingen first, then choosing a spel and the rekenspel, then reset and hosting.
- **Uitdagingen**:
  - Four uitdagingen live in the woordenlijst next to the levels, each after a level (3, 6, 9, 12). Each has its own woorden, every one containing at least one klank of its pairs, and a list of confusable pairs.
  - Afleiders in an uitdaging are the confusable partners of klanken in the woord that are not in the woord themselves (`bad` gets `d`'s partners `b`/`p` only where not in the woord). If that gives fewer than the uitdaging's afleider count, it tops up with other klanken from its pairs.
  - An uitdaging opens when the level before it is passed. For level 12 this needs a new "level 12 passed" fact, since there's no level 13 to unlock.
  - Rondes, herhaalstapel, fouten and oefenwoorden work as in a level, except that an uitdaging only brings back oefenwoorden with a klank from its pairs (others wait for a normal level). A ronde with at most 1 fout gives that uitdaging's gouden sticker (always the same one; earning it again adds to its count); otherwise a normal sticker.
  - `g`/`ch` and `ei`/`ij` sound the same; those woorden can only be spelled from the word picture. This is accepted.
- **Spel choice**: after choosing the speler, a screen with two big buttons that show what each spel looks like: letter tegels `a b c` for the letterspel and the som `1+2` for the rekenspel (clearer without reading than 🔤 and 🔢). 🏠 goes back to it.
- **Opslag backup**: an update first keeps the old record under its own key. If that can't be written (storage full), the game plays without saving that session, so the old record is never overwritten without a backup.
- **Opslag version 2**: each speler has progress per spel (letterspel: highest level, level 12 passed, oefenwoorden, stickers; rekenspel: opened levels per spoor, stickers). Whether an uitdaging is passed is not stored separately: it follows from having its gouden sticker. A version-1 record is migrated on load into the letterspel progress of the same speler, so nothing is lost. The old record is kept as a backup under a separate key before migrating.
- **Rekenspel module**: a separate rules module next to the spel module, with no DOM code. It takes its progress store (the chosen speler's `rekenspel` part, saved through the spel module, which owns the one record of all spelers; see `docs/adr/0002`), randomness and a clock from outside, so time-based stars can be tested. Roughly: start a ronde on a spoor and level; type a digit; remove a digit; press ✓ (returns right with stars, or wrong with the right answer); next som; stop the ronde; state to render.
- **Sporen data**: a data file (like the woordenlijst, strict JSON in a script per ADR 0001) listing sporen in order. Each spoor states how its sommen are made: its kind (which fixes the numbers, e.g. "a teen and a single digit within the same ten"), plus a number range or tables where the kind takes them, and optionally its own time limits per level. Sommen are generated from the rules with the injected randomness, never with an answer below 0, and no som twice in the 8.
- **Stars**: time runs from showing the som to pressing ✓. Default limits per level (3 stars / 2 stars): 15 s / 30 s, 10 s / 20 s, 6 s / 12 s, 4 s / 8 s. A spoor may override them. A right answer slower than the 2-star limit gets 1 star.
- **Wrong answers**: 0 stars and the right answer is shown, no second try. Sommen answered wrong are played once more after the 8 (like the herhaalstapel); those don't earn stars or affect passing. There are no oefensommen across rondes.
- **Passing**: at least 20 of 24 stars from the first attempts of the 8 sommen. Passing level 1 opens level 2 of the spoor and level 1 of the next spoor; passing level 2 or 3 opens the next level of the spoor. Every finished ronde earns one sticker from the rekenspel's own set (about 36, a different theme: space and vehicles).
- **Answers**: at most 3 digits. ← removes the last digit. ✓ only works with at least one digit.
- **Reset**: per speler per spel, behind a long press and a confirmation, like deleting a speler.
- **Hosting**: GitHub Pages at one fixed address. Progress is in that address's browser storage; the game asks the browser for persistent storage so it isn't cleared under storage pressure.

### Third version: playing on more devices

- **Why**: progress lived per device and browser; the parent wants it central, without anyone needing mail or an account (see `docs/adr/0003`).
- **Gezin and gezinscode**: all devices of a gezin share one record in a Firebase Firestore database (free plan, data in Europe). The record is one document whose id is the gezinscode: a long random code (at least 24 characters, from the browser's crypto randomness) that can't be guessed. Whoever has the code can read and change that gezin; nothing else is protected. The database rules allow reading and writing one document by its id, but never listing documents, and limit the document size.
- **Talking to Firebase**: plain `fetch` calls to the Firestore REST API, no Firebase library, so there is no build step and no download from a CDN. The project id is in a data file; no API key is needed, since the database rules decide what is allowed. The record is stored as one JSON string field.
- **Linking**: a long press on a small ☁️ on the spelers screen opens a parent screen. Without a gezin it has one button, "Op meer apparaten spelen", which makes the gezin and shows the QR code. With a gezin it shows the QR code and the link. The link is the online address with the gezinscode after `#gezin=` (after `#`, so it is never sent to GitHub's servers). Opening it stores the code on the device, removes it from the address bar, and merges. The QR code is drawn by a small MIT-licensed library kept in the repository.
- **No unlinking and no new code**: left out to keep it simple; can be added later.
- **Only online**: only the online address links. The local `index.html` keeps working on its own, without a ☁️.
- **When it syncs**: when the game opens or comes back to the front, when the spelers screen is shown, shortly after anything is saved (a finished ronde, adding or deleting a speler, starting a spel over), and when the device comes back online. A sync reads the gezin, merges it with the device's record, writes the result back (only if the document didn't change in between, otherwise it starts again), and saves it on the device. Progress from other devices shows up straight away on the screens outside a ronde; a ronde that is being played, or its end screen, is never changed.
- **Offline**: the device's own record is always used to play. A failed sync just waits for the next moment. The ☁️ shows "shared" or "not yet shared" (☁️ with a stripe); the child doesn't see anything else.
- **Opslag version 3**: speler ids become random strings instead of a counter, so two devices can't make the same id. The record keeps the ids of deleted spelers, and per speler per spel a count of how often it was started over. A version-2 record is migrated on load (backup first, as before).
- **Merging** two records:
  - spelers are matched by id; when linking a device for the first time, also by the same name and dier (the gezin's id is kept);
  - a speler deleted on either side stays deleted;
  - per spel, the side that was started over more often wins entirely; otherwise the highest level per spoor or letterspel, "level 12 passed" if either has it, per sticker the highest count, and the oefenwoorden from the side with the latest finished ronde.
  - A sticker earned at the same moment on two offline devices can be lost; that is accepted.
- **Offline opening**: a service worker keeps the game's files, so the online address also opens without internet. A new version is picked up the next time the game is opened with internet.
- **Firebase setup**: the parent creates the project once with a Google account, following a step-by-step guide made by the developer; the developer writes the database rules and the settings file.

### Fourth version: leesspel

- **Leesspel module**: a rules module next to the spel and rekenspel modules, with no DOM code. It takes its progress store from the spel module (the chosen speler's `leesspel` part, ADR 0002), the verhaaltjes data and randomness. Roughly: start a ronde on a level; tap a word (marks it, tapping another moves the mark, tapping it again removes it); tap "alles klopt"; press ✓ (returns found, try-again, or missed with the foutje and its right word); next verhaaltje; stop; state to render.
- **Spel choice**: a grid of two tiles per row that scrolls when there are more than four spellen. The leesspel tile shows a line of text with one word underlined in red.
- **Verhaaltjes data**: a data file (strict JSON in a script, ADR 0001) with per level its verhaaltjes. A verhaaltje is its sentences, plus where its foutje is and what the right word is (or no foutje). Sentences are normal Dutch with capitals and full stops; punctuation sticks to its word and is not a separate tap. The foutje is never the first word of a sentence.
- **Levels**: 6 to start with, tuned after playing. 1: 2 sentences, a clearly different word; 2: 3 sentences, clearly different; 3: 4 sentences, a lookalike word (*bal* → *bel*), sometimes b/d; 4: 5 lines, lookalike, more b/d; 5: 5 lines, mostly b/d, also p and s/z; 6: as 5, and about 1 in 5 verhaaltjes has no foutje. Short words in levels 1 and 2; otherwise ordinary words from children's books, not limited to klanken.
- **New ones first**: she must not remember where a foutje is, so each verhaaltje has an id and the leesspel remembers per speler when she last read it; a ronde takes the verhaaltjes she hasn't read first, then the ones read longest ago. About 60 verhaaltjes per level (ticket 36). Shared with the gezin (latest time per verhaaltje). A verhaaltje's id comes from its text, so a verhaaltje whose text is changed counts as new; the old id stays in her progress, unused (a few bytes).
- **Rondes**: 5 verhaaltjes. A verhaaltje is a fout when the foutje wasn't found in two tries (or "alles klopt" was wrong twice). Fouten come back once at the end. At most 1 fout opens the next level. Every finished ronde earns a sticker from the leesspel's set (about 27, zee en strand: under water first, then the beach; most sea animals were already pictures elsewhere in the game, so the parent chose this over only 12 underwater stickers). No clock, no stars.
- **Foutjes**: always a real Dutch word, one klank different from the right word, in a place where the sentence strongly predicts the right word. The swap must not also make sense (no second right answer). Pytest checks every foutje against an open Dutch word list kept for the tests (OpenTaal), that it differs from its right word in exactly one klank, and that each verhaaltje has exactly one foutje (or none in level 6).
- **Overview for the parent**: a page made from the verhaaltjes data that shows every verhaaltje with its foutje and right word, per level.
- **Opslag version 4**: each speler gets a `leesspel` part (highest level, stickers, and when each verhaaltje was last read) and an "opnieuw begonnen" count for it. A version-3 record is migrated on load; the gezin's record is migrated when read. A device still on the older version can't merge a version-4 record and stops sharing until it opens with internet and picks up the new version (no progress is lost). The leesspel gets a merge rule like the rekenspel's (highest level, highest sticker count, and per verhaaltje the latest time it was read).
- **Order of building**: the walking skeleton with a few level-1 verhaaltjes first, then levels, then "alles klopt", while the verhaaltjes data and its checks grow alongside.

### Fifth version: schrijfspel

- **Schrijfspel module**: a rules module like the rekenspel's, with no DOM code; its progress store comes from the spel module (the chosen speler's `schrijfspel` part, ADR 0002). It uses the letterspel's woordenlijst and pictures. Roughly: an overview of sporen and levels; start a ronde on a spoor and level; tap a klank or letter; remove the last one; press ✓ (right, try again with the wrong places, or missed with the right woord); next woord; stop; state to render.
- **Sporen** (4 levels each; passing level 1 opens level 2 and level 1 of the next spoor, levels 2 and 3 open the next level, as in the rekenspel):

  | Spoor | Input | Vakjes | Woorden |
  |---|---|---|---|
  | 1 | klankenkaart | yes | ordinary |
  | 2 | klankenkaart | no | ordinary |
  | 3 | ABC keyboard | no | ordinary |
  | 4 | ABC keyboard | no | tricky (lastig) |

  Levels 1-4 of sporen 1-3 take the woorden of letterspel levels 1-3, 4-6, 7-9 and 10-12. Spoor 4 has fewer: level 1 = letterspel 1-3, level 2 = 4-6, level 3 = 7-12, level 4 = all.
- **Tricky woorden**: woorden that heard can be spelled more than one way: with ei, ij, au, ou, g or ch; ending in d or b (they sound like t, p); with an open syllable, where a short vowel sounds long (ba-naan, ze-bra, ki-wi); and, with single letters, with sch (heard as s-g). They only come in spoor 4. Found from the woordenlijst's klanken, not listed by hand.
- **Klankenkaart**: a fixed grid of every klank as in class: a e i o u with aa ee ie oo uu right below them, then oe eu ui ei ij and au ou (vowels in red), then the consonants with ch, ng, nk and sch (in blue), and ←. A tapped klank fills the next vakje; with vakjes each vakje holds one klank, so maan needs the aa key.
- **ABC keyboard**: the letters a-z in alphabet order without q, x and y, 6 per row, and ←.
- **Checking**: the typed woord is right when its letters are the woord's letters (without vakjes m + a + a + n spells maan as well as m + aa + n). Wrong places are found vakje by vakje with vakjes, letter by letter without. Without vakjes she can type up to a few more than the woord has. Wrong: the places that don't match are marked, one more try; after the second miss the right woord is shown and it is a fout. Fouten come back once at the end. At most 1 fout passes. 8 woorden per ronde, no woord twice.
- **Stickers**: about 30, eten en snoep, never a picture used elsewhere in the game.
- **Opslag version 5**: each speler gets a `schrijfspel` part (highest open level per spoor, stickers) and an "opnieuw begonnen" count; a version-4 record is migrated on load and in the gezin; the merge rule is the rekenspel's.

### Sixth version: telspel

- **Telspel module**: a rules module like the schrijfspel's, with no DOM code (`js/telspel.js`); its progress store comes from the spel module (the chosen speler's `telspel` part, ADR 0002) and the sticker set is the shared one (`js/stickerset.js`). Roughly: start a ronde, tap a thing (help), pick a kaartje, go on to the next groepje, stop, a state for the screen.
- **A ronde**: 5 groepjes, each of another kind of thing (`data/teldingen.js`, pictures from the woorden). The biggest groepje of the moment comes exactly twice, the other three are smaller (varied), mixed so that the same size never comes twice in a row. No levels to unlock, no herhaalstapel.
- **Kaartjes**: four per groepje, all different, the right one among them; the others come from 1 up to a bit above the biggest groepje (at least 5, at most 10). With `kaart` = stippen (the start) a kaartje shows the stippen (rows of at most 5) with the cijfer under them; with `kaart` = cijfers only the cijfer, big.
- **Answering**: a right kaartje: the happy pause and on. A wrong one is a fout, but there is no new try and no red screen: the things count themselves one by one (a ✓ each), the wrong kaartje wiggles red, the right one lights up green, the others fade, and then she goes on. Tapping a thing is only a help (marked with a ✓, never counted twice) and changes nothing else.
- **Growing**: her biggest groepje starts at 3 (what she can count already). A ronde with at most 2 fouten makes it one bigger, up to 10; with more fouten it stays. After a good ronde at 10 (stippen) she gets `kaart` = cijfers and the biggest groepje is 3 again, growing to 10 once more. A stopped ronde changes nothing; starting the telspel over (long press) brings back stippen and 3.
- **Screen**: things in a row of up to 5 (more are split in two rows), bigger the fewer there are; until the first tap they nod a little; the four kaartjes in a 2 × 2 grid below. No text she has to read. 🏠 stops the ronde. At the end a sticker, 🏠, ↻ and 📖.
- **No sound yet**: she cannot read, so the game explains itself with pictures and movement. Spoken numbers are parked (see Out of Scope).
- **Stickers**: 20, animals, toys and things, never a picture used elsewhere in the game.
- **Opslag version 6**: each speler gets a `telspel` part (`hoogsteAantal`, `kaart` once she is on cijfers, stickers) and an "opnieuw begonnen" count; a version-5 record is migrated on load and in the gezin; the merge rule takes the one who has come further (cijfers before stippen, then the biggest groepje) and the highest sticker count.

## Testing Decisions

- **What a good test is**: tests use the spel module's public interface the way a speler would. They start a ronde, place and remove tegels, press ✓ and finish rondes. Then they assert on outcomes the speler would notice: was the woord right, which vakjes were marked wrong, what's on the herhaalstapel, which oefenwoorden open the next ronde, did a level unlock, was a sticker earned. Tests don't reach into internal data structures or private helpers, so the inside can be refactored freely.
- **One seam**: the spel module is the only automated test seam. Tests pass in an in-memory opslag and a fixed randomness source, so every ronde is reproducible and no browser is needed.
- **Key scenarios to cover**: a perfect ronde unlocks the next level; a ronde with 2 fouten doesn't unlock; second tries and the herhaalstapel don't count towards unlocking; the herhaalstapel contains exactly the fouten and is played once; oefenwoorden open the next ronde (at most 3, any level); the streak reset and removal after 2 correct first tries; interchangeable identical klanken; ✓ is rejected while vakjes are empty; an abandoned ronde gives no sticker; progress survives a reload through opslag; spelers' progress stays separate.
- **Test runner**: JavaScript tests run with Node's built-in test runner. Node.js is installed on the development laptop as a development-only tool, and the game itself needs nothing. If installing Node is not wanted, the fallback is a test page opened in the browser.
- **Woordenlijst checks**: a small Python script with pytest checks the data: every woord has a picture file, its klanken joined together spell the woord, there are no duplicates, every level has enough woorden for a ronde, and the early levels only use the klanken patterns they allow. (The mixed levels deliberately reuse woorden: level 4 from levels 1 to 3, level 9 the 4-6 klank woorden of levels 5 to 8, and level 12 the hardest woorden of levels 10 and 11. No other woord is in two levels. Uitdagingen reuse woorden from the levels before them, with the same klanken and picture.)
- **Second version seams**: the spel module (uitdagingen, migration), and the new rekenspel module with an injected fake clock. Key scenarios: twin afleiders; an uitdaging opens only after its level is passed and never blocks the ladder; gouden sticker at ≤1 fout, normal otherwise; a version-1 record migrates without losing anything; stars by time per level; wrong answers give 0 stars and return once after the 8; 20 of 24 passes; level 1 opens two levels; no answer below 0; reset clears only one spel. pytest checks the uitdagingen data (every woord has a pair klank, pictures exist) and the sporen data (well-formed, limits decreasing).
- **Third version seams**: a new gezin module with the merge rules as a pure function, and sync with an injected fake Firestore (so no network in tests). Key scenarios: merging never lowers a level; stickers take the highest count; started-over beats more progress; a deleted speler stays deleted; first link matches by name and dier; a version-2 record migrates to version 3; a write that loses the race starts again; offline sync keeps playing from the device's record.
- **Fourth version seams**: the new leesspel module, through its public interface, with fixed randomness and a small test set of verhaaltjes. Key scenarios: tapping marks one word and moves the mark; ✓ needs a mark; found, try again, missed after two tries; "alles klopt" right and wrong; fouten return once; at most 1 fout opens the next level; a sticker every ronde; version-3 records migrate to version 4; the leesspel merges like the rekenspel; unread verhaaltjes come first, then the ones read longest ago, also after reopening and after a stopped ronde; merging keeps the latest time per verhaaltje. Pytest checks the verhaaltjes data as described above, and that every verhaaltje has its own id.
- **Fifth version seams**: the schrijfspel module through its public interface with fixed randomness and a small test woordenlijst. Key scenarios: woorden per spoor and level (tricky ones only in spoor 4); klankenkaart input with vakjes stops at the vakjes; without vakjes it stops a few past the woord; ← removes the last; right by letters (aa = a + a); wrong places marked, one more try, then the woord; fouten once more; passing opens levels like the rekenspel; a sticker every ronde; version-4 records migrate; the schrijfspel merges. Pytest checks the stickers (no reused pictures).
- **Sixth version seams**: the telspel module through its public interface with fixed randomness. Key scenarios: five groepjes of different things; the biggest exactly twice and the others smaller; the same size never twice in a row; four different kaartjes with the right one once; tapping things counts in order, never twice, and answers nothing; a right kaartje; a wrong kaartje is a fout and shows the right answer, with no new try; the next groepje only after an answer; a sticker every ronde, also with all fouten; the biggest grows with at most 2 fouten and stays with more; after a good ronde at 10 the kaartjes become cijfers and it starts at 3; a stopped ronde changes nothing; progress survives a reload and is separate per speler; starting over brings back stippen and 3; version-5 records migrate; the telspel merges (cijfers are further than stippen). Pytest checks the stickers (no reused pictures) and that every thing has a picture.
- **Offline list**: pytest checks that the list of files the service worker keeps (`data/bestanden.js`) names exactly the game's files, including everything `index.html` loads.
- **Not automatically tested**: the screen code (layout, animations, tap and drag handling). It's checked by hand in a phone-sized and a laptop browser window.
- **Prior art**: none. This is a new project.

## Out of Scope

- Sound: no spoken words, no klank sounds, no sound effects (planned for later, e.g. a 🔊 button).
- Accounts, logins or mail in the game; unlinking a device; making a new gezinscode; saving progress to a file.
- Syncing the local `index.html` (only the online address links).
- Spoken numbers or a voice in the telspel (parked: it explains itself with pictures; a browser voice or a few clips recorded by the parent can be added later in one place).
- Oefensommen that return across rondes, dots or other counting aids in the rekenspel, and a visible clock.
- Single-letter tegels and spelling rules like open/closed syllables (bomen/boom) or -d/-t endings.
- AI-generated or custom pictures.
- A parent dashboard, statistics or progress reports.
- Capital letters, sentences, or handwriting input in the letterspel (the leesspel has normal sentences).
- Reading aloud with speech recognition or an AI model in the leesspel: speech models also fill in the word they expect, so they would miss exactly the words read too fast; and the child's voice would go to an outside company.
- Pictures with the verhaaltjes (they help guessing).
- An install prompt or app manifest (the online game does open offline, through a service worker).
- Languages other than Dutch.

## Further Notes

- The project folder is synced by OneDrive. It's a git repository with a public GitHub remote (`leerspel`); commits use the GitHub noreply address, and the child's real name is kept out of the repository.
- The parent (a data scientist working mainly in Python) does not intend to edit the woordenlijst by hand. It is maintained by the developer (agent), but it must stay a readable data file.
- Woorden must be unambiguous from the picture alone, since there's no sound yet (e.g. avoid a cat picture that could be *kat* or *poes*; pick one and use it consistently, preferring the word Veilig Leren Lezen uses).
- Ideas parked for later: tile sounds via recorded clips, a speaker button with Dutch speech, letter-tile levels for spelling rules, nicer or AI-generated pictures; replacing the letterspel's uitdaging after level 6 (short versus long klanken, which she finds easy) with more b/d, which she finds hard; for the telspel: matching the number to a groepje once she knows the numbers, then shapes and colours, and the first sound of a woord.
