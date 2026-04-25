import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from ?? "/calculator", { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setError("Email не подтверждён. Сначала подтверди код.");
      } else {
        setError(e instanceof Error ? e.message : "Ошибка входа");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong p-8"
      >
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          С возвращением
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Войди в свой Smart Tools аккаунт.
        </p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
            />
          </div>
          <div>
            <label className="label">Пароль</label>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
            />
          </div>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-200 px-3 py-2 text-sm"
            >
              {error}
            </motion.div>
          )}
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? "Вход…" : "Войти"}
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-400 text-center">
          Нет аккаунта?{" "}
          <Link to="/register" className="text-accent-cyan hover:underline">
            Зарегистрироваться
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
