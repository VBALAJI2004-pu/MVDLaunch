import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState, useCallback } from 'react'
import SmokeLayer from './SmokeLayer'
import CountdownSparks from './CountdownSparks'
import {
  audioManager,
  playCountdownAudio,
  startCountdownAmbience,
  stopCountdownAmbience,
} from '../utils/audioManager'

const NUMBERS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]

export default function PremiumCountdown({ onComplete }) {
  const [index, setIndex] = useState(0)
  const [shake, setShake] = useState(false)
  const [sparkBurst, setSparkBurst] = useState(false)

  const current = NUMBERS[index]
  const isHeavy = current <= 3

  const triggerShake = useCallback(() => {
    setShake(true)
    setTimeout(() => setShake(false), 300)
  }, [])

  const triggerSparks = useCallback(() => {
    setSparkBurst(true)
    setTimeout(() => setSparkBurst(false), 100)
  }, [])

  useEffect(() => {
    startCountdownAmbience()
    playCountdownAudio(NUMBERS[0])
    triggerSparks()

    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev >= NUMBERS.length - 1) {
          clearInterval(timer)
          stopCountdownAmbience()
          setTimeout(onComplete, 900)
          return prev
        }
        const next = prev + 1
        playCountdownAudio(NUMBERS[next])
        triggerShake()
        triggerSparks()
        return next
      })
    }, 1000)

    return () => {
      clearInterval(timer)
      stopCountdownAmbience()
    }
  }, [onComplete, triggerShake, triggerSparks])

  return (
    <motion.section
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black"
      initial={{ opacity: 0 }}
      animate={{
        opacity: 1,
        x: shake ? [0, -4, 4, -3, 3, 0] : 0,
        y: shake ? [0, 2, -2, 1, -1, 0] : 0,
      }}
      exit={{ opacity: 0 }}
      transition={{ duration: shake ? 0.3 : 0.5 }}
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080604] via-black to-black" />
      <SmokeLayer intensity={1.2} />

      {/* Light streaks */}
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={`streak-${i}`}
          className="absolute h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent"
          style={{
            top: `${15 + i * 20}%`,
            width: '140%',
            left: '-20%',
            rotate: -8 + i * 5,
          }}
          animate={{ x: ['-10%', '10%'], opacity: [0.1, 0.35, 0.1] }}
          transition={{ duration: 3 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
        />
      ))}

      {/* Center glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(212,175,55,0.14)_0%,transparent_55%)]" />
      <motion.div
        className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-gold/25 via-gold/10 to-transparent"
        animate={{ opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(0,0,0,0.85)_100%)]" />

      {/* Floating particles */}
      {Array.from({ length: 16 }).map((_, i) => (
        <motion.div
          key={`p-${i}`}
          className="absolute rounded-full bg-gold/25"
          style={{
            width: 2 + (i % 3),
            height: 2 + (i % 3),
            left: `${(i * 17) % 100}%`,
            top: `${(i * 23) % 100}%`,
          }}
          animate={{ y: [0, -25, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 3 + (i % 4), repeat: Infinity, delay: i * 0.2 }}
        />
      ))}

      <CountdownSparks burst={sparkBurst || isHeavy} />

      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          className="relative z-10 flex items-center justify-center"
          initial={{ scale: 2.5, opacity: 0, filter: 'blur(12px)' }}
          animate={{
            scale: [2.5, 0.85, 1.08, 1],
            opacity: [0, 1, 1, 0.85],
            filter: ['blur(12px)', 'blur(2px)', 'blur(0px)', 'blur(0px)'],
          }}
          exit={{ scale: 1.5, opacity: 0, filter: 'blur(8px)' }}
          transition={{
            duration: 0.9,
            times: [0, 0.35, 0.6, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <span
            className="font-display select-none text-[clamp(6rem,38vw,15rem)] leading-none text-chrome-gold"
            style={{
              textShadow: isHeavy
                ? '0 0 80px rgba(212,175,55,0.8), 0 0 160px rgba(212,175,55,0.4), 0 2px 0 rgba(255,255,255,0.3)'
                : '0 0 50px rgba(212,175,55,0.6), 0 0 100px rgba(212,175,55,0.3), 0 2px 0 rgba(255,255,255,0.2)',
            }}
          >
            {current}
          </span>

          {/* Impact ring */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ scale: 0.4, opacity: 0.9 }}
            animate={{ scale: isHeavy ? 3 : 2.2, opacity: 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
          >
            <div
              className={`rounded-full border-2 ${isHeavy ? 'border-gold/60' : 'border-gold/35'}`}
              style={{ width: '30vmin', height: '30vmin' }}
            />
          </motion.div>

          {/* Dissolve particles */}
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-gold/50"
                animate={{
                  x: (Math.random() - 0.5) * 200,
                  y: (Math.random() - 0.5) * 200,
                  opacity: [0.8, 0],
                }}
                transition={{ duration: 0.6, delay: i * 0.03 }}
              />
            ))}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </motion.section>
  )
}
