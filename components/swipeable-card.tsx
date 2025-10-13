'use client'

import React from 'react'
import { useSpring, animated } from '@react-spring/web'
import { useDrag } from '@use-gesture/react'

interface SwipeableCardProps {
  event: any
  onSwipe: (direction: 'left' | 'right') => void
  children: React.ReactNode
}

export function SwipeableCard({ event, onSwipe, children }: SwipeableCardProps) {
  const [{ x, rotate, opacity }, api] = useSpring(() => ({
    x: 0,
    rotate: 0,
    opacity: 1,
  }))

  // Reset position when event changes
  React.useEffect(() => {
    api.start({
      x: 0,
      rotate: 0,
      opacity: 1,
      immediate: true,
    })
  }, [event.id, api])

  const bind = useDrag(
    ({ active, movement: [mx], direction: [xDir], velocity: [vx] }) => {
      const trigger = vx > 0.2 || Math.abs(mx) > 100

      if (!active && trigger) {
        const dir = xDir < 0 ? 'left' : 'right'
        api.start({
          x: dir === 'left' ? -1000 : 1000,
          rotate: dir === 'left' ? -45 : 45,
          opacity: 0,
          config: { tension: 200, friction: 20 },
        })
        setTimeout(() => {
          onSwipe(dir)
        }, 200)
      } else {
        api.start({
          x: active ? mx : 0,
          rotate: active ? mx / 10 : 0,
          opacity: 1,
          config: { tension: 400, friction: 40 },
        })
      }
    },
    {
      axis: 'x',
      bounds: { left: -1000, right: 1000 },
      rubberband: true,
    }
  )

  return (
    <animated.div
      {...bind()}
      style={{
        x,
        rotate,
        opacity,
        touchAction: 'none',
        cursor: 'grab',
      }}
      className="absolute w-full"
    >
      {children}
      {/* Swipe indicators */}
      <animated.div
        style={{
          opacity: x.to((val) => (val > 50 ? Math.min((val - 50) / 50, 1) : 0)),
        }}
        className="absolute top-8 right-8 bg-green-500 text-white px-6 py-3 rounded-lg font-bold text-xl rotate-12 pointer-events-none"
      >
        LIKE
      </animated.div>
      <animated.div
        style={{
          opacity: x.to((val) => (val < -50 ? Math.min((-val - 50) / 50, 1) : 0)),
        }}
        className="absolute top-8 left-8 bg-red-500 text-white px-6 py-3 rounded-lg font-bold text-xl -rotate-12 pointer-events-none"
      >
        NOPE
      </animated.div>
    </animated.div>
  )
}
