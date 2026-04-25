import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CalculatorPage from "./pages/CalculatorPage";
import TranslatorPage from "./pages/TranslatorPage";
import SolverPage from "./pages/SolverPage";
import RatesPage from "./pages/RatesPage";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/calculator" element={<CalculatorPage />} />
        <Route path="/translator" element={<TranslatorPage />} />
        <Route path="/rates" element={<RatesPage />} />
        <Route
          path="/solver"
          element={
            <ProtectedRoute>
              <SolverPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

function NotFound() {
  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center text-center">
      <h1 className="font-display text-6xl font-semibold gradient-text">404</h1>
      <p className="mt-3 text-slate-400">Такой страницы нет.</p>
    </div>
  );
}
