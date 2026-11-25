"""Order of cards inside a board column (R-19)."""

MIN_GAP = 1e-6


def position_between(above: float | None, below: float | None) -> float:
    """Position for a card dropped under `above` and over `below`."""
    if above is None and below is None:
        return 1.0
    if above is None:
        return below - 1
    if below is None:
        return above + 1
    return (above + below) / 2


def needs_renumber(above: float, below: float) -> bool:
    return (below - above) < MIN_GAP


def renumber(ids_in_order: list[int]) -> dict[int, float]:
    return {item_id: float(index) for index, item_id in enumerate(ids_in_order, start=1)}
