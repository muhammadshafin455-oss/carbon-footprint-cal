"""
Carbon Footprint Calculator - web app made with Streamlit.

Start it with:   streamlit run app.py

The maths is in calculator.py. This file only builds the screen.
"""
import pandas as pd
import streamlit as st

import calculator as calc

st.set_page_config(page_title="Carbon Footprint Calculator", layout="wide")


@st.cache_data
def get_data():
    return calc.load_data()


data = get_data()

# The list of activities the user has added is kept between button clicks.
if "entries" not in st.session_state:
    st.session_state.entries = []
entries = st.session_state.entries

# ---------------------------------------------------------------------------
# Header and sidebar
# ---------------------------------------------------------------------------
st.title("Carbon Footprint Calculator")
st.caption(
    "Method: IPCC 2006 Guidelines for National Greenhouse Gas Inventories. "
    "GWP values: IPCC Fifth Assessment Report (AR5), 100-year. "
    "Scopes 1, 2 and 3: GHG Protocol. "
    "For education only. It gives estimates and is not an official emission inventory."
)

with st.sidebar:
    st.header("How it works")
    st.markdown(
        "**Emission = Activity data x Emission factor**\n\n"
        "Each gas (CO2, CH4, N2O) is calculated separately and then converted "
        "to CO2-equivalent:\n\n"
        "**CO2e = Gas emission x GWP**"
    )
    st.subheader("Tiers")
    for tier_name, info in calc.TIER_INFO.items():
        st.markdown(f"**{tier_name}:** {info}")
    st.subheader("GWP (IPCC AR5, 100-year)")
    st.dataframe(data["gwp"][["gas", "gwp_100"]], hide_index=True)

tab_input, tab_results, tab_data = st.tabs(
    ["1. Enter data", "2. Results and report", "3. Emission factors and sectors"]
)

# ---------------------------------------------------------------------------
# Tab 1: entering data
# ---------------------------------------------------------------------------
with tab_input:
    st.subheader("Add an activity")

    col1, col2, col3 = st.columns(3)
    activity = col1.selectbox("Activity", list(data["activities"]["activity"]))
    tier = col2.selectbox("Tier", calc.TIERS)
    unit = calc.get_activity(data, activity)["unit"]
    amount_text = col3.text_input(f"Activity data (in {unit})",
                                  placeholder="for example 1000")
    st.caption(f"{tier}: {calc.TIER_INFO[tier]}")

    # Tier 3: the user types their own measured emission factors.
    tier3_texts = {}
    tier3_source = ""
    if tier == "Tier 3":
        st.markdown("**Enter your measured emission factors (Tier 3):**")
        gases = calc.gases_for_activity(data, activity)
        gas_columns = st.columns(len(gases))
        for column, gas in zip(gas_columns, gases):
            tier3_texts[gas] = column.text_input(
                f"{gas} factor (kg {gas} per {unit})", key=f"t3_{activity}_{gas}")
        tier3_source = st.text_input(
            "Source of your measured data (for example: lab test report 2025)",
            key=f"t3_source_{activity}")

    if st.button("Add activity", type="primary"):
        errors = []

        amount, error = calc.check_number(amount_text, "Activity data")
        if error:
            errors.append(error)

        custom_factors = None
        if tier == "Tier 3":
            custom_factors = {}
            for gas, text in tier3_texts.items():
                value, error = calc.check_number(text, f"{gas} factor", allow_zero=True)
                if error:
                    errors.append(error)
                else:
                    custom_factors[gas] = value
            if not errors and sum(custom_factors.values()) == 0:
                errors.append("At least one Tier 3 emission factor must be greater than zero.")
            if tier3_source.strip() == "":
                errors.append("Please write the source of your Tier 3 data.")

        if errors:
            for error in errors:
                st.error(error)
        else:
            entries.append({
                "activity": activity,
                "tier": tier,
                "amount": amount,
                "custom_factors": custom_factors,
                "custom_source": tier3_source.strip(),
            })
            st.success(f"Added {amount:,.2f} {unit} of {activity} ({tier}).")

    st.divider()
    st.subheader("Your activities")

    button_col1, button_col2, _ = st.columns([2, 1, 3])
    if button_col1.button("Load sample case study (textile mill)"):
        st.session_state.entries = calc.load_sample_case_study()
        st.rerun()
    if button_col2.button("Clear all"):
        st.session_state.entries = []
        st.rerun()

    if not entries:
        st.info("No activities yet. Add one above, or load the sample case study.")
    for i, entry in enumerate(entries):
        entry_unit = calc.get_activity(data, entry["activity"])["unit"]
        text_col, remove_col = st.columns([5, 1])
        text_col.write(f"**{i + 1}. {entry['activity']}**: "
                       f"{entry['amount']:,.2f} {entry_unit} ({entry['tier']})")
        if remove_col.button("Remove", key=f"remove_{i}"):
            entries.pop(i)
            st.rerun()

# ---------------------------------------------------------------------------
# Tab 2: results
# ---------------------------------------------------------------------------
with tab_results:
    if not entries:
        st.info("Add at least one activity in tab 1 to see results.")
    else:
        results, factors_used = calc.calculate_all(data, entries)
        totals = calc.scope_totals(results)
        grand_total = sum(totals.values())

        st.subheader("Summary (t CO2e)")
        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Scope 1 (direct)", f"{totals['Scope 1']:,.2f} t CO2e")
        m2.metric("Scope 2 (electricity)", f"{totals['Scope 2']:,.2f} t CO2e")
        m3.metric("Scope 3 (other indirect)", f"{totals['Scope 3']:,.2f} t CO2e")
        m4.metric("Total", f"{grand_total:,.2f} t CO2e")

        # Notes about uncertainty and example factors
        if "Tier 1" in list(results["Tier"]):
            st.info("Note: Tier 1 uses IPCC default factors, so it has HIGHER "
                    "uncertainty than Tier 2 and Tier 3.")
        if factors_used["source"].astype(str).str.startswith("EXAMPLE").any():
            st.warning("Some factors used are EXAMPLE values. Replace them with "
                       "official values in data/emission_factors.csv before "
                       "using the results.")

        chart_col1, chart_col2 = st.columns(2)
        with chart_col1:
            st.subheader("Emissions by scope (t CO2e)")
            scope_table = pd.DataFrame({"t CO2e": totals})
            st.bar_chart(scope_table)
        with chart_col2:
            st.subheader("Emissions by activity (t CO2e)")
            st.bar_chart(calc.emissions_by_activity(results))

        # Hotspot
        st.subheader("Hotspot")
        hotspot = calc.find_hotspot(results)
        if hotspot:
            st.error(f"**{hotspot['activity']}** is the biggest source: "
                     f"{hotspot['tonnes']:,.2f} t CO2e "
                     f"({hotspot['share']:.1f}% of total emissions).")

        # Reduction solutions for each selected activity (hotspot first)
        st.subheader("Reduction solutions")
        for activity_name in calc.emissions_by_activity(results).index:
            is_hotspot = hotspot is not None and activity_name == hotspot["activity"]
            title = activity_name + ("  (HOTSPOT)" if is_hotspot else "")
            with st.expander(title, expanded=is_hotspot):
                for idea in calc.get_solutions(data, activity_name):
                    st.markdown(f"- {idea}")

        # Detailed table
        st.subheader("Detailed results")
        st.dataframe(
            results.style.format({
                "Amount": "{:,.2f}",
                "CO2 (kg)": "{:,.2f}",
                "CH4 (kg)": "{:,.4f}",
                "N2O (kg)": "{:,.4f}",
                "Other gases (kg)": "{:,.2f}",
                "Total (kg CO2e)": "{:,.2f}",
                "Total (t CO2e)": "{:,.3f}",
            }),
            hide_index=True,
        )

        st.subheader("Emission factors used")
        st.dataframe(factors_used, hide_index=True)

        st.download_button(
            "Download results (CSV)",
            results.to_csv(index=False).encode("utf-8"),
            file_name="carbon_footprint_results.csv",
            mime="text/csv",
        )

# ---------------------------------------------------------------------------
# Tab 3: reference tables
# ---------------------------------------------------------------------------
with tab_data:
    st.subheader("Activity, IPCC sector and scope")
    st.caption("IPCC Guidelines are organised by sector. Scope 1, 2 and 3 "
               "come from the GHG Protocol. This table links the two.")
    st.dataframe(
        data["activities"].rename(columns={
            "activity": "Activity", "unit": "Unit", "scope": "Scope",
            "ipcc_sector": "IPCC sector", "ipcc_code": "IPCC code",
            "ghg_protocol_category": "GHG Protocol category",
        }),
        hide_index=True,
    )

    st.subheader("All emission factors (from data/emission_factors.csv)")
    st.caption("To update a factor, edit data/emission_factors.csv in Excel "
               "and restart the app.")
    st.dataframe(data["factors"], hide_index=True)

    st.subheader("Global Warming Potentials (from data/gwp.csv)")
    st.dataframe(data["gwp"], hide_index=True)
