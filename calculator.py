"""
Calculation logic for the Carbon Footprint Calculator.

This file has no user interface. It only reads the data files and does the
maths, so it can be tested on its own (see tests/test_calculator.py).

Main formula (IPCC Guidelines):
    Emission of one gas (kg) = Activity data x Emission factor
    CO2e of that gas (kg)    = Emission of the gas (kg) x GWP of the gas
    Total CO2e (kg)          = sum of CO2e of all gases
"""
import math
import os

import pandas as pd

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")

TIERS = ["Tier 1", "Tier 2", "Tier 3"]

TIER_INFO = {
    "Tier 1": "Uses IPCC default emission factors. Simplest method, but the "
              "HIGHEST uncertainty.",
    "Tier 2": "Uses country-specific emission factors. Lower uncertainty "
              "than Tier 1.",
    "Tier 3": "Uses measured or facility-level data that you enter yourself. "
              "Lowest uncertainty.",
}

MAIN_GASES = ["CO2", "CH4", "N2O"]
SCOPES = ["Scope 1", "Scope 2", "Scope 3"]


# ---------------------------------------------------------------------------
# 1. Reading the data files
# ---------------------------------------------------------------------------
def load_data(data_dir=DATA_DIR):
    """Read all CSV files from the data folder into a dictionary of tables."""
    return {
        "activities": pd.read_csv(os.path.join(data_dir, "activities.csv")),
        "factors": pd.read_csv(os.path.join(data_dir, "emission_factors.csv"),
                               dtype={"year": str}),
        "gwp": pd.read_csv(os.path.join(data_dir, "gwp.csv")),
        "solutions": pd.read_csv(os.path.join(data_dir, "solutions.csv")),
    }


def load_sample_case_study(data_dir=DATA_DIR):
    """Return the sample case study as a list of entries."""
    table = pd.read_csv(os.path.join(data_dir, "sample_case_study.csv"))
    entries = []
    for _, row in table.iterrows():
        entries.append({
            "activity": row["activity"],
            "tier": row["tier"],
            "amount": float(row["amount"]),
        })
    return entries


# ---------------------------------------------------------------------------
# 2. Checking user input
# ---------------------------------------------------------------------------
def check_number(text, field_name, allow_zero=False):
    """
    Turn text typed by the user into a number.
    Returns (number, None) if it is fine, or (None, error message) if not.
    """
    if text is None or str(text).strip() == "":
        return None, f"{field_name} is missing. Please enter a number."

    try:
        value = float(str(text).strip().replace(",", ""))
    except ValueError:
        return None, f"{field_name} must be a number (you typed '{text}')."

    if not math.isfinite(value):
        return None, f"{field_name} must be a normal number."
    if value < 0:
        return None, f"{field_name} cannot be negative."
    if value == 0 and not allow_zero:
        return None, f"{field_name} must be greater than zero."

    return value, None


# ---------------------------------------------------------------------------
# 3. Looking things up
# ---------------------------------------------------------------------------
def get_activity(data, activity):
    """Return the row of activities.csv for one activity (as a dictionary)."""
    rows = data["activities"][data["activities"]["activity"] == activity]
    if rows.empty:
        raise ValueError(f"Unknown activity: {activity}")
    return rows.iloc[0].to_dict()


def gases_for_activity(data, activity):
    """List of gases that an activity produces (taken from its Tier 1 rows)."""
    f = data["factors"]
    rows = f[(f["activity"] == activity) & (f["tier"] == "Tier 1")]
    return list(rows["gas"])


def get_gwp(data):
    """Dictionary like {'CO2': 1, 'CH4': 28, ...}."""
    return dict(zip(data["gwp"]["gas"], data["gwp"]["gwp_100"]))


def get_factors(data, activity, tier, custom_factors=None, custom_source=""):
    """
    Return the emission factors for one activity and tier as a list of
    dictionaries: gas, factor, factor_unit, source, year.

    Tier 1 and Tier 2 come from emission_factors.csv.
    Tier 3 uses the factors typed in by the user (custom_factors).
    """
    if tier not in TIERS:
        raise ValueError(f"Unknown tier: {tier}")

    if tier == "Tier 3":
        if not custom_factors:
            raise ValueError("Tier 3 needs your own measured emission factors.")
        unit = get_activity(data, activity)["unit"]
        return [{
            "gas": gas,
            "factor": float(value),
            "factor_unit": f"kg {gas}/{unit}",
            "source": custom_source or "Measured / facility data (entered by user)",
            "year": "user data",
        } for gas, value in custom_factors.items()]

    f = data["factors"]
    rows = f[(f["activity"] == activity) & (f["tier"] == tier)]
    if rows.empty:
        raise ValueError(f"No {tier} emission factor found for {activity}.")
    return rows[["gas", "factor", "factor_unit", "source", "year"]].to_dict("records")


# ---------------------------------------------------------------------------
# 4. Calculations
# ---------------------------------------------------------------------------
def calculate_entry(data, entry):
    """
    Calculate the emissions of ONE activity entry.

    entry is a dictionary with: activity, tier, amount
    and for Tier 3 also: custom_factors, custom_source.

    Returns (result row, list of factors used).
    """
    activity = entry["activity"]
    tier = entry["tier"]
    amount = float(entry["amount"])

    info = get_activity(data, activity)
    gwp = get_gwp(data)
    factors = get_factors(data, activity, tier,
                          entry.get("custom_factors"),
                          entry.get("custom_source", ""))

    result = {
        "Activity": activity,
        "Tier": tier,
        "Amount": amount,
        "Unit": info["unit"],
        "Scope": f"Scope {int(info['scope'])}",
        "IPCC sector": info["ipcc_sector"],
        "CO2 (kg)": 0.0,
        "CH4 (kg)": 0.0,
        "N2O (kg)": 0.0,
        "Other gases (kg)": 0.0,
        "Total (kg CO2e)": 0.0,
    }

    for f in factors:
        gas = f["gas"]
        if gas not in gwp:
            raise ValueError(f"No GWP value for gas {gas}. Add it to gwp.csv.")

        gas_kg = amount * f["factor"]          # Emission = Activity data x EF
        co2e_kg = gas_kg * gwp[gas]            # convert to CO2e with GWP

        column = f"{gas} (kg)" if gas in MAIN_GASES else "Other gases (kg)"
        result[column] += gas_kg
        result["Total (kg CO2e)"] += co2e_kg

        f["activity"] = activity
        f["tier"] = tier
        f["gwp"] = gwp[gas]

    result["Total (t CO2e)"] = result["Total (kg CO2e)"] / 1000
    return result, factors


def calculate_all(data, entries):
    """
    Calculate every entry.
    Returns (results table, table of all emission factors used).
    """
    rows = []
    used = []
    for entry in entries:
        row, factors = calculate_entry(data, entry)
        rows.append(row)
        used.extend(factors)

    results = pd.DataFrame(rows)
    factors_used = pd.DataFrame(used)
    if not factors_used.empty:
        factors_used = factors_used[["activity", "tier", "gas", "factor",
                                     "factor_unit", "gwp", "source", "year"]]
        factors_used = factors_used.drop_duplicates()
    return results, factors_used


def scope_totals(results):
    """Total t CO2e for Scope 1, 2 and 3 (a scope with nothing shows 0)."""
    totals = {scope: 0.0 for scope in SCOPES}
    for _, row in results.iterrows():
        totals[row["Scope"]] += row["Total (t CO2e)"]
    return totals


def emissions_by_activity(results):
    """t CO2e per activity, biggest first."""
    return (results.groupby("Activity")["Total (t CO2e)"].sum()
            .sort_values(ascending=False))


def find_hotspot(results):
    """
    The hotspot is the activity with the biggest share of total emissions.
    Returns a dictionary: activity, tonnes, share (in %).
    """
    by_activity = emissions_by_activity(results)
    total = by_activity.sum()
    if total <= 0:
        return None
    return {
        "activity": by_activity.index[0],
        "tonnes": by_activity.iloc[0],
        "share": by_activity.iloc[0] / total * 100,
    }


def get_solutions(data, activity):
    """List of reduction ideas for one activity."""
    s = data["solutions"]
    return list(s[s["activity"] == activity]["solution"])
