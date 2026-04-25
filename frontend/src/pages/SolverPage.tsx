import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { api, type SolveResponse } from "../api";

const PRESETS: Array<{ label: string; problem: string }> = [
  { label: "Квадратное уравнение", problem: "x^2 - 5x + 6 = 0" },
  { label: "Линейное уравнение", problem: "2x + 3 = 11" },
  { label: "Упростить", problem: "упростить (x+1)^2 - (x-1)^2" },
  { label: "Производная", problem: "производная sin(x)*x^2" },
  { label: "Интеграл", problem: "интеграл x^2 + 2x" },
  { label: "Треугольник 3 4 5", problem: "треугольник 3 4 5" },
  { label: "Пифагор 5 12", problem: "пифагор 5 12" },
  { label: "Круг радиус 7", problem: "круг радиус 7" },
  { label: "Прямоугольник", problem: "прямоугольник 6 4" },
];

export default function SolverPage() {
  const [problem, setProblem] = useState("x^2 - 5x + 6 = 0");
  const [result, setResult] = useState<SolveResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const solve = async () => {
    if (!problem.trim()) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await api<SolveResponse>("/api/solve", {
        method: "POST",
        body: JSON.stringify({ problem }),
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Решатель задач</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Алгебра (уравнения, упрощение, производные, интегралы) и геометрия (треугольник, круг, прямоугольник).
        </p>
      </header>

      <div className="glass-strong p-6">
        <label className="label">Условие задачи</label>
        <textarea
          className="input min-h-[120px] font-mono"
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="Например: x^2 - 4 = 0  или  треугольник 3 4 5"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void solve();
          }}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setProblem(p.problem)}
              className="chip hover:bg-white/10 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button onClick={solve} disabled={busy} className="btn-primary">
            {busy ? "Решаем…" : "Решить"}
          </button>
          <button onClick={() => { setProblem(""); setResult(null); setError(null); }} className="btn-ghost">
            Очистить
          </button>
          <span className="text-xs text-slate-500">
            <span className="kbd">Ctrl/⌘</span> + <span className="kbd">Enter</span>
          </span>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-6 glass p-5 border-rose-500/30 bg-rose-500/5"
          >
            <p className="text-rose-200 text-sm">{error}</p>
          </motion.div>
        )}

        {result && (
          <motion.div
            key={result.input}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-6 glass-strong p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="chip">{result.kind}</span>
            </div>
            <div className="text-sm text-slate-400">Ответ:</div>
            <div className="mt-1 text-2xl font-display font-semibold gradient-text break-all">
              {result.answer}
            </div>

            {result.steps.length > 0 && (
              <ol className="mt-6 space-y-3">
                {result.steps.map((step, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex gap-4"
                  >
                    <span className="shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-violet/20 border border-accent-violet/40 text-accent-violet font-mono">
                      {i + 1}
                    </span>
                    <div>
                      <div className="font-medium text-slate-100">{step.title}</div>
                      <div className="text-slate-300/80 font-mono text-sm whitespace-pre-wrap">{step.detail}</div>
                    </div>
                  </motion.li>
                ))}
              </ol>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
