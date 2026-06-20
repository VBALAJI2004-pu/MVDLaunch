import { motion } from 'framer-motion'
import { useEffect } from 'react'

export default function BucIndiaReveal({ onComplete }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2800)
    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <motion.section
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Split panels */}
      <div className="absolute inset-0 flex">
        <motion.div
          className="relative flex w-1/2 items-center justify-end overflow-hidden bg-black"
          initial={{ x: '-100%' }}
          animate={{ x: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="font-display pr-[0.04em] text-[clamp(3.5rem,16vw,8rem)] leading-none tracking-tight text-gold">
            BUC
          </span>
        </motion.div>

        <motion.div
          className="relative flex w-1/2 items-center justify-start overflow-hidden bg-gold"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.5) 1px, transparent 0)',
              backgroundSize: '3px 3px',
            }}
          />
          <span className="relative pl-[0.04em] font-display text-[clamp(3.5rem,16vw,8rem)] leading-none tracking-tight text-black">
            INDIA
          </span>
        </motion.div>
      </div>

      {/* Center seam */}
      <motion.div
        className="absolute left-1/2 top-0 z-10 h-full w-px -translate-x-1/2 bg-black/20"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.9, delay: 0.2 }}
      />

      {/* Split tagline — gold on black / black on gold */}
      <motion.div
        className="absolute left-0 right-0 z-20"
        style={{ top: '58%' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.85, ease: 'easeOut' }}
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
    </motion.section>
  )
}
