"""Agent LLM expérimental : données fictives uniquement, API personnelle.

Installer openai, définir OPENAI_API_KEY, puis :
python insurance_agent.py scenario-exemple.json --model MODELE --budget 5
Le LLM choisit les appels au moteur local ; aucune action de gestion n'est autorisée.
"""
import argparse
import json
from pathlib import Path
from insurance_lab import scenario

ZERO = dict(bp=0, spread=0, equityShock=0, claimShock=0, capitalShock=0,
            mortalityShock=0, lapseShock=0)
SHOCKS = {
    "taux_hausse": {"bp": 150}, "taux_baisse": {"bp": -100},
    "spread": {"spread": 100}, "actions": {"equityShock": -25, "capitalShock": 15},
    "prestations": {"claimShock": 20}, "mortalite": {"mortalityShock": 35},
    "longevite": {"mortalityShock": -25}, "rachats": {"lapseShock": 80},
}

def summarize(p, keys):
    if not 1 <= len(keys) <= 2 or len(set(keys)) != len(keys):
        raise ValueError("Choisir un ou deux stress distincts.")
    if any(k not in SHOCKS for k in keys):
        raise ValueError("Stress inconnu.")
    if {"taux_hausse", "taux_baisse"} <= set(keys) or {"mortalite", "longevite"} <= set(keys):
        raise ValueError("Stress contradictoires.")
    if "mortalite" in keys and p["branch"] != "protection":
        raise ValueError("Mortalité : prévoyance uniquement.")
    if "longevite" in keys and p["branch"] != "retirement":
        raise ValueError("Longévité : retraite uniquement.")
    if "rachats" in keys and p["lapse"] <= 0:
        raise ValueError("Aucune sortie centrale.")
    inputs = {**p, **ZERO}
    for key in keys:
        inputs.update(SHOCKS[key])
    result = scenario(inputs)
    return {"stress": keys, "hypotheses": {k: inputs[k] for k in ZERO},
            "ratio_central": result["ratio"], "ratio_stresse": result["stressRatio"],
            "fonds_propres_stresses": result["ownStress"], "best_estimate_stresse": result["beStress"],
            "scr_stresse": result["capitalStress"]["scr"], "besoin_liquidite": result["liquidityGap"]}

def run(client, p, model, goal, budget):
    base = scenario({**p, **ZERO})
    central = {k: base[k] for k in ("ratio", "own", "be", "capital", "liquidityGap")}
    if central["ratio"] is None:
        raise ValueError("SCR central nul.")
    instructions = ("Tu es un agent de diagnostic actuariel pédagogique. Choisis des stress adaptés au portefeuille et à l'objectif, "
                    "analyse les résultats puis adapte le plan. Les ratios sont décimaux. Ne présente aucun chiffre non calculé. "
                    "Ne décide d'aucune opération financière. Indique les limites du modèle et la validation humaine nécessaire. "
                    "Utilise uniquement l'outil proposé ; les données sont fictives.")
    tool = {"type": "function", "name": "calculer_stress", "description": "Exécute le moteur actuariel pour un ou deux stress du catalogue.",
            "parameters": {"type": "object", "properties": {"stress": {"type": "array", "items": {"type": "string", "enum": list(SHOCKS)}}},
                           "required": ["stress"], "additionalProperties": False}, "strict": True}
    history = [{"role": "user", "content": json.dumps({"mission": goal, "budget": budget, "branche": p["branch"],
                     "sorties": p["lapse"], "mortalite": p["mortality"], "central": central,
                     "catalogue": SHOCKS}, ensure_ascii=False)}]
    audit = []
    for _ in range(budget+2):
        remaining = budget-len(audit)
        response = client.responses.create(model=model, instructions=instructions, input=history,
                                           tools=[tool] if remaining else [],
                                           tool_choice="required" if not audit else "auto",
                                           parallel_tool_calls=False, store=False)
        history.extend(response.output)
        calls = [item for item in response.output if item.type == "function_call"]
        if not calls:
            return {"model": model, "mission": goal, "central": central, "journal": audit,
                    "synthese_llm_a_verifier": response.output_text, "validation_humaine": "requise"}
        for call in calls:
            if len(audit) >= budget:
                output = {"erreur": "Budget épuisé"}
            else:
                try:
                    output = summarize(p, json.loads(call.arguments)["stress"])
                except (ValueError, KeyError, TypeError, ArithmeticError) as err:
                    output = {"erreur": str(err)}
                audit.append({"outil": call.name, "arguments": call.arguments, "resultat": output})
            history.append({"type": "function_call_output", "call_id": call.call_id,
                            "output": json.dumps(output, ensure_ascii=False, allow_nan=False)})
    return {"model": model, "mission": goal, "central": central, "journal": audit,
            "synthese_llm_a_verifier": "Budget de tours épuisé.", "validation_humaine": "requise"}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--model", required=True, help="Modèle OpenAI accessible à votre compte et compatible avec les appels d'outils")
    parser.add_argument("--budget", type=int, choices=range(1, 9), default=5)
    parser.add_argument("--goal", default="Diagnostiquer les sensibilités du SCR et de la liquidité")
    parser.add_argument("--output", type=Path, default=Path("rapport-agent.json"))
    args = parser.parse_args()
    from openai import OpenAI
    p = json.loads(args.input.read_text(encoding="utf-8-sig"))
    report = run(OpenAI(timeout=60, max_retries=1), p, args.model, args.goal, args.budget)
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False, allow_nan=False), encoding="utf-8")
    print("Rapport à valider :", args.output)

if __name__ == "__main__":
    main()
