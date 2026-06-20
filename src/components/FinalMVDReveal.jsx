import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

export default function FinalMVDReveal() {
  const [showCaption, setShowCaption] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setShowCaption(true), 1400)
    return () => clearTimeout(timer)
  }, [])

  return (
    <motion.section
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      {/* Luxury backdrop */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0804] via-black to-black" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(212,175,55,0.15)_0%,transparent_55%)]" />
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(212,175,55,0.08)_0%,transparent_50%)]"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.85)_100%)]" />

      {/* Logo */}
      <motion.div
        className="relative z-10 flex flex-col items-center px-6"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.img
            src="/assets/mvd-logo.png"
            alt="MVD 2026 — Global Motor Cycle Day"
            className="gold-glow w-[min(85vw,420px)] max-w-full object-contain"
            style={{ aspectRatio: 'auto' }}
            draggable={false}
            initial={{ filter: 'drop-shadow(0 0 0px rgba(212,175,55,0))' }}
            animate={{
              filter: [
                'drop-shadow(0 0 20px rgba(212,175,55,0.4)) drop-shadow(0 0 40px rgba(212,175,55,0.2))',
                'drop-shadow(0 0 35px rgba(212,175,55,0.6)) drop-shadow(0 0 70px rgba(212,175,55,0.3))',
                'drop-shadow(0 0 20px rgba(212,175,55,0.4)) drop-shadow(0 0 40px rgba(212,175,55,0.2))',
              ],
            }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>

      {/* Caption */}
      {showCaption && (
        <motion.div
          className="absolute bottom-[12%] left-0 right-0 z-20 flex justify-center px-6 sm:bottom-[15%]"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.h2
            className="text-center font-display text-[clamp(1.8rem,8vw,3.5rem)] leading-tight tracking-[0.06em] text-gradient-gold"
            style={{
              textShadow:
                '0 0 30px rgba(212,175,55,0.5), 0 0 60px rgba(212,175,55,0.25)',
            }}
            animate={{ scale: [1, 1.03, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          >
            Moto Vibe Day 2026
          </motion.h2>
        </motion.div>
      )}
    </motion.section>
  )
}
