import { motion } from "framer-motion";
import { HiOutlineShoppingCart, HiOutlineServer, HiOutlineChartBar, HiOutlineShieldCheck, HiOutlineLightningBolt, HiOutlineGlobe } from "react-icons/hi";

const features = [
  {
    icon: <HiOutlineShoppingCart className="w-7 h-7" />,
    title: "One-Click Deploy",
    desc: "Launch a fully configured WooCommerce store with a single click. No infrastructure expertise needed.",
    color: "from-brand-500 to-purple-500",
  },
  {
    icon: <HiOutlineServer className="w-7 h-7" />,
    title: "Kubernetes Native",
    desc: "Each store runs in its own isolated namespace with dedicated resources, auto-scaling, and self-healing.",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: <HiOutlineChartBar className="w-7 h-7" />,
    title: "Real-Time Monitoring",
    desc: "Track provisioning status, health checks, and resource usage in a beautiful real-time dashboard.",
    color: "from-cyan-500 to-blue-500",
  },
  {
    icon: <HiOutlineShieldCheck className="w-7 h-7" />,
    title: "Secure by Default",
    desc: "RBAC policies, network isolation, and encrypted secrets protect every store out of the box.",
    color: "from-emerald-500 to-teal-500",
  },
  {
    icon: <HiOutlineLightningBolt className="w-7 h-7" />,
    title: "Blazing Fast",
    desc: "Optimized Helm charts and pre-configured caching deliver lightning-fast store performance.",
    color: "from-amber-500 to-orange-500",
  },
  {
    icon: <HiOutlineGlobe className="w-7 h-7" />,
    title: "Custom Domains",
    desc: "Automatic ingress configuration and DNS management for each store with SSL certificates.",
    color: "from-rose-500 to-red-500",
  },
];

const stats = [
  { value: "99.9%", label: "Uptime SLA" },
  { value: "<30s", label: "Deploy Time" },
  { value: "∞", label: "Scalability" },
  { value: "24/7", label: "Self-Healing" },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

export default function LandingPage({ onEnter }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Animated Background Orbs */}
      <div className="hero-bg">
        <div className="hero-orb hero-orb-1" />
        <div className="hero-orb hero-orb-2" />
        <div className="hero-orb hero-orb-3" />
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDuration: `${8 + Math.random() * 12}s`,
              animationDelay: `${Math.random() * 10}s`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
              opacity: 0.2 + Math.random() * 0.3,
            }}
          />
        ))}
      </div>

      {/* Hero Section */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-4xl mx-auto"
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full text-xs font-medium
              bg-brand-100 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300
              border border-brand-200 dark:border-brand-800/50"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500" />
            </span>
            Powered by Kubernetes
          </motion.div>

          {/* Title */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.1] mb-6">
            <span className="text-gray-900 dark:text-white">Deploy Stores</span>
            <br />
            <span className="gradient-text">at Lightning Speed</span>
          </h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed text-balance"
          >
            The ultimate platform for deploying, managing, and scaling
            e-commerce stores on Kubernetes. From zero to live store in seconds.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button onClick={onEnter} className="btn-gradient text-base px-8 py-4 rounded-2xl">
              <HiOutlineLightningBolt className="w-5 h-5" />
              Launch Dashboard
            </button>
            <a
              href="https://kubernetes.io"
              target="_blank"
              rel="noopener"
              className="btn-ghost text-base px-8 py-4 rounded-2xl border border-gray-200 dark:border-white/10"
            >
              Learn More →
            </a>
          </motion.div>
        </motion.div>

        {/* Stats Bar */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto w-full"
        >
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              variants={itemVariants}
              className="glass-card px-6 py-5 text-center"
            >
              <p className="text-3xl font-bold gradient-text">{stat.value}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="mt-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto w-full"
        >
          {features.map((feature, i) => (
            <motion.div
              key={i}
              variants={itemVariants}
              whileHover={{ y: -6, transition: { duration: 0.3 } }}
              className="feature-card glass-card-hover p-6 group cursor-default"
            >
              <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.color} text-white mb-4
                shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300`}>
                {feature.icon}
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {feature.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mt-24 text-center"
        >
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
            Ready to deploy your first store?
          </p>
          <button onClick={onEnter} className="btn-gradient px-10 py-4 rounded-2xl text-base">
            Get Started — It&apos;s Free
          </button>
        </motion.div>

        {/* Footer spacer */}
        <div className="h-16" />
      </div>
    </div>
  );
}
