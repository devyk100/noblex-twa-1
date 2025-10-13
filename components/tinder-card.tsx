'use client'

import { useState } from 'react'
import { useSpring, animated } from '@react-spring/web'
import { useDrag } from '@use-gesture/react'

interface TinderCardProps {
  onSwipe: (direction: 'left' | 'right') => void
  children: React.ReactNode
}

export function TinderCard({ onSwipe, children }: TinderCardProps) {
  const [gone, setGone] = useState(false)

  const [{ x, rotate }, api] = useSpring(() => ({
    x: 0,
    rotate: 0,
  }))

  const bind = useDrag(
    ({ active, movement: [mx], direction: [xDir], velocity: [vx] }) => {
      const trigger = vx > 0.2 || Math.abs(mx) > 100

      if (!active && trigger && !gone) {
        const dir = xDir < 0 ? 'left' : 'right'
        setGone(true)
        api.start({
          x: dir === 'left' ? -1000 : 1000,
          rotate: dir === 'left' ? -45 : 45,
          config: { tension: 200, friction: 20 },
        })
        setTimeout(() => onSwipe(dir), 300)
      } else if (active) {
        api.start({
          x: mx,
          rotate: mx / 10,
          config: { tension: 400, friction: 40 },
        })
      } else if (!gone) {
        api.start({
          x: 0,
          rotate: 0,
          config: { tension: 400, friction: 40 },
        })
      }
    },
    {
      axis: 'x',
    }
  )

  return (
    <animated.div
      {...bind()}
      style={{
        x,
        rotate,
        touchAction: 'none',
        cursor: 'grab',
      }}
      className="absolute w-full will-change-transform"
    >
      {children}
      {/* Swipe indicators */}
      <animated.div
        style={{
          opacity: x.to((val) => (val > 50 ? Math.min((val - 50) / 50, 1) : 0)),
        }}
        className="absolute top-8 right-8 bg-green-500 text-white px-6 py-3 rounded-lg font-bold text-2xl rotate-12 pointer-events-none z-10 border-4 border-green-400"
      >
        LIKE
      </animated.div>
      <animated.div
        style={{
          opacity: x.to((val) => (val < -50 ? Math.min((-val - 50) / 50, 1) : 0)),
        }}
        className="absolute top-8 left-8 bg-red-500 text-white px-6 py-3 rounded-lg font-bold text-2xl -rotate-12 pointer-events-none z-10 border-4 border-red-400"
      >
        NOPE
      </animated.div>
    </animated.div>
  )
}
