import { useState } from "react";
import { motion } from "framer-motion";
import { HiOutlinePlus, HiOutlineSparkles } from "react-icons/hi";
import { createStore } from "../api/stores";

export default function CreateStoreForm() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    await createStore({ name, type: "woocommerce" });
    setName("");
    setLoading(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="glass-card p-6 sm:p-8">
        {/* Section Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20">
            <HiOutlinePlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Create New Store
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Deploy a WooCommerce store on Kubernetes
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Enter store name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              required
              className="input-field"
            />
            {/* Animated border glow on focus */}
            <motion.div
              animate={{
                opacity: focused ? 1 : 0,
                scaleX: focused ? 1 : 0,
              }}
              transition={{ duration: 0.3 }}
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-500 via-purple-500 to-brand-500 rounded-full origin-center"
            />
          </div>

          <motion.button
            type="submit"
            disabled={loading || !name.trim()}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="btn-gradient whitespace-nowrap"
          >
            {loading ? (
              <>
                <div className="loading-spinner" />
                <span>Creating...</span>
              </>
            ) : (
              <>
                <HiOutlineSparkles className="w-4 h-4" />
                <span>Deploy Store</span>
              </>
            )}
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}
