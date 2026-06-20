import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { audioManager } from '../utils/audioManager'

export default function MvdLogoReveal() {
  const [showCaption, setShowCaption] = useState(false)
  const [logoReady, setLogoReady] = useState(false)

  useEffect(() => {
    audioManager.play('orchestral-hit')
    audioManager.play('crowd', { loop: true, fadeIn: 1200 })

    const logoTimer = setTimeout(() => setLogoReady(true), 200)
    const captionTimer = setTimeout(() => setShowCaption(true), 1600)

    return () => {
      audioManager.fadeOut('crowd', 1000)
    }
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

      {/* Golden light rays */}
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={`ray-${i}`}
          className="absolute left-1/2 top-1/2 origin-bottom bg-gradient-to-t from-gold/20 via-gold/5 to-transparent"
          style={{
            width: 2 + i,
            height: '70%',
            rotate: -40 + i * 20,
            marginLeft: -(1 + i) / 2,
          }}
          initial={{ opacity: 0, scaleY: 0 }}
          animate={{ opacity: [0, 0.4, 0.25], scaleY: [0, 1, 1] }}
          transition={{ duration: 1.2, delay: i * 0.1, ease: 'easeOut' }}
        />
      ))}

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(212,175,55,0.2)_0%,transparent_55%)]" />
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(212,175,55,0.1)_0%,transparent_50%)]"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.88)_100%)]" />

      {/* Logo */}
      {logoReady && (
        <motion.div
          className="relative z-10 flex flex-col items-center px-6"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <motion.img
              src="/assets/mvd-logo.png"
              alt="MVD 2026 — Global Motor Cycle Day"
              className="gold-glow w-[min(88vw,440px)] max-w-full object-contain"
              draggable={false}
              animate={{
                filter: [
                  'drop-shadow(0 0 25px rgba(212,175,55,0.45)) drop-shadow(0 0 50px rgba(212,175,55,0.2))',
                  'drop-shadow(0 0 45px rgba(212,175,55,0.7)) drop-shadow(0 0 90px rgba(212,175,55,0.35))',
                  'drop-shadow(0 0 25px rgba(212,175,55,0.45)) drop-shadow(0 0 50px rgba(212,175,55,0.2))',
                ],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>
        </motion.div>
      )}

      {/* Caption with shine sweep */}
      {showCaption && (
        <motion.div
          className="absolute bottom-[10%] left-0 right-0 z-20 flex justify-center px-6 sm:bottom-[14%]"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.h2
            className="shine-text relative text-center font-display text-[clamp(1.8rem,8.5vw,3.8rem)] leading-tight tracking-[0.06em] text-gradient-gold"
            style={{
              textShadow:
                '0 0 30px rgba(212,175,55,0.55), 0 0 60px rgba(212,175,55,0.25)',
            }}
            animate={{ scale: [1, 1.035, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          >
            Moto Vibe Day 2026
          </motion.h2>
        </motion.div>
      )}
    </motion.section>
  )
}
