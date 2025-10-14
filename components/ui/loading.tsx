'use client'

import * as React from "react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
  color?: "primary" | "secondary" | "white"
}

const LoadingSpinner = React.forwardRef<HTMLDivElement, LoadingSpinnerProps>(
  ({ size = "md", className, color = "primary" }, ref) => {
    const sizeClasses = {
      sm: "w-4 h-4",
      md: "w-6 h-6",
      lg: "w-8 h-8",
      xl: "w-12 h-12",
    }

    const colorClasses = {
      primary: "text-blue-600",
      secondary: "text-gray-600",
      white: "text-white",
    }

    return (
      <div
        ref={ref}
        className={cn("flex items-center justify-center", className)}
      >
        <motion.div
          className={cn(sizeClasses[size], colorClasses[color])}
          animate={{ rotate: 360 }}
          transition={{
            duration: 1,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <svg
            className="w-full h-full"
            fill="none"
            viewBox="0 0 24 24"
          >
            <motion.circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              animate={{
                strokeDasharray: ["0 100", "100 0"],
                strokeDashoffset: [0, -100],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            <motion.path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              animate={{
                opacity: [0.5, 1, 0.5],
                scale: [1, 1.1, 1],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          </svg>
        </motion.div>
      </div>
    )
  }
)
LoadingSpinner.displayName = "LoadingSpinner"

interface LoadingDotsProps {
  size?: "sm" | "md" | "lg"
  className?: string
  color?: "primary" | "secondary" | "white"
}

const LoadingDots = React.forwardRef<HTMLDivElement, LoadingDotsProps>(
  ({ size = "md", className, color = "primary" }, ref) => {
    const sizeClasses = {
      sm: "w-1 h-1",
      md: "w-2 h-2",
      lg: "w-3 h-3",
    }

    const colorClasses = {
      primary: "bg-blue-600",
      secondary: "bg-gray-600",
      white: "bg-white",
    }

    return (
      <div
        ref={ref}
        className={cn("flex items-center space-x-1", className)}
      >
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            className={cn(sizeClasses[size], colorClasses[color], "rounded-full")}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.3, 1, 0.3],
              y: [0, -8, 0],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: index * 0.15,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    )
  }
)
LoadingDots.displayName = "LoadingDots"

interface LoadingPulseProps {
  className?: string
  color?: "primary" | "secondary" | "white"
}

const LoadingPulse = React.forwardRef<HTMLDivElement, LoadingPulseProps>(
  ({ className, color = "primary" }, ref) => {
    const colorClasses = {
      primary: "bg-blue-600",
      secondary: "bg-gray-600",
      white: "bg-white",
    }

    return (
      <div
        ref={ref}
        className={cn("flex items-center justify-center", className)}
      >
        <motion.div
          className={cn("w-4 h-4 rounded-full", colorClasses[color])}
          animate={{
            scale: [1, 2, 1],
            opacity: [0.8, 0.2, 0.8],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>
    )
  }
)
LoadingPulse.displayName = "LoadingPulse"

// Enhanced Wave Loading Component
interface LoadingWaveProps {
  className?: string
  color?: "primary" | "secondary" | "white"
}

const LoadingWave = React.forwardRef<HTMLDivElement, LoadingWaveProps>(
  ({ className, color = "primary" }, ref) => {
    const colorClasses = {
      primary: "bg-blue-600",
      secondary: "bg-gray-600",
      white: "bg-white",
    }

    return (
      <div
        ref={ref}
        className={cn("flex items-center space-x-1", className)}
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <motion.div
            key={index}
            className={cn("w-1 h-4 rounded-sm", colorClasses[color])}
            animate={{
              scaleY: [1, 2.5, 1],
              opacity: [0.4, 1, 0.4],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: index * 0.1,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    )
  }
)
LoadingWave.displayName = "LoadingWave"

// Enhanced Skeleton Component
interface SkeletonProps {
  className?: string
  variant?: "default" | "circular" | "text" | "card"
  animate?: boolean
}

const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant = "default", animate = true }, ref) => {
    const baseClasses = "bg-gray-200 dark:bg-gray-700 rounded"
    
    const variantClasses = {
      default: "h-4 w-full",
      circular: "h-12 w-12 rounded-full",
      text: "h-4 w-3/4",
      card: "h-32 w-full rounded-xl",
    }

    if (!animate) {
      return <div ref={ref} className={cn(baseClasses, variantClasses[variant], className)} />
    }

    return (
      <motion.div
        ref={ref}
        className={cn(baseClasses, variantClasses[variant], className)}
        animate={{
          opacity: [0.5, 1, 0.5],
          scale: [1, 1.02, 1],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    )
  }
)
Skeleton.displayName = "Skeleton"

// Loading Overlay Component
interface LoadingOverlayProps {
  children: React.ReactNode
  isLoading: boolean
  text?: string
  variant?: "spinner" | "dots" | "pulse" | "wave"
}

const LoadingOverlay = React.forwardRef<HTMLDivElement, LoadingOverlayProps>(
  ({ children, isLoading, text = "Loading...", variant = "spinner" }, ref) => {
    const renderLoader = () => {
      switch (variant) {
        case "dots":
          return <LoadingDots size="lg" />
        case "pulse":
          return <LoadingPulse />
        case "wave":
          return <LoadingWave />
        default:
          return <LoadingSpinner size="lg" />
      }
    }

    return (
      <div ref={ref} className="relative">
        {children}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-lg"
          >
            <div className="flex flex-col items-center space-y-3">
              {renderLoader()}
              {text && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-sm font-medium text-gray-600 dark:text-gray-300"
                >
                  {text}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}
      </div>
    )
  }
)
LoadingOverlay.displayName = "LoadingOverlay"

export { LoadingSpinner, LoadingDots, LoadingPulse, LoadingWave, Skeleton, LoadingOverlay }
