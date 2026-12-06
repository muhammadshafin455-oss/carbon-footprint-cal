import Card from "@/components/Card";
import { ACTIVITIES, EMISSION_FACTORS, GWP_VALUES, TIER_INFO, TIERS } from "@/lib/calculator";

const th = "py-2 pr-4";
const td = "py-2 pr-4 align-top";

export default function ReferenceTables() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Formula">
          <div className="space-y-2 text-sm text-slate-700">
            <p className="rounded-lg bg-slate-100 p-3 font-mono text-slate-900">
              Emission = Activity data × Emission factor
            </p>
            <p className="rounded-lg bg-slate-100 p-3 font-mono text-slate-900">
              CO2e = Gas emission × GWP
            </p>
            <p>CO2, CH4 and N2O are calculated separately, then added together as CO2e.</p>
          </div>
        </Card>
        <Card title="Tiers">
          <ul className="space-y-2 text-sm text-slate-700">
            {TIERS.map((t) => (
              <li key={t}>
                <b>{t}:</b> {TIER_INFO[t]}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="GWP (IPCC AR5, 100-year)">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {GWP_VALUES.map((g) => (
                <tr key={g.gas}>
                  <td className="py-1.5 font-medium">{g.gas}</td>
                  <td className="py-1.5 text-right tabular-nums">{g.gwp_100}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">{GWP_VALUES[0].source}</p>
        </Card>
      </div>

      <Card title="Activity → IPCC sector → Scope">
        <p className="mb-3 text-sm text-slate-500">
          IPCC Guidelines are organised by sector. Scope 1, 2 and 3 come from the GHG Protocol.
          This table links the two.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className={th}>Activity</th>
                <th className={th}>Unit</th>
                <th className={th}>IPCC sector</th>
                <th className={th}>IPCC code</th>
                <th className={th}>Scope</th>
                <th className="py-2">GHG Protocol category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ACTIVITIES.map((a) => (
                <tr key={a.activity}>
                  <td className={td + " font-medium"}>{a.activity}</td>
                  <td className={td}>{a.unit}</td>
                  <td className={td}>{a.ipcc_sector}</td>
                  <td className={td}>{a.ipcc_code}</td>
                  <td className={td}>Scope {a.scope}</td>
                  <td className="py-2 align-top">{a.ghg_protocol_category}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="All emission factors">
        <p className="mb-3 text-sm text-slate-500">
          Stored in <code>src/data/emissionFactors.json</code>. Edit that file to update a factor.
          Rows marked in yellow are EXAMPLE values that must be replaced with official ones.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className={th}>Activity</th>
                <th className={th}>Tier</th>
                <th className={th}>Gas</th>
                <th className={th + " text-right"}>Factor</th>
                <th className={th}>Unit</th>
                <th className={th}>Source</th>
                <th className="py-2">Year</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EMISSION_FACTORS.map((f, i) => (
                <tr key={i} className={f.source.startsWith("EXAMPLE") ? "bg-amber-50" : ""}>
                  <td className={td}>{f.activity}</td>
                  <td className={td + " whitespace-nowrap"}>{f.tier}</td>
                  <td className={td}>{f.gas}</td>
                  <td className={td + " text-right tabular-nums"}>{f.factor}</td>
                  <td className={td + " whitespace-nowrap"}>{f.factor_unit}</td>
                  <td className={td + " text-xs text-slate-600"}>{f.source}</td>
                  <td className="py-2 align-top">{f.year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
