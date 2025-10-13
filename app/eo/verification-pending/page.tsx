'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { ThemeToggle } from '@/components/theme-toggle'

export default function EOVerificationPending() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [initialCheck, setInitialCheck] = useState(true)

  useEffect(() => {
    // Initial access check
    async function checkInitialAccess() {
      try {
        const res = await fetch('/api/eo/status')
        const data = await res.json()

        if (!data.eo) {
          router.push('/')
          return
        }

        if (data.eo.verified) {
          if (data.eo.onboarded) {
            router.push('/eo/dashboard')
          } else {
            router.push('/eo/onboarding')
          }
          return
        }

        setInitialCheck(false)
      } catch (error) {
        console.error('Error checking access:', error)
        router.push('/')
      }
    }

    checkInitialAccess()
  }, [router])

  useEffect(() => {
    if (initialCheck) return

    // Poll every 5 seconds to check verification status
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/eo/status')
        const data = await res.json()

        if (data.eo?.verified) {
          // Verified! Now check if onboarded
          if (data.eo.onboarded) {
            router.push('/eo/dashboard')
          } else {
            router.push('/eo/onboarding')
          }
        }
      } catch (error) {
        console.error('Error checking status:', error)
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [router, initialCheck])

  if (initialCheck) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-gray-900 dark:text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="absolute top-4 right-4 flex gap-2">
        <ThemeToggle />
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="p-2 rounded-lg bg-red-100 dark:bg-red-900 hover:bg-red-200 dark:hover:bg-red-800 text-red-600 dark:text-red-300 transition-colors"
          title="Sign Out"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>

      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
        <div className="mb-6">
          <div className="w-16 h-16 mx-auto mb-4">
            <svg className="animate-spin text-indigo-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Verification Pending</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Your documents have been submitted for verification. Our admin team will review them shortly.
          </p>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-300">
              <strong>What's next?</strong><br />
              Once verified, you'll be able to complete your organization profile and start creating events.
            </p>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
            This page will automatically update when your account is verified.
          </p>
        </div>
      </div>
    </div>
  )
}
