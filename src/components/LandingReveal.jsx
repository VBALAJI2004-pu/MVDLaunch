import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { useIsMobile } from '../hooks/useIsMobile'
import { audioManager, startEventBgm } from '../utils/audioManager'

function Particle({ style }) {
  return (
    <motion.div
      className="gpu-layer absolute rounded-full bg-gold/30"
      style={style}
      animate={{ opacity: [0.15, 0.5, 0.15] }}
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
  const isMobile = useIsMobile()
  const particleCount = isMobile ? 8 : 16

  const particles = useMemo(
    () =>
      Array.from({ length: particleCount }, (_, i) => ({
        id: i,
        width: 2 + (i % 3),
        height: 2 + (i % 3),
        left: `${(i * 13 + 7) % 100}%`,
        top: `${(i * 19 + 11) % 100}%`,
        duration: 3 + (i % 4),
        delay: i * 0.3,
      })),
    [particleCount],
  )

  const handleReveal = async () => {
    await audioManager.unlock()
    audioManager.play('boom', { forceSynth: true })
    startEventBgm()
    onReveal()
  }

  return (
    <motion.section
      className="gpu-layer relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black via-[#0a0804] to-black" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_28%,rgba(212,175,55,0.18)_0%,transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(0,0,0,0.75)_100%)]" />

      {/* Static light streaks — CSS only, no JS animation */}
      <div className="light-streak light-streak-1 pointer-events-none absolute" />
      <div className="light-streak light-streak-2 pointer-events-none absolute" />
      {!isMobile && <div className="light-streak light-streak-3 pointer-events-none absolute" />}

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
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.15 }}
      >
        <h1 className="font-display text-[clamp(3.5rem,18vw,9rem)] leading-[0.9] tracking-[0.04em] text-gradient-gold gold-glow">
          MVD 2026
        </h1>

        <div className="mt-2 h-px w-28 bg-gradient-to-r from-transparent via-gold to-transparent" />

        <p className="mt-6 max-w-xs text-[10px] font-semibold uppercase tracking-[0.35em] text-white/45 sm:text-xs">
          Global Motor Cycle Day
        </p>

        <motion.button
          type="button"
          onClick={handleReveal}
          className="btn-gold-glow mt-10 rounded-full bg-gold px-12 py-4 text-xs font-extrabold uppercase tracking-[0.3em] text-black sm:mt-12 sm:px-14 sm:text-sm"
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.94 }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.45 }}
        >
          Reveal
        </motion.button>
      </motion.div>
    </motion.section>
  )
}
