# Carbon Footprint Calculator

A simple tool that calculates the carbon footprint of an organisation using
the **IPCC 2006 Guidelines** and **IPCC AR5 GWP values (100-year)**, and shows
results by **Scope 1, Scope 2 and Scope 3** (GHG Protocol).

> For education only. It gives estimates and is not an official emission inventory.

## Features

- Choose an activity (diesel, natural gas, petrol vehicles, refrigerant, electricity, waste)
- Choose Tier 1, Tier 2 or Tier 3 for each activity
- Enter activity data with its unit (litre, m3, kWh, kg)
- CO2, CH4 and N2O are calculated separately, then converted to CO2e with GWP
- Scope 1, 2 and 3 totals, a table and charts
- Hotspot (biggest source) and reduction solutions
- Error messages for wrong or missing input
- All emission factors are in CSV files in the `data` folder, so they are easy to update

## Built with

- [Python 3](https://www.python.org/)
- [Streamlit](https://streamlit.io/) for the web interface
- [pandas](https://pandas.pydata.org/) for tables
- [pytest](https://pytest.org/) for automatic tests

## How to start the project

You need Python 3.9 or newer.

**1. Get the code**

```bash
git clone https://github.com/muhammadshafin455-oss/carbon-footprint-cal.git
cd carbon-footprint-cal
```

**2. Create a virtual environment and install the libraries (only the first time)**

Mac / Linux:
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Windows:
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

**3. Run the app**

```bash
streamlit run app.py
```

The app opens in your browser at http://localhost:8501.
Press `Ctrl + C` in the terminal to stop it.

Next time you only need: activate the virtual environment (step 2, second line) and `streamlit run app.py`.

## How to test the project

**Automatic tests**: with the virtual environment active, run:

```bash
pytest
```

You should see `20 passed`. The tests check the formula, GWP conversion,
Tier 3 input, error messages, scope totals, hotspot, that every factor has a
source, year and unit, and the full sample case study.

**Manual test (also good for the live demo)**:

1. Open the app and go to **1. Enter data**.
2. Click **Add activity** with the amount empty: you should see an error.
3. Type `abc` or `-5` as the amount: you should see an error.
4. Select *Diesel*, *Tier 1*, type `1000` and click **Add activity**.
5. Click **Load sample case study (textile mill)**.
6. Go to **2. Results and report**: the total should be **923.99 t CO2e**
   and the hotspot should be **Grid electricity (54.5%)**.
   Compare with the hand calculation in [docs/case_study.md](docs/case_study.md).

## Project structure

```
app.py                       the web interface (Streamlit)
calculator.py                all the calculations
data/activities.csv          activity -> unit, IPCC sector, scope
data/emission_factors.csv    emission factors with source, year and unit
data/gwp.csv                 GWP values (IPCC AR5, 100-year)
data/solutions.csv           reduction solutions for each activity
data/sample_case_study.csv   sample textile mill data
docs/case_study.md           full hand calculation of the case study
tests/test_calculator.py     automatic tests
```

## Method

- **Formula:** Emission = Activity data x Emission factor (for each gas)
- **CO2e** = Emission of the gas x GWP (AR5, 100-year: CO2 = 1, CH4 = 28, N2O = 265, HFC-134a = 1300)
- **Tier 1:** IPCC default factors (highest uncertainty)
- **Tier 2:** country-specific factors
- **Tier 3:** measured / facility-level factors entered by the user (lowest uncertainty)

### Updating emission factors

Open `data/emission_factors.csv` in Excel, change the value, source and year,
save it as CSV and restart the app.

**Important:** rows whose source starts with `EXAMPLE VALUE` (Tier 2 factors and
the electricity factors) are placeholders. Replace them with official values for
your country (national GHG inventory / national grid emission factor) before
submitting. The app shows a warning while example values are used.

### Assumptions and limitations

- Fuel densities (diesel 0.84 kg/L, petrol 0.74 kg/L, natural gas 0.717 kg/m3) are assumed.
- Landfill methane uses the simple IPCC mass-balance method (all methane counted
  in the year the waste is disposed), not the First Order Decay model.
- Refrigerant leakage = amount of refrigerant refilled in the year.
- Electricity uses a location-based grid average factor.

## References

- IPCC. (2006). *2006 IPCC guidelines for national greenhouse gas inventories* (H. S. Eggleston, L. Buendia, K. Miwa, T. Ngara, & K. Tanabe, Eds.). IGES.
- Myhre, G., Shindell, D., Bréon, F.-M., Collins, W., Fuglestvedt, J., Huang, J., Koch, D., Lamarque, J.-F., Lee, D., Mendoza, B., Nakajima, T., Robock, A., Stephens, G., Takemura, T., & Zhang, H. (2013). Anthropogenic and natural radiative forcing. In T. F. Stocker et al. (Eds.), *Climate change 2013: The physical science basis. Contribution of Working Group I to the Fifth Assessment Report of the Intergovernmental Panel on Climate Change* (pp. 659–740). Cambridge University Press.
- World Resources Institute & World Business Council for Sustainable Development. (2004). *The greenhouse gas protocol: A corporate accounting and reporting standard* (Rev. ed.).
