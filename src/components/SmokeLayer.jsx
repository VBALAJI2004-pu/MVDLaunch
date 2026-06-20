import { motion } from 'framer-motion'
import { useMemo } from 'react'

export default function SmokeLayer({ intensity = 1 }) {
  const layers = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: `${10 + i * 15}%`,
        width: 120 + i * 40,
        height: 80 + i * 30,
        duration: 8 + i * 2,
        delay: i * 1.2,
        opacity: 0.04 + i * 0.015,
      })),
    [],
  )

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {layers.map((layer) => (
        <motion.div
          key={layer.id}
          className="absolute bottom-0 rounded-full blur-3xl"
          style={{
            left: layer.left,
            width: layer.width,
            height: layer.height,
            background: `radial-gradient(ellipse, rgba(180,160,120,${layer.opacity * intensity}) 0%, transparent 70%)`,
          }}
          animate={{
            x: [0, 30, -20, 0],
            y: [0, -40, -80, -120],
            scale: [1, 1.2, 1.4, 1.6],
            opacity: [0, layer.opacity * intensity, layer.opacity * 0.6 * intensity, 0],
          }}
          transition={{
            duration: layer.duration,
            repeat: Infinity,
            delay: layer.delay,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Drifting smoke wisps */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={`wisp-${i}`}
          className="absolute rounded-full blur-2xl"
          style={{
            width: 200 + i * 60,
            height: 60 + i * 20,
            top: `${20 + i * 25}%`,
            background: `radial-gradient(ellipse, rgba(120,100,80,${0.06 * intensity}) 0%, transparent 70%)`,
          }}
          animate={{
            x: ['-20vw', '120vw'],
            opacity: [0, 0.5 * intensity, 0],
          }}
          transition={{
            duration: 12 + i * 3,
            repeat: Infinity,
            delay: i * 4,
            ease: 'linear',
          }}
        />
      ))}
    </div>
  )
}
