"""Expected revenue (R-06): value x probability / 100, halves rounded up."""


def expected_revenue(value: int, probability: int) -> int:
    return (value * probability + 50) // 100


def group_expected_revenue(deals: list[tuple[int, int]]) -> int:
    return sum(expected_revenue(value, probability) for value, probability in deals)
