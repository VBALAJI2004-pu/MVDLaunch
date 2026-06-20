import { motion } from 'framer-motion'
import { useMemo } from 'react'

export default function CountdownSparks({ burst = false }) {
  const sparks = useMemo(
    () =>
      Array.from({ length: burst ? 24 : 12 }, (_, i) => {
        const angle = (i / (burst ? 24 : 12)) * Math.PI * 2
        const dist = 80 + Math.random() * (burst ? 120 : 60)
        return {
          id: i,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          size: 2 + Math.random() * 3,
          delay: Math.random() * 0.15,
        }
      }),
    [burst],
  )

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      {sparks.map((spark) => (
        <motion.div
          key={spark.id}
          className="absolute rounded-full bg-gold-light"
          style={{ width: spark.size, height: spark.size }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
          animate={{
            x: spark.x,
            y: spark.y,
            opacity: [0, 1, 0],
            scale: [0, 1.5, 0],
          }}
          transition={{
            duration: burst ? 0.7 : 0.5,
            delay: spark.delay,
            ease: 'easeOut',
          }}
        />
      ))}
    </div>
  )
}
