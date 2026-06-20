import { useState, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import LandingReveal from './components/LandingReveal'
import Countdown from './components/Countdown'
import BucIndiaReveal from './components/BucIndiaReveal'
import FinalMVDReveal from './components/FinalMVDReveal'

const SCREENS = {
  LANDING: 'landing',
  COUNTDOWN: 'countdown',
  BUC_INDIA: 'buc-india',
  FINAL: 'final',
}

export default function App() {
  const [screen, setScreen] = useState(SCREENS.LANDING)

  const handleReveal = useCallback(() => {
    setScreen(SCREENS.COUNTDOWN)
  }, [])

  const handleCountdownComplete = useCallback(() => {
    setScreen(SCREENS.BUC_INDIA)
  }, [])

  const handleBucIndiaComplete = useCallback(() => {
    setScreen(SCREENS.FINAL)
  }, [])

  return (
    <div className="h-full w-full bg-black">
      <AnimatePresence mode="wait">
        {screen === SCREENS.LANDING && (
          <LandingReveal key="landing" onReveal={handleReveal} />
        )}
        {screen === SCREENS.COUNTDOWN && (
          <Countdown key="countdown" onComplete={handleCountdownComplete} />
        )}
        {screen === SCREENS.BUC_INDIA && (
          <BucIndiaReveal key="buc-india" onComplete={handleBucIndiaComplete} />
        )}
        {screen === SCREENS.FINAL && <FinalMVDReveal key="final" />}
      </AnimatePresence>
    </div>
  )
}
