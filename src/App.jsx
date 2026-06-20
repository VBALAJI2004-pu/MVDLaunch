import { useState, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import LandingReveal from './components/LandingReveal'
import PremiumCountdown from './components/PremiumCountdown'
import DoorReveal from './components/DoorReveal'
import MvdLogoReveal from './components/MvdLogoReveal'

const SCREENS = {
  LANDING: 'landing',
  COUNTDOWN: 'countdown',
  DOORS: 'doors',
  LOGO: 'logo',
}

export default function App() {
  const [screen, setScreen] = useState(SCREENS.LANDING)

  const handleReveal = useCallback(() => {
    setScreen(SCREENS.COUNTDOWN)
  }, [])

  const handleCountdownComplete = useCallback(() => {
    setScreen(SCREENS.DOORS)
  }, [])

  const handleDoorsComplete = useCallback(() => {
    setScreen(SCREENS.LOGO)
  }, [])

  return (
    <div className="h-full w-full bg-black">
      <AnimatePresence mode="wait">
        {screen === SCREENS.LANDING && (
          <LandingReveal key="landing" onReveal={handleReveal} />
        )}
        {screen === SCREENS.COUNTDOWN && (
          <PremiumCountdown key="countdown" onComplete={handleCountdownComplete} />
        )}
        {screen === SCREENS.DOORS && (
          <DoorReveal key="doors" onComplete={handleDoorsComplete} />
        )}
        {screen === SCREENS.LOGO && <MvdLogoReveal key="logo" />}
      </AnimatePresence>
    </div>
  )
}
