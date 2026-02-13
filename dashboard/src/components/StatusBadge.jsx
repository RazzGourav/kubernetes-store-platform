import { HiOutlineCheckCircle, HiOutlineClock, HiOutlineExclamationCircle, HiOutlineRefresh } from "react-icons/hi";

const statusConfig = {
  READY: {
    icon: <HiOutlineCheckCircle className="w-3.5 h-3.5" />,
    bg: "bg-emerald-100 dark:bg-emerald-950/40",
    text: "text-emerald-700 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-800/50",
    dot: "bg-emerald-500",
  },
  PROVISIONING: {
    icon: <HiOutlineClock className="w-3.5 h-3.5 animate-spin-slow" />,
    bg: "bg-amber-100 dark:bg-amber-950/40",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-800/50",
    dot: "bg-amber-500",
    pulse: true,
  },
  DELETING: {
    icon: <HiOutlineRefresh className="w-3.5 h-3.5 animate-spin" />,
    bg: "bg-red-100 dark:bg-red-950/40",
    text: "text-red-700 dark:text-red-400",
    border: "border-red-200 dark:border-red-800/50",
    dot: "bg-red-500",
    pulse: true,
  },
  ERROR: {
    icon: <HiOutlineExclamationCircle className="w-3.5 h-3.5" />,
    bg: "bg-red-100 dark:bg-red-950/40",
    text: "text-red-700 dark:text-red-400",
    border: "border-red-200 dark:border-red-800/50",
    dot: "bg-red-500",
  },
};

const defaultConfig = {
  icon: <HiOutlineClock className="w-3.5 h-3.5" />,
  bg: "bg-gray-100 dark:bg-gray-800/40",
  text: "text-gray-700 dark:text-gray-400",
  border: "border-gray-200 dark:border-gray-700/50",
  dot: "bg-gray-500",
};

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || defaultConfig;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
        border ${config.bg} ${config.text} ${config.border} transition-all duration-300`}
    >
      {/* Animated dot */}
      <span className="relative flex h-2 w-2">
        {config.pulse && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${config.dot} opacity-75`} />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot}`} />
      </span>
      {config.icon}
      {status}
    </span>
  );
}
