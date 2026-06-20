import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { audioManager } from '../utils/audioManager'

function Particle({ style }) {
  return (
    <motion.div
      className="absolute rounded-full bg-gold/35"
      style={style}
      animate={{
        y: [0, -35, 0],
        opacity: [0.15, 0.65, 0.15],
        scale: [1, 1.3, 1],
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
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        width: 2 + Math.random() * 4,
        height: 2 + Math.random() * 4,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        duration: 3 + Math.random() * 5,
        delay: Math.random() * 3,
      })),
    [],
  )

  const handleReveal = async () => {
    await audioManager.unlock()
    audioManager.play('boom')
    onReveal()
  }

  return (
    <motion.section
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6 }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black via-[#0a0804] to-black" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_28%,rgba(212,175,55,0.2)_0%,transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_85%,rgba(212,175,55,0.07)_0%,transparent_40%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_75%,rgba(212,175,55,0.05)_0%,transparent_35%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(0,0,0,0.75)_100%)]" />

      {/* Moving light streaks */}
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={`streak-${i}`}
          className="absolute h-px bg-gradient-to-r from-transparent via-gold/25 to-transparent"
          style={{
            top: `${12 + i * 18}%`,
            width: '160%',
            left: '-30%',
            rotate: -6 + i * 3,
          }}
          animate={{
            x: ['-8%', '8%'],
            opacity: [0.08, 0.3, 0.08],
          }}
          transition={{
            duration: 4 + i * 0.8,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.6,
          }}
        />
      ))}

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
          className="mt-2 h-px w-28 bg-gradient-to-r from-transparent via-gold to-transparent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        />

        <motion.p
          className="mt-6 max-w-xs text-xs font-semibold uppercase tracking-[0.35em] text-white/45"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          Global Motor Cycle Day
        </motion.p>

        <motion.button
          type="button"
          onClick={handleReveal}
          className="btn-gold-glow mt-12 rounded-full bg-gold px-14 py-4 text-sm font-extrabold uppercase tracking-[0.3em] text-black transition-colors hover:bg-gold-light active:scale-95"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          Reveal
        </motion.button>
      </motion.div>

      <motion.div
        className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      />
    </motion.section>
  )
}
