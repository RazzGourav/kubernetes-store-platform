import { motion } from "framer-motion";
import { HiOutlineTrash, HiOutlineGlobe, HiOutlineServer, HiOutlineTag } from "react-icons/hi";
import StatusBadge from "./StatusBadge";
import { Link } from "react-router-dom";


export default function StoreCard({ store, onDelete }) {
  const isBusy = store.status === "PROVISIONING" || store.status === "DELETING";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      whileHover={{ y: -4, transition: { duration: 0.3 } }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card-hover group"
    >
      <div className="p-5 sm:p-6">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-brand-500 to-purple-600 text-white
              shadow-lg shadow-brand-500/20 group-hover:shadow-brand-500/40 group-hover:scale-110
              transition-all duration-300 flex-shrink-0">
              <HiOutlineServer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">
                {store.name}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Store #{store.id}
              </p>
            </div>
          </div>
          <StatusBadge status={store.status} />
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <HiOutlineTag className="w-4 h-4 text-gray-400 dark:text-gray-500 flex-shrink-0" />
            <span className="truncate">{store.type}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <HiOutlineServer className="w-4 h-4 text-gray-400 dark:text-gray-500 flex-shrink-0" />
            <span className="truncate font-mono text-xs">{store.namespace}</span>
          </div>
        </div>

        {/* Domain Link */}
        {store.status === "READY" && store.domain && (
          <a
            href={`http://${store.domain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 mb-5 px-3 py-2 rounded-xl text-sm font-medium
              text-brand-600 dark:text-brand-400
              bg-brand-50 dark:bg-brand-950/30
              border border-brand-200 dark:border-brand-800/30
              hover:bg-brand-100 dark:hover:bg-brand-950/50
              hover:shadow-md hover:shadow-brand-500/10
              transition-all duration-300 group/link"
          >
            <HiOutlineGlobe className="w-4 h-4 group-hover/link:animate-bounce-gentle" />
            <span className="truncate">{store.domain}</span>
            <span className="ml-auto text-xs opacity-0 group-hover/link:opacity-100 transition-opacity">
              ↗
            </span>
          </a>
        )}

        {/* Delete Button */}
        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-white/5">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="btn-danger"
            disabled={isBusy}
            onClick={() => {
              if (confirm("Delete this store?")) {
                onDelete(store.id);
              }
            }}
          >
            <HiOutlineTrash className="w-4 h-4" />
            {isBusy ? "Processing..." : "Delete"}
          </motion.button>
        </div>
      </div>

      {/* Hover glow accent line at top */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-brand-500 to-transparent
        opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    </motion.div>
  );
}
