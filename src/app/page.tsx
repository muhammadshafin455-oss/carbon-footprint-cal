import Calculator from "@/components/Calculator";

const GROUP_MEMBERS = [
  { name: "Muhammad Abdullah Ghazi", rollNo: "008" },
  { name: "Anas Ahmar", rollNo: "009" },
  { name: "Bilal", rollNo: "007" },
];

export default function Home() {
  return (
    <div className="min-h-full bg-slate-50">
      <header className="bg-gradient-to-r from-emerald-700 to-teal-600 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
              Environment and Sustainability Project
            </p>
            <h1 className="mt-1 text-3xl font-bold">Carbon Footprint Calculator</h1>
            <p className="mt-2 max-w-3xl text-sm text-emerald-50">
              Method: IPCC 2006 Guidelines for National Greenhouse Gas Inventories. GWP values:
              IPCC Fifth Assessment Report (AR5), 100-year. Scope 1, 2 and 3: GHG Protocol.
            </p>
          </div>

          <div className="shrink-0 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/20">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-100">
              Group Members
            </p>
            <table className="text-sm">
              <tbody>
                {GROUP_MEMBERS.map((m) => (
                  <tr key={m.rollNo}>
                    <td className="py-0.5 pr-4">{m.name}</td>
                    <td className="py-0.5 text-right tabular-nums text-emerald-100">{m.rollNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Calculator />
      </main>

      <footer className="mx-auto max-w-7xl px-6 pb-8 text-xs text-slate-500">
        Environment and Sustainability Project · Group: Muhammad Abdullah Ghazi (008), Anas Ahmar
        (009), Bilal (007). For education only. This tool gives estimates and is not an official
        emission inventory.
      </footer>
    </div>
  );
}
