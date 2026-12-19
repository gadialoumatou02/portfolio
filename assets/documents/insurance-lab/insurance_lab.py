"""Moteur pédagogique Insurance Lab, sans dépendance externe.

Exécution : python insurance_lab.py scenario-insurance-lab.json
Les taux des scénarios sont exprimés en pourcentage ou en points de base.
Les fonctions pures actualisent au taux décimal et travaillent en euros.
"""

import argparse
import json
import math
import random
from pathlib import Path


def present_value(flows, rate):
    """Actualiser des flux versés à terme échu."""
    return sum(value / (1 + rate) ** t for t, value in enumerate(flows, 1))


def accumulation(capital, payment, rate, years):
    """Projeter un capital avec versements en fin de période."""
    path = [capital]
    for _ in range(years):
        path.append(path[-1] * (1 + rate) + payment)
    return path


def annuity_factor(rate, mortality, years):
    return sum(((1 - mortality) / (1 + rate)) ** t for t in range(1, years + 1))


def bond(face, coupon, rate, years):
    flows = [face * coupon + (face if t == years else 0) for t in range(1, years + 1)]
    price = present_value(flows, rate)
    duration = present_value([t * c for t, c in enumerate(flows, 1)], rate) / price
    convexity = present_value([t * (t + 1) * c for t, c in enumerate(flows, 1)], rate)
    return {
        "price": price, "duration": duration,
        "modified": duration / (1 + rate),
        "convexity": convexity / price / (1 + rate) ** 2,
    }


def pure_premium(frequency, severity, deductible=0, cap=math.inf):
    """Fréquence par unité d'exposition et sinistre de sévérité unique."""
    return frequency * min(max(severity - deductible, 0), cap)


def chain_ladder(triangle):
    n = len(triangle)
    if n < 2 or any(
        len(row) != n - i or any(not math.isfinite(x) or x < 0 for x in row)
        or any(a > b for a, b in zip(row, row[1:]))
        for i, row in enumerate(triangle)
    ):
        raise ValueError("Le triangle doit contenir des paiements cumulés croissants.")
    factors = []
    for j in range(1, n):
        eligible = [row for row in triangle if len(row) > j]
        previous = sum(row[j - 1] for row in eligible)
        if previous <= 0:
            raise ValueError("Total antérieur nul dans une colonne comparable.")
        factors.append(sum(row[j] for row in eligible) / previous)
    latest = [row[-1] for row in triangle]
    ultimate = [row[-1] * math.prod(factors[len(row) - 1:]) for row in triangle]
    return {"factors": factors, "latest": latest, "ultimate": ultimate,
            "reserve": sum(ultimate) - sum(latest)}


def ceded_loss(loss, share=None, retention=0, limit=math.inf):
    if share is not None:
        return loss * share
    return min(max(loss - retention, 0), limit)


def economic_capital(market, underwriting, counterparty, operational, corr=.25):
    diversified = math.sqrt(
        market ** 2 + underwriting ** 2 + counterparty ** 2
        + 2 * corr * (market * underwriting + market * counterparty + underwriting * counterparty)
    )
    return {"diversified": diversified, "scr": diversified + operational,
            "benefit": market + underwriting + counterparty - diversified}


def initial_ifrs17(inflows, outflows, risk_adjustment):
    fcf = outflows - inflows + risk_adjustment
    csm = max(0, -fcf)
    return {"fcf": fcf, "csm": csm, "loss": max(0, fcf), "liability": fcf + csm}


def compound_poisson(frequency, severity, simulation_count=4000, seed=42):
    """Charges agrégées Poisson-exponentielles. Générateur propre à Python."""
    if not 0 < frequency <= 100 or severity <= 0 or simulation_count <= 0:
        raise ValueError("Fréquence, coût moyen et nombre de simulations hors limites.")
    rng = random.Random(seed)
    threshold = math.exp(-frequency)
    samples = []
    for _ in range(simulation_count):
        product = rng.random()
        loss = 0
        while product > threshold:
            loss += rng.expovariate(1 / severity)
            product *= rng.random()
        samples.append(loss)
    return sorted(samples)


def scenario(p):
    """Rejouer les hypothèses du cas fil rouge exporté depuis le site."""
    division = lambda x, y: x / y if y else None
    rate = p["rate"] / 100
    stressed_rate = rate + p["bp"] / 10000
    equity, cash = p["equity"] / 100, p["cash"] / 100
    bond_share = 1 - (p["equity"] + p["cash"]) / 100
    if bond_share < 0 or not 1 <= p["years"] <= 30 or stressed_rate <= -1:
        raise ValueError("Vérifiez l'allocation, l'horizon et le taux sous stress.")
    premium = p["contracts"] * p["premium"]
    cost = p["contracts"] * p["cost"]
    expected = p["contracts"] * p["frequency"] / 100 * p["severity"] * p["cover"] / 100
    ceded = ceded_loss(expected, p["reinsurance"] / 100)
    ceded_premium = premium * p["reinsurance"] / 100
    lapse, q = p["lapse"] / 100, p["mortality"] / 100
    long_term = p["branch"] in ("savings", "retirement")
    biometric = p["branch"] in ("protection", "retirement")

    def build_flows(exit_rate, death, claim_factor):
        scale = death / q if p["branch"] == "protection" and q else 1
        flows = []
        for t in range(1, p["years"] + 1):
            in_force = ((1 - exit_rate) * (1 - death if biometric else 1)) ** (t - 1)
            inflation = 1 if long_term else (1 + p["inflation"] / 100) ** (t - 1)
            benefits = expected * in_force * claim_factor * scale * inflation
            surrenders = p["surrenderBase"] * exit_rate * p["contracts"] * in_force if long_term else 0
            flows.append({"t": t, "inForce": in_force, "outgo": benefits + surrenders,
                          "expenses": cost * in_force, "income": 0 if long_term else premium * in_force})
        return flows

    def net(flows):
        return [f["outgo"] + f["expenses"] - f["income"] for f in flows]

    flows = build_flows(lapse, q, 1)
    net_flows = net(flows)
    stressed_flows = net(build_flows(
        min(.99, lapse * (1 + p["lapseShock"] / 100)),
        min(.99, q * (1 + p["mortalityShock"] / 100)),
        1 + p["claimShock"] / 100,
    ))
    be = present_value(net_flows, rate)
    be_stress = present_value(stressed_flows, stressed_rate)
    allocation = [p["assets"] * weight for weight in (bond_share, equity, cash)]
    yields = [rate, p["equityReturn"] / 100, p["cashRate"] / 100]
    finance = sum(balance * y for balance, y in zip(allocation, yields))
    technical = premium - ceded_premium - (expected - ceded) - cost - p["reserveChange"]
    own = p["assets"] - be - p["riskMargin"] - p["otherLiabilities"]
    reprice = bond(100, rate, stressed_rate + p["spread"] / 10000, p["duration"])["price"] / 100
    assets_stress = allocation[0] * reprice + allocation[1] * (1 + p["equityShock"] / 100) + allocation[2]
    own_stress = assets_stress - be_stress - p["riskMargin"] - p["otherLiabilities"]
    capital = economic_capital(p["market"], p["underwriting"], p["counterparty"], p["operational"])
    stressed_capital = economic_capital(
        p["market"] * (1 + p["capitalShock"] / 100),
        p["underwriting"] * (1 + p["claimShock"] / 100),
        p["counterparty"], p["operational"],
    )
    asset_path, stress_path = [p["assets"]], [assets_stress]
    liability_path, stressed_liability_path = [be], [be_stress]
    portfolio_return = division(finance, p["assets"]) or 0
    for i, outflow in enumerate(net_flows):
        asset_path.append(asset_path[-1] * (1 + portfolio_return) - outflow)
        stress_path.append(stress_path[-1] * (1 + portfolio_return + p["bp"] / 10000 * bond_share) - stressed_flows[i])
        liability_path.append(present_value(net_flows[i + 1:], rate))
        stressed_liability_path.append(present_value(stressed_flows[i + 1:], stressed_rate))
    return {
        "premium": premium, "expected": expected, "ceded": ceded, "costs": cost,
        "technical": technical, "financeResult": finance, "be": be, "beStress": be_stress,
        "own": own, "ownStress": own_stress, "capital": capital, "capitalStress": stressed_capital,
        "ratio": division(own, capital["scr"]), "stressRatio": division(own_stress, stressed_capital["scr"]),
        "mcrRatio": division(own, p["mcr"]), "assetsStress": assets_stress, "allocation": allocation,
        "liquidityGap": max(0, stressed_flows[0] - allocation[2]),
        "assetPath": asset_path, "stressPath": stress_path, "liabilityPath": liability_path,
        "stressedLiabilityPath": stressed_liability_path, "flows": flows,
    }


def main():
    parser = argparse.ArgumentParser(description="Rejouer un scénario fictif d'Insurance Lab.")
    parser.add_argument("input", type=Path, help="Fichier JSON exporté depuis le site")
    args = parser.parse_args()
    try:
        p = json.loads(args.input.read_text(encoding="utf-8-sig"))
        if not isinstance(p, dict) or p.get("branch") not in {"iard", "health", "protection", "savings", "retirement"}:
            raise ValueError("Branche d'assurance inconnue.")
        print(json.dumps(scenario(p), indent=2, ensure_ascii=False, allow_nan=False))
    except (OSError, ValueError, TypeError, KeyError, ArithmeticError) as error:
        parser.exit(2, f"Scénario invalide : {error}\n")


if __name__ == "__main__":
    main()
