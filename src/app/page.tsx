import Calculator from "@/components/Calculator";

const GROUP_MEMBERS = [
  { name: "Muhammad Abdullah Ghazi", rollNo: "008" },
  { name: "Anas Ahmar", rollNo: "009" },
  { name: "Bilal", rollNo: "007" },
];

/** "Muhammad Abdullah Ghazi" -> "MG" */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default function Home() {
  return (
    <div className="min-h-full bg-slate-50">
      <header className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 text-white">
        <div className="mx-auto max-w-7xl px-6 py-10">
          {/* Project name */}
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold uppercase tracking-widest ring-1 ring-white/40 md:text-base">
            <span className="h-2.5 w-2.5 rounded-full bg-lime-300" />
            Environment and Sustainability Project
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight md:text-5xl">
            Carbon Footprint Calculator
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-emerald-50 md:text-base">
            Method: IPCC 2006 Guidelines for National Greenhouse Gas Inventories. GWP values:
            IPCC Fifth Assessment Report (AR5), 100-year. Scope 1, 2 and 3: GHG Protocol.
          </p>

          {/* Group members */}
          <h2 className="mt-8 text-sm font-bold uppercase tracking-widest text-emerald-100">
            Group Members
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {GROUP_MEMBERS.map((m) => (
              <div
                key={m.rollNo}
                className="flex items-center gap-4 rounded-2xl bg-white p-4 text-slate-900 shadow-lg"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold text-white">
                  {initials(m.name)}
                </div>
                <div>
                  <p className="text-base font-semibold leading-tight md:text-lg">{m.name}</p>
                  <p className="mt-1 inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-sm font-medium text-emerald-700">
                    Roll No. {m.rollNo}
                  </p>
                </div>
              </div>
            ))}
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
