import React, { useMemo, useState } from "react";

// Minimalist Rental Property Profitability Calculator (FR)
// - Computes: Effective Gross Income, Operating Expenses, NOI, Debt Service, Cash Flow, CoC, Cap Rate, DSCR
// - No external deps. Tailwind classes assumed available in ChatGPT canvas preview.

function money(n: number) {
  if (!isFinite(n)) return "–";
  return new Intl.NumberFormat("fr-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number) {
  if (!isFinite(n)) return "–";
  return new Intl.NumberFormat("fr-CA", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(n);
}

function num(n: number) {
  if (!isFinite(n)) return "–";
  return new Intl.NumberFormat("fr-CA", {
    maximumFractionDigits: 2,
  }).format(n);
}

function toNumber(v: string) {
  const cleaned = v
    .replace(/\s/g, "")
    .replace(/\$/g, "")
    .replace(/,/g, ".");
  const x = parseFloat(cleaned);
  return isFinite(x) ? x : 0;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function paymentMonthly(principal: number, annualRatePct: number, amortYears: number) {
  // Standard mortgage payment: P = L * r(1+r)^n / ((1+r)^n - 1)
  const r = annualRatePct / 100 / 12;
  const n = Math.max(1, Math.round(amortYears * 12));
  if (principal <= 0) return 0;
  if (r === 0) return principal / n;
  const pow = Math.pow(1 + r, n);
  return (principal * (r * pow)) / (pow - 1);
}

function Field({ label, value, onChange, suffix }: any) {
  return (
    <label className="block">
      <div className="text-xs font-medium text-zinc-600 mb-1">{label}</div>
      <div className="flex items-center gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          inputMode="decimal"
        />
        {suffix ? (
          <span className="text-xs text-zinc-500 min-w-8 text-right">{suffix}</span>
        ) : null}
      </div>
    </label>
  );
}

function Stat({ label, value, hint }: any) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="mt-1 text-lg font-semibold tracking-tight">{value}</div>
      {hint ? <div className="mt-1 text-xs text-zinc-500">{hint}</div> : null}
    </div>
  );
}

export default function App() {
  // Purchase / financing
  const [price, setPrice] = useState("650000");
  const [downPayment, setDownPayment] = useState("130000");
  const [rate, setRate] = useState("5.25");
  const [amort, setAmort] = useState("25");

  // Income
  const [rentMonthly, setRentMonthly] = useState("3600");
  const [otherIncomeMonthly, setOtherIncomeMonthly] = useState("150");
  const [vacancyPct, setVacancyPct] = useState("3");
  const [badDebtPct, setBadDebtPct] = useState("1");

  // Operating expenses (annual)
  const [taxesMunicipal, setTaxesMunicipal] = useState("5200");
  const [taxesSchool, setTaxesSchool] = useState("450");
  const [insurance, setInsurance] = useState("1800");
  const [utilities, setUtilities] = useState("2400");
  const [maintenance, setMaintenance] = useState("3000");
  const [snowLawn, setSnowLawn] = useState("1600");
  const [management, setManagement] = useState("0");
  const [capexReserve, setCapexReserve] = useState("2500");
  const [misc, setMisc] = useState("600");

  const [showAdvanced, setShowAdvanced] = useState(false);

  const computed = useMemo(() => {
    const P = toNumber(price);
    const DP = toNumber(downPayment);
    const loan = Math.max(0, P - DP);
    const r = clamp(toNumber(rate), 0, 50);
    const a = clamp(toNumber(amort), 1, 40);

    const rentM = toNumber(rentMonthly);
    const otherM = toNumber(otherIncomeMonthly);
    const grossM = rentM + otherM;
    const grossA = grossM * 12;

    const vac = clamp(toNumber(vacancyPct), 0, 50) / 100;
    const bd = clamp(toNumber(badDebtPct), 0, 50) / 100;
    const effectiveA = grossA * (1 - vac - bd);

    const opexA =
      toNumber(taxesMunicipal) +
      toNumber(taxesSchool) +
      toNumber(insurance) +
      toNumber(utilities) +
      toNumber(maintenance) +
      toNumber(snowLawn) +
      toNumber(management) +
      toNumber(capexReserve) +
      toNumber(misc);

    const noi = effectiveA - opexA;

    const debtM = paymentMonthly(loan, r, a);
    const debtA = debtM * 12;

    const cashFlowA = noi - debtA;
    const cashFlowM = cashFlowA / 12;

    const cashInvested = DP; // keep minimalist: down payment only (can be expanded)
    const coc = cashInvested > 0 ? cashFlowA / cashInvested : NaN;

    const capRate = P > 0 ? noi / P : NaN;
    const dscr = debtA > 0 ? noi / debtA : NaN;

    return {
      P,
      DP,
      loan,
      grossM,
      grossA,
      effectiveA,
      opexA,
      noi,
      debtM,
      debtA,
      cashFlowM,
      cashFlowA,
      coc,
      capRate,
      dscr,
    };
  }, [
    price,
    downPayment,
    rate,
    amort,
    rentMonthly,
    otherIncomeMonthly,
    vacancyPct,
    badDebtPct,
    taxesMunicipal,
    taxesSchool,
    insurance,
    utilities,
    maintenance,
    snowLawn,
    management,
    capexReserve,
    misc,
  ]);

  const cfPositive = computed.cashFlowM >= 0;

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <header className="mb-8 flex items-start justify-between gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Calculateur de rentabilité
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              Cash flow, NOI, Cap rate, DSCR — interface minimaliste.
            </p>
          </div>
          <button
            onClick={() => setShowAdvanced((v) => !v)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm hover:bg-zinc-100"
          >
            {showAdvanced ? "Masquer détails" : "Afficher détails"}
          </button>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 rounded-3xl border border-zinc-200 bg-white p-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <div className="text-sm font-semibold">Achat & financement</div>
                <Field label="Prix d'achat" value={price} onChange={setPrice} suffix="$" />
                <Field
                  label="Mise de fonds"
                  value={downPayment}
                  onChange={setDownPayment}
                  suffix="$"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Taux" value={rate} onChange={setRate} suffix="%" />
                  <Field
                    label="Amortissement"
                    value={amort}
                    onChange={setAmort}
                    suffix="ans"
                  />
                </div>
                {showAdvanced ? (
                  <div className="rounded-2xl bg-zinc-50 p-3 text-xs text-zinc-600">
                    <div className="flex items-center justify-between">
                      <span>Montant du prêt</span>
                      <span className="font-medium">{money(computed.loan)}</span>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span>Paiement mensuel (estimé)</span>
                      <span className="font-medium">{money(computed.debtM)}</span>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3">
                <div className="text-sm font-semibold">Revenus</div>
                <Field
                  label="Loyers (total)"
                  value={rentMonthly}
                  onChange={setRentMonthly}
                  suffix="$/mois"
                />
                <Field
                  label="Autres revenus"
                  value={otherIncomeMonthly}
                  onChange={setOtherIncomeMonthly}
                  suffix="$/mois"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Vacance"
                    value={vacancyPct}
                    onChange={setVacancyPct}
                    suffix="%"
                  />
                  <Field
                    label="Pertes (mauvais payeurs)"
                    value={badDebtPct}
                    onChange={setBadDebtPct}
                    suffix="%"
                  />
                </div>
                {showAdvanced ? (
                  <div className="rounded-2xl bg-zinc-50 p-3 text-xs text-zinc-600">
                    <div className="flex items-center justify-between">
                      <span>Revenus bruts annuels</span>
                      <span className="font-medium">{money(computed.grossA)}</span>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span>Revenus effectifs (après vacance/pertes)</span>
                      <span className="font-medium">{money(computed.effectiveA)}</span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-6">
              <div className="text-sm font-semibold mb-3">Dépenses annuelles (OPEX)</div>
              <div className="grid gap-3 md:grid-cols-2">
                <Field
                  label="Taxes municipales"
                  value={taxesMunicipal}
                  onChange={setTaxesMunicipal}
                  suffix="$"
                />
                <Field
                  label="Taxes scolaires"
                  value={taxesSchool}
                  onChange={setTaxesSchool}
                  suffix="$"
                />
                <Field
                  label="Assurances"
                  value={insurance}
                  onChange={setInsurance}
                  suffix="$"
                />
                <Field
                  label="Services (eau, élec, chauffage, etc.)"
                  value={utilities}
                  onChange={setUtilities}
                  suffix="$"
                />
                <Field
                  label="Entretien / réparations"
                  value={maintenance}
                  onChange={setMaintenance}
                  suffix="$"
                />
                <Field
                  label="Déneigement / terrain"
                  value={snowLawn}
                  onChange={setSnowLawn}
                  suffix="$"
                />
                <Field
                  label="Gestion (si applicable)"
                  value={management}
                  onChange={setManagement}
                  suffix="$"
                />
                <Field
                  label="Réserve CAPEX"
                  value={capexReserve}
                  onChange={setCapexReserve}
                  suffix="$"
                />
                <Field label="Divers" value={misc} onChange={setMisc} suffix="$" />
              </div>
              {showAdvanced ? (
                <div className="mt-3 rounded-2xl bg-zinc-50 p-3 text-xs text-zinc-600 flex items-center justify-between">
                  <span>Total OPEX</span>
                  <span className="font-medium">{money(computed.opexA)}</span>
                </div>
              ) : null}
            </div>
          </section>

          <aside className="space-y-4">
            <div
              className={`rounded-3xl border p-5 ${
                cfPositive
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-rose-200 bg-rose-50"
              }`}
            >
              <div className="text-xs text-zinc-600">Cash flow mensuel</div>
              <div className="mt-1 text-3xl font-semibold tracking-tight">
                {money(computed.cashFlowM)}
              </div>
              <div className="mt-2 text-xs text-zinc-600">
                {cfPositive
                  ? "Positif : tu couvres la dette + dépenses."
                  : "Négatif : ajuste revenus, dépenses ou financement."}
              </div>
            </div>

            <div className="grid gap-3">
              <Stat label="NOI (annuel)" value={money(computed.noi)} hint="Revenus effectifs − OPEX" />
              <Stat
                label="Service de la dette (annuel)"
                value={money(computed.debtA)}
                hint="Paiements hypothécaires estimés"
              />
              <Stat label="Cash flow annuel" value={money(computed.cashFlowA)} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <Stat label="Cap rate" value={pct(computed.capRate)} hint="NOI ÷ prix" />
              <Stat label="DSCR" value={num(computed.dscr)} hint="NOI ÷ dette" />
              <Stat
                label="Cash-on-cash"
                value={pct(computed.coc)}
                hint="CF annuel ÷ mise de fonds"
              />
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-white p-5">
              <div className="text-sm font-semibold">Notes</div>
              <ul className="mt-2 space-y-2 text-xs text-zinc-600 list-disc pl-4">
                <li>
                  Le modèle est volontairement simple. Pour un calcul complet, ajoute les frais
                  d’acquisition, taxes, entretien majeur, et impôts.
                </li>
                <li>
                  DSCR (souvent) : ≥ 1,20 est confortable, mais ça dépend du prêteur.
                </li>
              </ul>
            </div>
          </aside>
        </div>

        <footer className="mt-10 text-center text-xs text-zinc-500">
          Ajuste les champs — tout se calcule instantanément.
        </footer>
      </div>
    </div>
  );
}
