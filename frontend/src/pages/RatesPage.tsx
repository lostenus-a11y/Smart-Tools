import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { api, type RatesResponse } from "../api";

const FAVORITES = ["USD", "EUR", "UAH", "RUB", "GBP", "PLN", "TRY", "KZT", "JPY", "CNY", "BYN"];
const FLAGS: Record<string, string> = {
  USD: "🇺🇸", EUR: "🇪🇺", UAH: "🇺🇦", RUB: "🇷🇺", GBP: "🇬🇧",
  PLN: "🇵🇱", TRY: "🇹🇷", KZT: "🇰🇿", JPY: "🇯🇵", CNY: "🇨🇳",
  BYN: "🇧🇾", CHF: "🇨🇭", CAD: "🇨🇦", AUD: "🇦🇺", NOK: "🇳🇴",
};

export default function RatesPage() {
  const [base, setBase] = useState("USD");
  const [data, setData] = useState<RatesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("1");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = async (currentBase: string) => {
    setBusy(true);
    try {
      const res = await api<RatesResponse>(`/api/rates?base=${encodeURIComponent(currentBase)}`);
      setData(res);
      setUpdatedAt(new Date(res.updated_at));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки курсов");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void load(base);
    const id = setInterval(() => void load(base), 60_000);
    return () => clearInterval(id);
  }, [base]);

  const tickerSymbols = useMemo(
    () => FAVORITES.filter((s) => s !== base && data?.rates[s] !== undefined),
    [data, base],
  );

  const amt = parseFloat(amount.replace(",", ".")) || 0;

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Курсы валют + Bitcoin</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Обновление каждую минуту. Источники: Frankfurter (ECB), open.er-api, CoinGecko.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className={`h-2 w-2 rounded-full ${busy ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
          {updatedAt ? `обновлено в ${updatedAt.toLocaleTimeString()}` : "загрузка…"}
        </div>
      </header>

      {data && (
        <div className="glass-strong p-6 mb-6 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-aurora opacity-50" />
          <div className="grid sm:grid-cols-[1fr,auto,auto] gap-3 items-center">
            <div>
              <div className="text-sm text-slate-400 mb-1">Сумма</div>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ""))}
                inputMode="decimal"
                className="input text-2xl font-display"
              />
            </div>
            <div>
              <div className="text-sm text-slate-400 mb-1">Базовая валюта</div>
              <select
                value={base}
                onChange={(e) => setBase(e.target.value)}
                className="input text-lg pr-8"
              >
                {Object.keys(data.rates).map((c) => (
                  <option key={c} value={c}>
                    {FLAGS[c] ?? "💱"} {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-right">
              <div className="text-sm text-slate-400 mb-1">Bitcoin (USD)</div>
              <motion.div
                key={data.btc_usd ?? 0}
                initial={{ scale: 0.96, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-2xl font-display font-semibold gradient-text"
              >
                ₿ ${data.btc_usd ? data.btc_usd.toLocaleString() : "—"}
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="glass p-4 border-rose-500/30 mb-6">
          <p className="text-rose-200 text-sm">{error}</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {data &&
            tickerSymbols.map((sym, i) => {
              const rate = data.rates[sym];
              const value = rate * amt;
              return (
                <motion.div
                  key={sym}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="glass p-5 card-hover"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{FLAGS[sym] ?? "💱"}</span>
                      <span className="font-display text-lg font-semibold">{sym}</span>
                    </div>
                    <span className="chip text-xs">1 {base} = {rate.toLocaleString(undefined, { maximumFractionDigits: 6 })}</span>
                  </div>
                  <div className="text-2xl font-display font-semibold">
                    {value.toLocaleString(undefined, { maximumFractionDigits: 4 })} {sym}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {amt} {base} → {sym}
                  </div>
                </motion.div>
              );
            })}
        </AnimatePresence>
      </div>

      {data && (
        <details className="mt-8 glass p-4">
          <summary className="cursor-pointer font-medium text-slate-300">
            Все валюты ({Object.keys(data.rates).length})
          </summary>
          <div className="mt-3 grid sm:grid-cols-3 lg:grid-cols-5 gap-2 text-sm font-mono">
            {Object.entries(data.rates).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-lg bg-white/[0.03] border border-white/10 px-3 py-2">
                <span>{k}</span>
                <span className="text-slate-300">{v.toLocaleString(undefined, { maximumFractionDigits: 6 })}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
