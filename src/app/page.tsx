import Calculator from "@/components/Calculator";

export default function Home() {
  return (
    <div className="min-h-full bg-slate-50">
      <header className="bg-gradient-to-r from-emerald-700 to-teal-600 text-white">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <h1 className="text-3xl font-bold">Carbon Footprint Calculator</h1>
          <p className="mt-2 max-w-3xl text-sm text-emerald-50">
            Method: IPCC 2006 Guidelines for National Greenhouse Gas Inventories. GWP values:
            IPCC Fifth Assessment Report (AR5), 100-year. Scope 1, 2 and 3: GHG Protocol.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Calculator />
      </main>

      <footer className="mx-auto max-w-7xl px-6 pb-8 text-xs text-slate-500">
        For education only. This tool gives estimates and is not an official emission inventory.
      </footer>
    </div>
  );
}
