import { motion, AnimatePresence } from "framer-motion";
import { useState, type ReactNode } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/calculator", label: "Калькулятор", icon: "∑" },
  { to: "/translator", label: "Переводчик", icon: "✦" },
  { to: "/solver", label: "Решатель", icon: "△" },
  { to: "/rates", label: "Курсы", icon: "₿" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-ink-950/60 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-violet to-accent-cyan text-white font-display font-bold shadow-glow">
              ST
              <span className="absolute inset-0 rounded-xl animate-pulseRing" />
            </span>
            <span className="font-display font-semibold text-lg tracking-tight">
              <span className="gradient-text">Smart</span> Tools
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative px-4 py-2 rounded-xl text-sm transition-colors ${
                    isActive ? "text-white" : "text-slate-300 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <span className="relative z-10 flex items-center gap-2">
                    <span className="opacity-70">{item.icon}</span>
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 -z-10 rounded-xl bg-white/10 border border-white/15"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <div className="text-right">
                  <div className="text-sm font-medium leading-tight">{user.name}</div>
                  <div className="text-xs text-slate-400 leading-tight">{user.email}</div>
                </div>
                <button onClick={logout} className="btn-ghost text-sm">
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-sm">
                  Войти
                </Link>
                <Link to="/register" className="btn-primary text-sm">
                  Регистрация
                </Link>
              </>
            )}
          </div>

          <button
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10"
            aria-label="Меню"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="block w-5 h-0.5 bg-white relative before:content-[''] before:block before:w-5 before:h-0.5 before:bg-white before:absolute before:-translate-y-1.5 after:content-[''] after:block after:w-5 after:h-0.5 after:bg-white after:absolute after:translate-y-1.5"></span>
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-white/10 bg-ink-900/90"
            >
              <div className="px-4 py-3 flex flex-col gap-1">
                {NAV.map((i) => (
                  <NavLink
                    key={i.to}
                    to={i.to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-lg text-sm ${
                        isActive ? "bg-white/10 text-white" : "text-slate-300"
                      }`
                    }
                  >
                    <span className="mr-2 opacity-70">{i.icon}</span>
                    {i.label}
                  </NavLink>
                ))}
                <div className="border-t border-white/10 my-2" />
                {user ? (
                  <button onClick={() => { setOpen(false); logout(); }} className="btn-ghost text-sm justify-start">
                    Выйти ({user.email})
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <Link onClick={() => setOpen(false)} to="/login" className="btn-ghost text-sm flex-1">
                      Войти
                    </Link>
                    <Link onClick={() => setOpen(false)} to="/register" className="btn-primary text-sm flex-1">
                      Регистрация
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/10 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 text-sm text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <p>
            © {new Date().getFullYear()} Smart Tools. Сделано с ❤ для умной работы.
          </p>
          <p className="text-xs">
            Курсы: Frankfurter / open.er-api · BTC: CoinGecko · Перевод: MyMemory
          </p>
        </div>
      </footer>
    </div>
  );
}
