import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, type RatesResponse } from "../api";

const FEATURES = [
  {
    icon: "∑",
    title: "Умный калькулятор",
    desc: "Тригонометрия, логарифмы, степени, дроби. Парсинг как в учебнике: 2sin(π/4) + log(100).",
    color: "from-accent-violet to-fuchsia-500",
  },
  {
    icon: "✦",
    title: "Переводчик",
    desc: "30+ языков. Авто-определение исходного языка. Бесплатный API без ключей.",
    color: "from-fuchsia-500 to-accent-pink",
  },
  {
    icon: "△",
    title: "Решатель задач",
    desc: "Алгебра: уравнения, упрощение, производные, интегралы. Геометрия: треугольники, круги, прямоугольники.",
    color: "from-accent-cyan to-emerald-400",
  },
  {
    icon: "₿",
    title: "Курсы валют + BTC",
    desc: "USD, EUR, UAH, RUB, GBP, PLN, KZT, BYN и Bitcoin. Обновление каждую минуту.",
    color: "from-amber-400 to-rose-500",
  },
];

export default function LandingPage() {
  const [btc, setBtc] = useState<number | null>(null);
  const [usdUah, setUsdUah] = useState<number | null>(null);

  useEffect(() => {
    let stop = false;
    api<RatesResponse>("/api/rates?base=USD")
      .then((data) => {
        if (stop) return;
        setBtc(data.btc_usd);
        setUsdUah(data.rates.UAH ?? null);
      })
      .catch(() => undefined);
    return () => {
      stop = true;
    };
  }, []);

  return (
    <div>
      <section className="relative pt-6 pb-20">
        <div className="absolute inset-0 -z-10 bg-aurora opacity-80" />
        <div className="text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="chip mx-auto mb-6"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent-mint animate-pulse" />
            Реальные курсы · реальные коды на email
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="font-display text-5xl sm:text-6xl md:text-7xl font-semibold leading-[1.05] tracking-tight"
          >
            Все умные инструменты <br />
            в <span className="gradient-text">одном месте</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="mt-6 text-lg text-slate-300/90 max-w-2xl mx-auto"
          >
            Калькулятор, переводчик, решатель задач по алгебре и геометрии,
            и курсы валют + Bitcoin в реальном времени. С регистрацией по
            email — и никаких выдуманных аккаунтов.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link to="/register" className="btn-primary">
              Создать аккаунт
              <span aria-hidden>→</span>
            </Link>
            <Link to="/calculator" className="btn-ghost">
              Попробовать без входа
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-10 inline-flex items-center gap-3 chip"
          >
            <span>BTC ≈ {btc ? `$${btc.toLocaleString()}` : "…"}</span>
            <span className="opacity-30">·</span>
            <span>USD/UAH ≈ {usdUah ? usdUah.toFixed(2) : "…"}</span>
          </motion.div>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            className="glass p-6 card-hover"
          >
            <div
              className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color} text-2xl text-white shadow-glow`}
            >
              {f.icon}
            </div>
            <h3 className="font-display text-xl font-semibold tracking-tight">
              {f.title}
            </h3>
            <p className="mt-2 text-sm text-slate-300/80 leading-relaxed">
              {f.desc}
            </p>
          </motion.div>
        ))}
      </section>

      <section className="mt-20 grid lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="glass-strong p-8"
        >
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            Безопасный вход — <span className="gradient-text">без выдуманных аккаунтов</span>
          </h2>
          <p className="mt-3 text-slate-300/80">
            Регистрация требует подтверждения через 6-значный код, который
            приходит на твой настоящий email. Без подтверждения войти
            невозможно — это исключает фейковые регистрации.
          </p>
          <ul className="mt-6 space-y-3 text-slate-300">
            <li className="flex items-start gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-accent-mint" />
              Bcrypt + JWT, токен живёт 7 дней
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-accent-cyan" />
              Код действует 15 минут, можно перезапросить
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-accent-violet" />
              Письмо приходит с оформлением и градиентами
            </li>
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 10 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="glass-strong p-8 relative overflow-hidden"
        >
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent-violet/30 blur-3xl animate-float" />
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            Курсы валют и <span className="gradient-text">Bitcoin</span>
          </h2>
          <p className="mt-3 text-slate-300/80">
            Подтягиваем котировки с Frankfurter (ECB) и open.er-api,
            а Bitcoin — напрямую с CoinGecko. Обновление каждую минуту.
          </p>
          <Link to="/rates" className="btn-primary mt-6">
            Открыть курсы
          </Link>
        </motion.div>
      </section>
    </div>
  );
}
