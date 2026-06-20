import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { audioManager } from '../utils/audioManager'

const PAUSE_MS = 700
const OPEN_DURATION = 1.4
const HOLD_MS = 2000

export default function DoorReveal({ onComplete }) {
  const [phase, setPhase] = useState('closed') // closed | opening | open

  useEffect(() => {
    const pauseTimer = setTimeout(() => {
      setPhase('opening')
      audioManager.play('whoosh')
    }, PAUSE_MS)

    return () => clearTimeout(pauseTimer)
  }, [])

  useEffect(() => {
    if (phase !== 'opening') return
    audioManager.play('ambience', { loop: true, fadeIn: 800, volume: 0.15 })

    const openTimer = setTimeout(() => {
      setPhase('open')
      audioManager.play('bass-impact')
    }, OPEN_DURATION * 1000)

    return () => clearTimeout(openTimer)
  }, [phase])

  useEffect(() => {
    if (phase !== 'open') return

    audioManager.fadeOut('ambience', 600)

    const holdTimer = setTimeout(onComplete, HOLD_MS)
    return () => clearTimeout(holdTimer)
  }, [phase, onComplete])

  const isOpening = phase === 'opening' || phase === 'open'
  const lightIntensity = phase === 'open' ? 1 : phase === 'opening' ? 0.6 : 0

  return (
    <motion.section
      className="relative h-full w-full overflow-hidden bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Golden center light — revealed as doors open */}
      <motion.div
        className="absolute inset-0 z-0 flex items-center justify-center"
        animate={{ opacity: lightIntensity }}
        transition={{ duration: OPEN_DURATION, ease: 'easeOut' }}
      >
        <motion.div
          className="absolute h-full w-32 bg-gradient-to-r from-transparent via-gold/40 to-transparent sm:w-48"
          animate={{ scaleX: isOpening ? [1, 3, 4] : 1, opacity: [0.3, 0.8, 0.6] }}
          transition={{ duration: OPEN_DURATION, ease: 'easeOut' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,220,100,0.35)_0%,rgba(212,175,55,0.15)_25%,transparent_60%)]" />
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,240,180,0.2)_0%,transparent_40%)]"
          animate={{ scale: isOpening ? [0.5, 1.5, 2] : 0.5, opacity: isOpening ? [0, 1, 0.7] : 0 }}
          transition={{ duration: OPEN_DURATION + 0.3, ease: 'easeOut' }}
        />
      </motion.div>

      {/* Left door — starts closed at x=0, opens to x=-50vw */}
      <motion.div
        className="absolute left-0 top-0 z-20 flex h-full w-1/2 items-center justify-end bg-black"
        initial={{ x: 0 }}
        animate={{ x: isOpening ? '-50vw' : 0 }}
        transition={{ duration: OPEN_DURATION, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="font-display pr-[0.06em] text-[clamp(3.5rem,16vw,8rem)] leading-none tracking-tight text-gold">
          BUC
        </span>
        {/* Door edge highlight */}
        <div className="absolute right-0 top-0 h-full w-px bg-gold/20" />
      </motion.div>

      {/* Right door — starts closed at x=0, opens to x=+50vw */}
      <motion.div
        className="absolute right-0 top-0 z-20 flex h-full w-1/2 items-center justify-start bg-gold"
        initial={{ x: 0 }}
        animate={{ x: isOpening ? '50vw' : 0 }}
        transition={{ duration: OPEN_DURATION, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.5) 1px, transparent 0)',
            backgroundSize: '3px 3px',
          }}
        />
        <span className="relative pl-[0.06em] font-display text-[clamp(3.5rem,16vw,8rem)] leading-none tracking-tight text-black">
          INDIA
        </span>
        <div className="absolute left-0 top-0 h-full w-px bg-black/15" />
      </motion.div>

      {/* Center seam — visible when closed */}
      <motion.div
        className="absolute left-1/2 top-0 z-30 h-full w-[2px] -translate-x-1/2 bg-gradient-to-b from-gold/40 via-gold/60 to-gold/40"
        animate={{ opacity: isOpening ? 0 : 1 }}
        transition={{ duration: 0.4 }}
      />

      {/* Tagline on doors while closed/opening */}
      <motion.div
        className="absolute left-0 right-0 z-[25]"
        style={{ top: '58%' }}
        animate={{ opacity: isOpening ? 0 : 1 }}
        transition={{ duration: 0.5, delay: isOpening ? 0 : 0.3 }}
      >
        <div className="flex w-full items-center justify-center">
          <p className="w-1/2 pr-1 text-right text-[clamp(0.42rem,2.2vw,0.62rem)] font-bold uppercase tracking-[0.2em] text-gold">
            Join India&apos;s Premier
          </p>
          <p className="w-1/2 pl-1 text-left text-[clamp(0.42rem,2.2vw,0.62rem)] font-bold uppercase tracking-[0.2em] text-black">
            Riding Community
          </p>
        </div>
      </motion.div>

      {/* Light burst at seam when opening */}
      {isOpening && (
        <motion.div
          className="absolute left-1/2 top-1/2 z-10 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255,220,100,0.5) 0%, transparent 70%)',
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 2, 3], opacity: [0, 1, 0] }}
          transition={{ duration: OPEN_DURATION, ease: 'easeOut' }}
        />
      )}
    </motion.section>
  )
}
