import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiOutlineServer, HiOutlineCube } from "react-icons/hi";
import { fetchStores, deleteStore } from "../api/stores";
import StoreCard from "./StoreCard";
import Metrics from "./Metrics";

export default function StoreList() {
  const [stores, setStores] = useState([]);

  async function loadStores() {
    const data = await fetchStores();
    setStores(data);
  }

  async function handleDelete(id) {
    await deleteStore(id);
    loadStores();
  }

  useEffect(() => {
    loadStores();
    const interval = setInterval(loadStores, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-lg shadow-blue-500/20">
            <HiOutlineServer className="w-5 h-5" />
          </div>
          <div>
            <h2 className="section-title text-xl">Active Stores</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {stores.length} store{stores.length !== 1 ? 's' : ''} deployed
            </p>
          </div>
        </div>

        {/* Live indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full
          bg-emerald-50 dark:bg-emerald-950/30
          border border-emerald-200 dark:border-emerald-800/30">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Live</span>
        </div>
      </div>

      {/* Store Grid */}
      {stores.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {stores.map((store) => (
              <StoreCard
                key={store.id}
                store={store}
                onDelete={handleDelete}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        /* Empty State */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="glass-card p-12 text-center"
        >
          <div className="inline-flex p-4 rounded-2xl bg-gray-100 dark:bg-white/5 mb-4">
            <HiOutlineCube className="w-10 h-10 text-gray-400 dark:text-gray-500 animate-bounce-gentle" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No stores yet
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
            Create your first store above and it will appear here with real-time status updates.
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}
