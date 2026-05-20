"""Gedeelde Lease-formule voor alle flows.

Deterministisch — frontend toont alleen 'Vanaf €XXX per maand'.
Formule: monthly = (investment + max(investment * 0.10, 500)) * 0.0219
"""


def calc_lease_monthly(investment: float) -> float:
    """Bereken indicatieve lease-prijs per maand.

    Args:
        investment: totale investering in EUR (aanschaf + installatie).

    Returns:
        Lease per maand, afgerond op 2 decimalen. 0 bij negatieve/0 input.
    """
    if investment <= 0:
        return 0.0
    base = investment + max(investment * 0.10, 500)
    return round(base * 0.0219, 2)
