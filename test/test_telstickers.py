"""Checks on the telspel's own data: the things she counts and its sticker set.

Run from the project folder:  python -m pytest test
"""

from test_woordenlijst import ROOT, lees_data
from test_rekenstickers import inhoud

STICKERS = lees_data(ROOT / "data" / "telstickers.js", "[", "]")
DINGEN = lees_data(ROOT / "data" / "teldingen.js", "[", "]")
MAP = ROOT / "img" / "telstickers"


def test_enough_telstickers_each_once_with_a_picture():
    assert 16 <= len(STICKERS) <= 36
    assert len(set(STICKERS)) == len(STICKERS), "a sticker twice"
    ontbreekt = [s for s in STICKERS if not (MAP / f"{s}.png").is_file()]
    assert not ontbreekt, f"missing pictures: {ontbreekt}"


def test_no_telsticker_reuses_a_picture_from_elsewhere_in_the_game():
    elders = {inhoud(p) for p in (ROOT / "img").rglob("*.png") if p.parent != MAP}
    dubbel = [s for s in STICKERS if inhoud(MAP / f"{s}.png") in elders]
    assert not dubbel, f"same picture as elsewhere: {dubbel}"


def test_every_thing_to_count_has_a_picture_and_there_are_enough_for_a_ronde():
    assert len(DINGEN) >= 5, "a ronde has 5 groepjes, each of another thing"
    assert len(set(DINGEN)) == len(DINGEN), "a thing twice"
    ontbreekt = [d for d in DINGEN if not (ROOT / "img" / "woorden" / f"{d}.png").is_file()]
    assert not ontbreekt, f"missing pictures: {ontbreekt}"
