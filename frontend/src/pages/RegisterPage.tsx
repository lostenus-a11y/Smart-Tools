import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../api";
import { useAuth } from "../context/AuthContext";

type Step = "form" | "verify" | "done";

export default function RegisterPage() {
  const { register, verify, resend } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("form");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<string>("smtp");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await register(email.trim(), name.trim(), password);
      setDelivery(res.delivery);
      setStep("verify");
      setResendCooldown(30);
      setInfo(
        res.delivery === "smtp"
          ? "Мы отправили 6-значный код на твой email."
          : "Тестовый режим: код выведен в логах backend.",
      );
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка регистрации");
    } finally {
      setBusy(false);
    }
  };

  const handleCodeChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...code];
      next[index] = "";
      setCode(next);
      return;
    }
    const chars = cleaned.split("").slice(0, 6 - index);
    const next = [...code];
    chars.forEach((c, i) => {
      if (index + i < 6) next[index + i] = c;
    });
    setCode(next);
    const target = Math.min(index + chars.length, 5);
    inputsRef.current[target]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) inputsRef.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < 5) inputsRef.current[index + 1]?.focus();
  };

  const submitCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const value = code.join("");
    if (value.length !== 6) {
      setError("Введи все 6 цифр");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await verify(email.trim(), value);
      setStep("done");
      setTimeout(() => navigate("/calculator", { replace: true }), 800);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError(e instanceof Error ? e.message : "Неверный код");
      }
      setCode(["", "", "", "", "", ""]);
      inputsRef.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  };

  const onResend = async () => {
    setError(null);
    setBusy(true);
    try {
      await resend(email.trim());
      setResendCooldown(30);
      setInfo("Код отправлен повторно.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить код");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-strong p-8 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-56 w-56 rounded-full bg-accent-violet/20 blur-3xl" />

        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <Step n={1} active={step === "form"} done={step !== "form"} label="Данные" />
          <span className="flex-1 h-px bg-white/10" />
          <Step n={2} active={step === "verify"} done={step === "done"} label="Подтверждение" />
          <span className="flex-1 h-px bg-white/10" />
          <Step n={3} active={step === "done"} done={false} label="Готово" />
        </div>

        <AnimatePresence mode="wait">
          {step === "form" && (
            <motion.form
              key="form"
              onSubmit={submitForm}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="mt-6 space-y-4"
            >
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  Создать аккаунт
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  На твой email придёт 6-значный код для подтверждения.
                </p>
              </div>
              <div>
                <label className="label">Имя</label>
                <input className="input" required minLength={1} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" />
              </div>
              <div>
                <label className="label">Пароль</label>
                <input className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Минимум 6 символов" />
              </div>
              {error && (
                <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-200 px-3 py-2 text-sm">
                  {error}
                </div>
              )}
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? "Отправляем код…" : "Получить код"}
              </button>
              <p className="text-sm text-slate-400 text-center">
                Уже есть аккаунт?{" "}
                <Link to="/login" className="text-accent-cyan hover:underline">
                  Войти
                </Link>
              </p>
            </motion.form>
          )}

          {step === "verify" && (
            <motion.form
              key="verify"
              onSubmit={submitCode}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="mt-6 space-y-5"
            >
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  Проверь почту
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Мы отправили код на <span className="text-slate-200">{email}</span>.
                  Код действителен 15 минут.
                </p>
                {delivery === "log" && (
                  <p className="mt-2 text-xs text-amber-300/80">
                    SMTP не настроен — посмотри код в логах backend (или в консоли).
                  </p>
                )}
              </div>

              <div className="flex justify-center gap-2">
                {code.map((c, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputsRef.current[i] = el;
                    }}
                    inputMode="numeric"
                    maxLength={1}
                    pattern="\d*"
                    value={c}
                    onChange={(e) => handleCodeChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    className="h-14 w-12 text-center text-2xl font-mono rounded-xl bg-ink-900/80 border border-white/10 outline-none focus:border-accent-violet/70 focus:ring-2 focus:ring-accent-violet/30 transition"
                  />
                ))}
              </div>

              {info && !error && (
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 px-3 py-2 text-sm text-center">
                  {info}
                </div>
              )}
              {error && (
                <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-200 px-3 py-2 text-sm text-center">
                  {error}
                </div>
              )}

              <button className="btn-primary w-full" disabled={busy}>
                {busy ? "Проверяем…" : "Подтвердить"}
              </button>

              <div className="flex items-center justify-between text-sm">
                <button type="button" onClick={() => setStep("form")} className="text-slate-400 hover:text-white">
                  ← Назад
                </button>
                <button type="button" onClick={onResend} disabled={resendCooldown > 0 || busy} className="text-accent-cyan hover:underline disabled:text-slate-500 disabled:no-underline">
                  {resendCooldown > 0 ? `Отправить снова (${resendCooldown})` : "Отправить снова"}
                </button>
              </div>
            </motion.form>
          )}

          {step === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-6 text-center py-8"
            >
              <div className="mx-auto h-16 w-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-3xl text-emerald-300">
                ✓
              </div>
              <h2 className="mt-4 text-2xl font-display font-semibold">Готово!</h2>
              <p className="mt-2 text-slate-400">Аккаунт подтверждён, открываем приложение…</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function Step({ n, active, done, label }: { n: number; active: boolean; done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium border transition-colors ${
          done
            ? "bg-accent-mint/20 border-accent-mint/40 text-accent-mint"
            : active
              ? "bg-accent-violet/20 border-accent-violet/50 text-white"
              : "bg-white/5 border-white/10 text-slate-400"
        }`}
      >
        {done ? "✓" : n}
      </span>
      <span className={active ? "text-white" : "text-slate-400"}>{label}</span>
    </div>
  );
}
