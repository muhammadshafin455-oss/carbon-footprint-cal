# Carbon Footprint Calculator

A web app that calculates the carbon footprint of an organisation using the
**IPCC 2006 Guidelines** and **IPCC AR5 GWP values (100-year)**. It shows
results by **Scope 1, Scope 2 and Scope 3** (GHG Protocol).

> For education only. It gives estimates and is not an official emission inventory.

## Features

- Choose an activity (diesel, natural gas, petrol vehicles, refrigerant, electricity, waste)
- Choose Tier 1, Tier 2 or Tier 3 for each activity
- Enter activity data with its unit (litre, m3, kWh, kg)
- CO2, CH4 and N2O are calculated separately, then converted to CO2e with GWP
- Scope 1, 2 and 3 totals, a results table and bar charts
- Hotspot (biggest source) and reduction solutions
- Error messages for wrong or missing input
- All emission factors are in JSON files in `src/data`, so they are easy to update
- Download results as CSV
- History tab: the latest 20 calculations are saved in the browser and survive a page refresh

## Built with

- [Next.js](https://nextjs.org/) + [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Vitest](https://vitest.dev/) for automatic tests

## How to start the project

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
git clone https://github.com/muhammadshafin455-oss/carbon-footprint-cal.git
cd carbon-footprint-cal
npm install        # only the first time
npm run dev
```

Open **http://localhost:3000** in your browser. Press `Ctrl + C` in the terminal to stop it.

## How to test the project

**Automatic tests:**

```bash
npm test
```

You should see `28 passed`. The tests check the formula, GWP conversion,
Tier 3 input, error messages, scope totals, hotspot, that every factor has a
source, year and unit, the full sample case study, and that the history keeps only the latest 20 calculations.

**Manual test (also good for the live demo):**

1. Run `npm run dev` and open http://localhost:3000.
2. Click **Add activity** with the amount empty: you should see an error.
3. Type `abc` or `-5` as the amount: you should see an error.
4. Choose *Diesel*, *Tier 1*, type `1000` and click **Add activity**.
5. Click **Load sample case study**. The total should be **923.99 t CO2e** and
   the hotspot should be **Grid electricity (54.5%)**. Compare with the hand
   calculation in [docs/case_study.md](docs/case_study.md).
6. Open the **Method, sectors & emission factors** tab to see the IPCC sector to
   scope table and all emission factors with their sources.

**Other commands:**

```bash
npm run build   # check that the project builds without errors
npm run lint    # check code style
```

## Deploying on Render

1. On [render.com](https://render.com), click **New → Web Service** and connect this GitHub repository.
2. Use these settings:

   | Setting | Value |
   |---|---|
   | Branch | `main` |
   | Runtime | Node |
   | Build Command | `npm install && npm run build` |
   | Start Command | `npm start` |

3. Click **Deploy**. Render gives you a link like `https://<your-app>.onrender.com`.

The Node version (22) comes from `engines` in `package.json`. On the free plan the
app goes to sleep after 15 minutes without visitors, so the first load can take
about a minute. Open the link a few minutes before a live demo.

## Project structure

```
src/app/page.tsx                 the main page
src/components/Calculator.tsx    keeps the list of activities, tabs, layout
src/components/ActivityForm.tsx  activity / tier / amount form with error checks
src/components/Results.tsx       totals, charts, hotspot, solutions, tables
src/components/BarChart.tsx      simple bar chart made with Tailwind
src/components/ReferenceTables.tsx  formula, tiers, GWP, sector-scope table
src/lib/calculator.ts            all the calculations
src/lib/calculator.test.ts       automatic tests
src/lib/history.ts               saves the latest 20 calculations in the browser
src/lib/history.test.ts          tests for the history
src/components/HistoryPanel.tsx  the History tab
src/data/activities.json         activity -> unit, IPCC sector, scope
src/data/emissionFactors.json    emission factors with source, year and unit
src/data/gwp.json                GWP values (IPCC AR5, 100-year)
src/data/solutions.json          reduction solutions for each activity
src/data/sampleCaseStudy.json    sample textile mill data
docs/case_study.md               full hand calculation of the case study
```

## Method

- **Formula:** Emission = Activity data x Emission factor (for each gas)
- **CO2e** = Emission of the gas x GWP (AR5, 100-year: CO2 = 1, CH4 = 28, N2O = 265, HFC-134a = 1300)
- **Tier 1:** IPCC default factors (highest uncertainty)
- **Tier 2:** country-specific factors
- **Tier 3:** measured / facility-level factors entered by the user (lowest uncertainty)

### Updating emission factors

Open `src/data/emissionFactors.json`, change the `factor`, `source` and `year`,
and save. The app reloads by itself while `npm run dev` is running.

**Important:** entries whose source starts with `EXAMPLE VALUE` (Tier 2 factors and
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
