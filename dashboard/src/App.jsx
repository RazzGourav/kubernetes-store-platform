import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import StoreList from "./components/StoreList";
import CreateStoreForm from "./components/CreateStoreForm";
import LandingPage from "./components/LandingPage";
import { useTheme } from "./context/ThemeContext";
import { HiOutlineShoppingCart } from "react-icons/hi";
import "./App.css";

export default function App() {
  const { dark, setDark } = useTheme();
  const [showDashboard, setShowDashboard] = useState(false);

  return (
    <div className="min-h-screen font-sans text-gray-900 dark:text-gray-100 relative">
      {/* Animated Background */}
      <div className="bg-mesh" />
      <div className="bg-grid" />

      {/* Fixed Header */}
      <header className="header-glass fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-3">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => setShowDashboard(false)}
          >
            <div className="p-2 rounded-xl bg-gradient-to-br from-brand-500 to-purple-600 text-white shadow-lg shadow-brand-500/25">
              <HiOutlineShoppingCart className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">
              K8s<span className="gradient-text">Store</span>
            </span>
          </motion.div>

          {/* Navigation + Theme Toggle */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-4"
          >
            {showDashboard && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => setShowDashboard(false)}
                className="btn-ghost text-xs"
              >
                ← Home
              </motion.button>
            )}

            {/* Theme Toggle Switch */}
            <div
              onClick={() => setDark(!dark)}
              className={`theme-toggle ${dark ? 'theme-toggle-dark' : 'theme-toggle-light'}`}
              role="button"
              aria-label="Toggle theme"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setDark(!dark)}
            >
              <div className={`theme-toggle-knob ${dark ? 'theme-toggle-knob-dark' : 'theme-toggle-knob-light'}`}>
                {dark ? '🌙' : '☀️'}
              </div>
            </div>
          </motion.div>
        </div>
      </header>

      {/* Page Content */}
      <AnimatePresence mode="wait">
        {!showDashboard ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            <LandingPage onEnter={() => setShowDashboard(true)} />
          </motion.div>
        ) : (
          <motion.main
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-6xl mx-auto px-6 pt-24 pb-12 space-y-8"
          >
            {/* Dashboard Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Dashboard
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Manage and monitor your deployed stores
                </p>
              </div>
            </div>

            <CreateStoreForm />
            <StoreList />
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}
