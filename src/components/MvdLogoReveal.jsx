import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import {
  fadeEventBgm,
  playLogoRevealAudio,
  playRiderGatheringSoundscape,
  fadeRiderGathering,
  audioManager,
} from '../utils/audioManager'

const CAPTION_DELAY_MS = 1400
const CAPTION_ANIM_MS = 900
const GATHERING_START_MS = CAPTION_DELAY_MS + CAPTION_ANIM_MS + 600
const GATHERING_DURATION_MS = 11000

export default function MvdLogoReveal() {
  const [showCaption, setShowCaption] = useState(false)
  const [logoReady, setLogoReady] = useState(false)

  useEffect(() => {
    fadeEventBgm(2800)
    playLogoRevealAudio()

    const logoTimer = setTimeout(() => setLogoReady(true), 150)
    const captionTimer = setTimeout(() => setShowCaption(true), CAPTION_DELAY_MS)
    const gatheringTimer = setTimeout(() => {
      playRiderGatheringSoundscape()
    }, GATHERING_START_MS)
    const gatheringFadeTimer = setTimeout(() => {
      fadeRiderGathering(4500)
    }, GATHERING_START_MS + GATHERING_DURATION_MS)

    return () => {
      clearTimeout(logoTimer)
      clearTimeout(captionTimer)
      clearTimeout(gatheringTimer)
      clearTimeout(gatheringFadeTimer)
      audioManager.fadeOut('crowd', 800)
      fadeRiderGathering(600)
    }
  }, [])

  return (
    <section className="gpu-layer relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-black">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0804] via-black to-black" />

      <div className="logo-rays pointer-events-none absolute inset-0" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="logo-ray"
            style={{
              transform: `rotate(${-36 + i * 18}deg)`,
              animationDelay: `${i * 0.08}s`,
            }}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(212,175,55,0.22)_0%,transparent_52%)]" />
      <div className="lens-flare pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(0,0,0,0.9)_100%)]" />

      {logoReady && (
        <motion.div
          className="relative z-10 flex flex-col items-center px-4 sm:px-6"
          style={{ willChange: 'transform, opacity' }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="logo-halo pointer-events-none absolute inset-0 scale-110 rounded-full" aria-hidden="true" />

          <motion.div
            className="gpu-layer relative"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <img
              src="/assets/mvd-logo.png"
              alt="MVD 2026 — Global Motor Cycle Day"
              className="logo-shine relative w-[min(90vw,460px)] max-w-full object-contain"
              draggable={false}
            />
          </motion.div>
        </motion.div>
      )}

      {showCaption && (
        <motion.div
          className="absolute bottom-[8%] left-0 right-0 z-20 flex justify-center px-4 sm:bottom-[12%] sm:px-6"
          style={{ willChange: 'transform, opacity' }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="caption-launch shine-text font-display text-center text-[clamp(2.2rem,10vw,4.5rem)] leading-[0.95] tracking-[0.05em]">
            Moto Vibe Day 2026
          </h2>
        </motion.div>
      )}
    </section>
  )
}
