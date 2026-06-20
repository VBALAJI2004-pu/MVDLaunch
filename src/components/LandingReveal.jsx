import { motion } from 'framer-motion'
import { useMemo } from 'react'

function Particle({ style }) {
  return (
    <motion.div
      className="absolute rounded-full bg-gold/30"
      style={style}
      animate={{
        y: [0, -30, 0],
        opacity: [0.2, 0.6, 0.2],
        scale: [1, 1.2, 1],
      }}
      transition={{
        duration: style.duration,
        repeat: Infinity,
        ease: 'easeInOut',
        delay: style.delay,
      }}
    />
  )
}

export default function LandingReveal({ onReveal }) {
  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        width: 2 + Math.random() * 3,
        height: 2 + Math.random() * 3,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        duration: 3 + Math.random() * 4,
        delay: Math.random() * 3,
      })),
    [],
  )

  return (
    <motion.section
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.6 }}
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-[#0a0804] to-black" />

      {/* Gold accent lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(212,175,55,0.18)_0%,transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(212,175,55,0.08)_0%,transparent_40%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_70%,rgba(212,175,55,0.06)_0%,transparent_35%)]" />

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.7)_100%)]" />

      {/* Particles */}
      {particles.map((p) => (
        <Particle
          key={p.id}
          style={{
            width: p.width,
            height: p.height,
            left: p.left,
            top: p.top,
            duration: p.duration,
            delay: p.delay,
          }}
        />
      ))}

      {/* Content */}
      <motion.div
        className="relative z-10 flex flex-col items-center px-6 text-center"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
      >
        <motion.h1
          className="font-display text-[clamp(4rem,18vw,9rem)] leading-[0.9] tracking-[0.04em] text-gradient-gold gold-glow"
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          MVD 2026
        </motion.h1>

        <motion.div
          className="mt-2 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        />

        <motion.p
          className="mt-6 max-w-xs text-xs font-semibold uppercase tracking-[0.35em] text-white/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          Global Motor Cycle Day
        </motion.p>

        <motion.button
          type="button"
          onClick={onReveal}
          className="btn-gold-glow mt-12 rounded-full bg-gold px-12 py-4 text-sm font-extrabold uppercase tracking-[0.3em] text-black transition-colors hover:bg-gold-light active:scale-95"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.96 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          Reveal
        </motion.button>
      </motion.div>

      {/* Bottom accent line */}
      <motion.div
        className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      />
    </motion.section>
  )
}
