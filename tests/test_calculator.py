"""
Automatic tests for calculator.py.  Run with:   pytest
"""
import pytest

import calculator as calc

DATA = calc.load_data()


def entry(activity, tier, amount, **extra):
    e = {"activity": activity, "tier": tier, "amount": amount}
    e.update(extra)
    return e


# ---------------------------------------------------------------------------
# Formula: Emission = Activity data x Emission factor, then x GWP
# ---------------------------------------------------------------------------
def test_diesel_tier1_each_gas_and_co2e():
    row, _ = calc.calculate_entry(DATA, entry("Diesel (generator/boiler)", "Tier 1", 1000))
    assert row["CO2 (kg)"] == pytest.approx(1000 * 2.677)
    assert row["CH4 (kg)"] == pytest.approx(1000 * 0.0001084)
    assert row["N2O (kg)"] == pytest.approx(1000 * 0.00002167)
    expected = 2677 + 0.1084 * 28 + 0.02167 * 265   # AR5 GWP: CH4 28, N2O 265
    assert row["Total (kg CO2e)"] == pytest.approx(expected)
    assert row["Total (t CO2e)"] == pytest.approx(expected / 1000)
    assert row["Scope"] == "Scope 1"


def test_refrigerant_uses_hfc_gwp():
    row, _ = calc.calculate_entry(DATA, entry("Refrigerant leakage (R-134a)", "Tier 1", 10))
    assert row["Other gases (kg)"] == pytest.approx(10)
    assert row["Total (kg CO2e)"] == pytest.approx(10 * 1300)


def test_electricity_is_scope_2():
    row, _ = calc.calculate_entry(DATA, entry("Grid electricity", "Tier 2", 1000))
    assert row["Scope"] == "Scope 2"
    assert row["Total (kg CO2e)"] == pytest.approx(1000 * 0.42)


def test_waste_is_scope_3_and_methane():
    row, _ = calc.calculate_entry(DATA, entry("Waste sent to landfill", "Tier 1", 1000))
    assert row["Scope"] == "Scope 3"
    assert row["CH4 (kg)"] == pytest.approx(30)
    assert row["Total (kg CO2e)"] == pytest.approx(30 * 28)


def test_tier3_uses_user_factors():
    e = entry("Diesel (generator/boiler)", "Tier 3", 100,
              custom_factors={"CO2": 2.5, "CH4": 0.001, "N2O": 0.0},
              custom_source="Lab report")
    row, factors = calc.calculate_entry(DATA, e)
    assert row["Total (kg CO2e)"] == pytest.approx(100 * 2.5 + 100 * 0.001 * 28)
    assert factors[0]["source"] == "Lab report"


def test_tier3_without_factors_fails():
    with pytest.raises(ValueError):
        calc.calculate_entry(DATA, entry("Diesel (generator/boiler)", "Tier 3", 100))


# ---------------------------------------------------------------------------
# Input checks (wrong or missing input must give an error)
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("text", ["", "   ", None, "abc", "-5", "0", "nan", "inf"])
def test_bad_input_gives_error(text):
    value, error = calc.check_number(text, "Amount")
    assert value is None
    assert error


def test_good_input_is_accepted():
    assert calc.check_number("1,200.5", "Amount") == (1200.5, None)
    assert calc.check_number("0", "Factor", allow_zero=True) == (0.0, None)


# ---------------------------------------------------------------------------
# Scopes, hotspot and solutions
# ---------------------------------------------------------------------------
def test_scope_totals_always_has_three_scopes():
    results, _ = calc.calculate_all(DATA, [entry("Grid electricity", "Tier 1", 100)])
    totals = calc.scope_totals(results)
    assert list(totals) == ["Scope 1", "Scope 2", "Scope 3"]
    assert totals["Scope 1"] == 0
    assert totals["Scope 2"] == pytest.approx(48 / 1000)


def test_hotspot_is_biggest_activity():
    results, _ = calc.calculate_all(DATA, [
        entry("Grid electricity", "Tier 1", 100),          # 48 kg
        entry("Refrigerant leakage (R-134a)", "Tier 1", 1),  # 1300 kg
    ])
    hotspot = calc.find_hotspot(results)
    assert hotspot["activity"] == "Refrigerant leakage (R-134a)"
    assert hotspot["share"] == pytest.approx(1300 / 1348 * 100)


def test_same_activity_twice_is_added_together_for_hotspot():
    results, _ = calc.calculate_all(DATA, [
        entry("Grid electricity", "Tier 1", 1000),   # 480 kg
        entry("Grid electricity", "Tier 1", 1000),   # 480 kg  -> 960 kg together
        entry("Refrigerant leakage (R-134a)", "Tier 1", 0.5),  # 650 kg
    ])
    assert calc.find_hotspot(results)["activity"] == "Grid electricity"


# ---------------------------------------------------------------------------
# Data files are complete
# ---------------------------------------------------------------------------
def test_every_activity_has_factors_gwp_and_solutions():
    gwp = calc.get_gwp(DATA)
    for activity in DATA["activities"]["activity"]:
        for tier in ["Tier 1", "Tier 2"]:
            for f in calc.get_factors(DATA, activity, tier):
                assert f["gas"] in gwp
                assert str(f["source"]).strip()
                assert str(f["year"]).strip()
                assert str(f["factor_unit"]).strip()
        assert calc.get_solutions(DATA, activity), f"No solutions for {activity}"


# ---------------------------------------------------------------------------
# Sample case study: textile mill (hand calculation in docs/case_study.md)
# ---------------------------------------------------------------------------
def test_sample_case_study_matches_hand_calculation():
    results, _ = calc.calculate_all(DATA, calc.load_sample_case_study())
    totals = calc.scope_totals(results)

    diesel = 20000 * 2.677 + 20000 * 0.0001084 * 28 + 20000 * 0.00002167 * 265
    gas = 150000 * 1.931 + 150000 * 0.00003442 * 28 + 150000 * 0.000003442 * 265
    petrol = 8000 * 2.272 + 8000 * 0.001082 * 28 + 8000 * 0.0001049 * 265
    refrigerant = 25 * 1300
    electricity = 1200000 * 0.42
    waste = 30000 * 0.03 * 28

    assert totals["Scope 1"] == pytest.approx((diesel + gas + petrol + refrigerant) / 1000)
    assert totals["Scope 2"] == pytest.approx(electricity / 1000)
    assert totals["Scope 3"] == pytest.approx(waste / 1000)
    assert calc.find_hotspot(results)["activity"] == "Grid electricity"
