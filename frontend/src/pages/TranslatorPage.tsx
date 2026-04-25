import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { api, type TranslateResponse } from "../api";

const LANGS: Array<{ code: string; name: string; flag: string }> = [
  { code: "auto", name: "Авто", flag: "🌐" },
  { code: "uk", name: "Українська", flag: "🇺🇦" },
  { code: "ru", name: "Русский", flag: "🇷🇺" },
  { code: "en", name: "English", flag: "🇬🇧" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "it", name: "Italiano", flag: "🇮🇹" },
  { code: "pl", name: "Polski", flag: "🇵🇱" },
  { code: "tr", name: "Türkçe", flag: "🇹🇷" },
  { code: "zh", name: "中文", flag: "🇨🇳" },
  { code: "ja", name: "日本語", flag: "🇯🇵" },
  { code: "ko", name: "한국어", flag: "🇰🇷" },
  { code: "pt", name: "Português", flag: "🇵🇹" },
  { code: "nl", name: "Nederlands", flag: "🇳🇱" },
];

export default function TranslatorPage() {
  const [text, setText] = useState("");
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState("en");
  const [result, setResult] = useState<TranslateResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!text.trim()) {
      setResult(null);
      setError(null);
      return;
    }
    const id = setTimeout(async () => {
      setBusy(true);
      setError(null);
      try {
        const res = await api<TranslateResponse>("/api/translate", {
          method: "POST",
          body: JSON.stringify({ text, source, target }),
        });
        setResult(res);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка перевода");
      } finally {
        setBusy(false);
      }
    }, 450);
    return () => clearTimeout(id);
  }, [text, source, target]);

  const swap = () => {
    if (source === "auto") return;
    const old = source;
    setSource(target);
    setTarget(old);
    if (result) setText(result.translated);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Переводчик</h1>
        <p className="text-slate-400 mt-1 text-sm">15+ языков · авто-определение · мгновенный перевод</p>
      </header>

      <div className="glass-strong p-4 sm:p-6 grid md:grid-cols-[1fr,auto,1fr] gap-3 items-stretch">
        <div className="flex flex-col">
          <LangSelect value={source} onChange={setSource} options={LANGS} />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Введи текст…"
            className="input mt-3 min-h-[200px] sm:min-h-[260px] resize-none"
            maxLength={5000}
          />
          <div className="text-right text-xs text-slate-500 mt-1">{text.length}/5000</div>
        </div>

        <div className="flex md:flex-col items-center justify-center gap-3">
          <button
            onClick={swap}
            disabled={source === "auto"}
            title="Поменять языки"
            className="h-11 w-11 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-30 transition"
          >
            ⇄
          </button>
        </div>

        <div className="flex flex-col">
          <LangSelect value={target} onChange={setTarget} options={LANGS.filter((l) => l.code !== "auto")} />
          <div className="mt-3 input min-h-[200px] sm:min-h-[260px] whitespace-pre-wrap relative">
            {busy && (
              <div className="absolute top-3 right-3 h-5 w-5 rounded-full border-2 border-white/10 border-t-accent-cyan animate-spin" />
            )}
            {error ? (
              <span className="text-rose-300">{error}</span>
            ) : result ? (
              <motion.span key={result.translated} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {result.translated}
              </motion.span>
            ) : (
              <span className="text-slate-500">Перевод появится здесь.</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 mt-1 px-1">
            <span>
              {result?.detected_source ? `Определено: ${result.detected_source}` : "—"}
            </span>
            {result && (
              <button
                onClick={() => navigator.clipboard.writeText(result.translated)}
                className="hover:text-white"
              >
                Скопировать
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LangSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ code: string; name: string; flag: string }>;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
      {options.map((l) => (
        <button
          key={l.code}
          onClick={() => onChange(l.code)}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-sm border transition-colors ${
            value === l.code
              ? "bg-white/10 border-white/20 text-white"
              : "bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/10"
          }`}
        >
          <span className="mr-1.5">{l.flag}</span>
          {l.name}
        </button>
      ))}
    </div>
  );
}
