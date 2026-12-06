# Sample Case Study: Textile Mill (one year of data)

This case study is used to test the software. The same numbers are in
`src/data/sampleCaseStudy.json`. You can load them in the app with the button
**"Load sample case study"**. The automatic test
"Sample case study: matches the hand calculation" (in `src/lib/calculator.test.ts`) checks that the app gives the
same answer as the hand calculation below.

GWP values: IPCC AR5, 100-year (CO2 = 1, CH4 = 28, N2O = 265, HFC-134a = 1300).

## Input data

| Activity | Tier | Activity data | Scope |
|---|---|---|---|
| Diesel (generator/boiler) | Tier 1 | 20,000 litre | 1 |
| Natural gas (boiler/heating) | Tier 1 | 150,000 m3 | 1 |
| Petrol vehicles | Tier 1 | 8,000 litre | 1 |
| Refrigerant leakage (R-134a) | Tier 1 | 25 kg refilled | 1 |
| Grid electricity | Tier 2 | 1,200,000 kWh | 2 |
| Waste sent to landfill | Tier 1 | 30,000 kg | 3 |

## Hand calculation

Formula: Emission (kg gas) = Activity data x Emission factor; CO2e = gas x GWP.

**1. Diesel: 20,000 L**
- CO2 = 20,000 x 2.677 = 53,540 kg
- CH4 = 20,000 x 0.0001084 = 2.168 kg -> x 28 = 60.70 kg CO2e
- N2O = 20,000 x 0.00002167 = 0.4334 kg -> x 265 = 114.85 kg CO2e
- **Total = 53,715.56 kg CO2e = 53.72 t CO2e**

**2. Natural gas: 150,000 m3**
- CO2 = 150,000 x 1.931 = 289,650 kg
- CH4 = 150,000 x 0.00003442 = 5.163 kg -> x 28 = 144.56 kg CO2e
- N2O = 150,000 x 0.000003442 = 0.5163 kg -> x 265 = 136.82 kg CO2e
- **Total = 289,931.38 kg CO2e = 289.93 t CO2e**

**3. Petrol vehicles: 8,000 L**
- CO2 = 8,000 x 2.272 = 18,176 kg
- CH4 = 8,000 x 0.001082 = 8.656 kg -> x 28 = 242.37 kg CO2e
- N2O = 8,000 x 0.0001049 = 0.8392 kg -> x 265 = 222.39 kg CO2e
- **Total = 18,640.76 kg CO2e = 18.64 t CO2e**

**4. Refrigerant R-134a: 25 kg**
- HFC-134a = 25 x 1 = 25 kg -> x 1300 = **32,500 kg CO2e = 32.50 t CO2e**

**5. Grid electricity (Tier 2): 1,200,000 kWh**
- CO2 = 1,200,000 x 0.42 = **504,000 kg CO2e = 504.00 t CO2e**

**6. Landfill waste: 30,000 kg**
- CH4 = 30,000 x 0.03 = 900 kg -> x 28 = **25,200 kg CO2e = 25.20 t CO2e**

## Results

| Scope | t CO2e | Share |
|---|---|---|
| Scope 1 (1 + 2 + 3 + 4) | 394.79 | 42.7% |
| Scope 2 (5) | 504.00 | 54.5% |
| Scope 3 (6) | 25.20 | 2.7% |
| **Total** | **923.99** | 100% |

**Hotspot:** Grid electricity, 504.00 t CO2e (54.5% of the total).

**Suggested solutions for the hotspot:** rooftop solar, LED lighting and
efficient motors, variable speed drives on pumps and fans.

> Note: the electricity factor (Tier 2) is an EXAMPLE value. Replace it with
> your national grid emission factor and the results will change.
