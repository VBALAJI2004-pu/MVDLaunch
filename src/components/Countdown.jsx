import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'

const NUMBERS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]

export default function Countdown({ onComplete }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev >= NUMBERS.length - 1) {
          clearInterval(timer)
          setTimeout(onComplete, 900)
          return prev
        }
        return prev + 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [onComplete])

  const current = NUMBERS[index]

  return (
    <motion.section
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Cinematic light beams */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute left-1/2 top-0 h-full w-1 -translate-x-1/2 bg-gradient-to-b from-gold/30 via-gold/10 to-transparent"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
        <motion.div
          className="absolute left-1/4 top-0 h-full w-px bg-gradient-to-b from-gold/15 to-transparent"
          animate={{ opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
        />
        <motion.div
          className="absolute right-1/4 top-0 h-full w-px bg-gradient-to-b from-gold/15 to-transparent"
          animate={{ opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 3, repeat: Infinity, delay: 1 }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(212,175,55,0.12)_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.8)_100%)]" />
      </div>

      {/* Sound placeholder — wire up audio file when ready */}
      {/* <audio ref={audioRef} src="/assets/countdown-tick.mp3" preload="auto" /> */}

      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          className="relative z-10 flex items-center justify-center"
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{
            scale: [0.3, 1.15, 1],
            opacity: [0, 1, 1, 0.8],
          }}
          exit={{ scale: 1.4, opacity: 0 }}
          transition={{
            duration: 0.85,
            times: [0, 0.4, 0.7, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <span
            className="font-display text-[clamp(6rem,35vw,14rem)] leading-none text-gradient-gold gold-glow select-none"
            style={{
              textShadow: '0 0 60px rgba(212,175,55,0.6), 0 0 120px rgba(212,175,55,0.3)',
            }}
          >
            {current}
          </span>

          {/* Impact ring */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ scale: 0.5, opacity: 0.8 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <div className="h-32 w-32 rounded-full border border-gold/40 sm:h-48 sm:w-48" />
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </motion.section>
  )
}
