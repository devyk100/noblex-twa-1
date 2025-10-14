'use client'

import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { LoadingSpinner, LoadingDots } from '@/components/ui/loading'
import { FadeIn, SlideIn, ScaleIn, StaggerContainer, StaggerItem } from '@/components/ui/page-transitions'

export default function Home() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    async function checkUserStatus() {
      if (status === 'loading') return

      if (session?.user) {
        try {
          // Check if student
          const studentRes = await fetch('/api/student/status')
          const studentData = await studentRes.json()

          if (studentData.student) {
            if (!studentData.student.studentEmailVerified) {
              router.push('/student/verify')
            } else if (!studentData.student.onboarded) {
              router.push('/student/onboarding')
            } else {
              router.push('/student/dashboard')
            }
            setChecking(false)
            return
          }

          // Check if EO
          const eoRes = await fetch('/api/eo/status')
          const eoData = await eoRes.json()

          if (eoData.eo) {
            if (!eoData.eo.verified) {
              router.push('/eo/verification-pending')
            } else if (!eoData.eo.onboarded) {
              router.push('/eo/onboarding')
            } else {
              router.push('/eo/dashboard')
            }
            setChecking(false)
            return
          }
        } catch (error) {
          console.error('Error checking user status:', error)
        }
      }
      setChecking(false)
    }

    checkUserStatus()
  }, [session, status, router])

  if (status === 'loading' || checking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center space-y-6"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          >
            <LoadingSpinner size="xl" color="primary" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col items-center space-y-2"
          >
            <LoadingDots size="lg" color="primary" />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-gray-600 dark:text-gray-300 text-sm font-medium"
            >
              Loading Noblex...
            </motion.p>
          </motion.div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear",
          }}
        />
        <motion.div
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-600/20 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            rotate: [360, 180, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      </div>

      {/* Theme Toggle */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5 }}
        className="absolute top-6 right-6 z-10"
      >
        <ThemeToggle />
      </motion.div>

      {/* Main Content */}
      <div className="relative z-10 flex items-center justify-center min-h-screen p-4">
        <StaggerContainer className="max-w-md w-full">
          <StaggerItem>
            <Card variant="gradient" padding="xl" className="text-center backdrop-blur-sm border-white/20 shadow-2xl">
              {/* Logo and Title */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="mb-8"
              >
                <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <motion.span
                    className="text-3xl font-bold text-white"
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    N
                  </motion.span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold gradient-text mb-2">Noblex</h1>
                <p className="text-sm sm:text-base lg:text-lg text-gray-600 dark:text-gray-300 px-2">Connect with campus events</p>
              </motion.div>

              {/* Action Buttons */}
              <StaggerContainer className="space-y-4">
                <StaggerItem>
                  <Button
                    size="mobile"
                    variant="default"
                    onClick={() => router.push('/auth/student')}
                    className="w-full btn-hover-lift group"
                  >
                    <motion.div
                      className="flex items-center justify-center space-x-2"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                        </svg>
                      </motion.div>
                      <span className="text-xs font-semibold">Sign in as Student</span>
                    </motion.div>
                  </Button>
                </StaggerItem>

                <StaggerItem>
                  <Button
                    size="mobile"
                    variant="secondary"
                    onClick={() => router.push('/auth/eo')}
                    className="w-full btn-hover-lift group"
                  >
                    <motion.div
                      className="flex items-center justify-center space-x-2"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <motion.div
                        animate={{ rotate: [0, -10, 10, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </motion.div>
                      <span className="text-xs font-semibold">Sign in as Event Organizer</span>
                    </motion.div>
                  </Button>
                </StaggerItem>
              </StaggerContainer>

              {/* Footer Text */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="mt-8 text-center"
              >
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                  Choose your account type to continue
                </p>
                <motion.div
                  className="flex items-center justify-center space-x-2 text-xs text-gray-400 dark:text-gray-500"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                </motion.div>
              </motion.div>
            </Card>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </div>
  )
}
