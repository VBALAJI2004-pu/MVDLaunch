import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useIsMobile } from '../hooks/useIsMobile'
import {
  playCountdownAudio,
  startCountdownTension,
  stopCountdownTension,
} from '../utils/audioManager'

const NUMBERS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
const TICK_MS = 1000

export default function PremiumCountdown({ onComplete }) {
  const [index, setIndex] = useState(0)
  const [flash, setFlash] = useState(false)
  const isMobile = useIsMobile()
  const isMobileRef = useRef(isMobile)
  const doneRef = useRef(false)

  isMobileRef.current = isMobile

  const current = NUMBERS[index]
  const isFinal = current <= 3

  const triggerFlash = () => {
    setFlash(true)
    setTimeout(() => setFlash(false), isMobileRef.current ? 120 : 180)
  }

  useEffect(() => {
    playCountdownAudio(NUMBERS[0])
    startCountdownTension()
    triggerFlash()

    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev >= NUMBERS.length - 1) {
          clearInterval(timer)
          if (!doneRef.current) {
            doneRef.current = true
            stopCountdownTension()
            setTimeout(onComplete, 700)
          }
          return prev
        }
        const next = prev + 1
        playCountdownAudio(NUMBERS[next])
        triggerFlash()
        return next
      })
    }, TICK_MS)

    return () => {
      clearInterval(timer)
      stopCountdownTension()
    }
  }, [onComplete])

  return (
    <section className="gpu-layer relative flex h-full w-full items-center justify-center overflow-hidden bg-black">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060504] via-black to-black" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(212,175,55,0.12)_0%,transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(0,0,0,0.88)_100%)]" />

      <div
        className={`impact-flash pointer-events-none absolute inset-0 ${flash ? 'impact-flash-active' : ''}`}
        aria-hidden="true"
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          className="relative z-10 flex items-center justify-center"
          style={{ willChange: 'transform, opacity' }}
          initial={{ scale: isMobile ? 1.8 : 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: isMobile ? 1.15 : 1.25, opacity: 0 }}
          transition={{
            duration: isMobile ? 0.32 : 0.38,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {!isMobile && (
            <span
              className="countdown-ghost font-display pointer-events-none absolute select-none text-[clamp(5.5rem,42vw,16rem)] leading-none text-chrome-gold"
              aria-hidden="true"
            >
              {current}
            </span>
          )}

          <span
            className={`countdown-number font-display relative select-none text-[clamp(5.5rem,42vw,16rem)] leading-none text-chrome-gold ${isFinal ? 'countdown-number-final' : ''}`}
          >
            {current}
          </span>

          <motion.span
            className="pointer-events-none absolute rounded-full border border-gold/40"
            style={{
              width: isFinal ? '55vmin' : '45vmin',
              height: isFinal ? '55vmin' : '45vmin',
              willChange: 'transform, opacity',
            }}
            initial={{ scale: 0.5, opacity: isFinal ? 0.7 : 0.45 }}
            animate={{ scale: isFinal ? 1.6 : 1.35, opacity: 0 }}
            transition={{ duration: isMobile ? 0.45 : 0.55, ease: 'easeOut' }}
            aria-hidden="true"
          />
        </motion.div>
      </AnimatePresence>
    </section>
  )
}
