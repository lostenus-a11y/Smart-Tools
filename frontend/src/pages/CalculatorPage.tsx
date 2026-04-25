import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { api, type CalcResponse } from "../api";

const KEYS: Array<{ label: string; insert?: string; type?: "op" | "fn" | "eq" | "clear" }> = [
  { label: "C", type: "clear" },
  { label: "(", insert: "(" },
  { label: ")", insert: ")" },
  { label: "÷", insert: "/", type: "op" },
  { label: "sin", insert: "sin(", type: "fn" },
  { label: "7", insert: "7" },
  { label: "8", insert: "8" },
  { label: "9", insert: "9" },
  { label: "×", insert: "*", type: "op" },
  { label: "cos", insert: "cos(", type: "fn" },
  { label: "4", insert: "4" },
  { label: "5", insert: "5" },
  { label: "6", insert: "6" },
  { label: "−", insert: "-", type: "op" },
  { label: "tan", insert: "tan(", type: "fn" },
  { label: "1", insert: "1" },
  { label: "2", insert: "2" },
  { label: "3", insert: "3" },
  { label: "+", insert: "+", type: "op" },
  { label: "ln", insert: "log(", type: "fn" },
  { label: "0", insert: "0" },
  { label: ".", insert: "." },
  { label: "π", insert: "pi", type: "fn" },
  { label: "^", insert: "^", type: "op" },
  { label: "√", insert: "sqrt(", type: "fn" },
];

interface HistoryEntry {
  expr: string;
  result: string;
  pretty: string | null;
}

const HISTORY_KEY = "smart-tools.calc.history";

export default function CalculatorPage() {
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState<CalcResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
  }, [history]);

  const insert = (text: string) => setExpr((v) => v + text);
  const clear = () => {
    setExpr("");
    setResult(null);
    setError(null);
  };
  const back = () => setExpr((v) => v.slice(0, -1));

  const evaluate = async () => {
    if (!expr.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<CalcResponse>("/api/calc", {
        method: "POST",
        body: JSON.stringify({ expression: expr }),
      });
      setResult(res);
      setHistory((h) => [{ expr: res.expression, result: res.result, pretty: res.pretty }, ...h].slice(0, 30));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        void evaluate();
      } else if (e.key === "Escape") {
        clear();
      } else if (e.key === "Backspace") {
        back();
      } else if (/^[0-9.+\-*/^()]$/.test(e.key)) {
        insert(e.key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expr]);

  return (
    <div className="grid lg:grid-cols-[1fr,1fr] gap-6 max-w-5xl mx-auto">
      <div className="glass-strong p-6 sm:p-8">
        <header className="flex items-center justify-between mb-4">
          <h1 className="font-display text-2xl font-semibold tracking-tight">Калькулятор</h1>
          <span className="chip">sympy · точные дроби</span>
        </header>

        <div className="rounded-2xl bg-ink-900/80 border border-white/10 p-4 min-h-[120px] mb-4 overflow-hidden">
          <div className="text-slate-400 text-sm font-mono break-all min-h-[1.25rem]">
            {expr || <span className="opacity-50">введи выражение или нажимай кнопки…</span>}
          </div>
          <AnimatePresence mode="wait">
            {result && !error && (
              <motion.div
                key={result.result + result.expression}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 text-3xl sm:text-4xl font-display font-semibold gradient-text break-all"
              >
                = {result.result}
              </motion.div>
            )}
            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 text-rose-300 text-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {KEYS.map((k) => (
            <motion.button
              key={k.label}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (k.type === "clear") return clear();
                if (k.insert) insert(k.insert);
              }}
              className={`calc-key ${k.type === "op" ? "calc-key-op" : ""} ${k.type === "fn" ? "text-accent-cyan" : ""} ${k.type === "clear" ? "text-rose-300" : ""}`}
            >
              {k.label}
            </motion.button>
          ))}
          <motion.button whileTap={{ scale: 0.95 }} onClick={back} className="calc-key">
            ⌫
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={evaluate} disabled={busy} className="calc-key calc-key-eq col-span-4">
            {busy ? "…" : "="}
          </motion.button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          <span className="kbd">Enter</span> — посчитать ·{" "}
          <span className="kbd">Esc</span> — очистить ·{" "}
          <span className="kbd">⌫</span> — стереть
        </p>
      </div>

      <div className="glass p-6 sm:p-8 lg:max-h-[640px] lg:overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-semibold">История</h2>
          {history.length > 0 && (
            <button onClick={() => setHistory([])} className="text-xs text-slate-400 hover:text-white">
              Очистить
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Здесь будут твои последние вычисления.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((h, i) => (
              <motion.li
                key={i + h.expr}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 hover:bg-white/[0.06] cursor-pointer"
                onClick={() => setExpr(h.expr)}
              >
                <div className="text-xs text-slate-400 font-mono truncate">{h.expr}</div>
                <div className="text-lg font-display font-medium">= {h.result}</div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
