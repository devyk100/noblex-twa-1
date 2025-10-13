'use client'

import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'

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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-gray-900 dark:text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Noblex</h1>
          <p className="text-gray-600 dark:text-gray-300">Connect with campus events</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => router.push('/auth/student')}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 shadow-md"
          >
            Sign in as Student
          </button>

          <button
            onClick={() => router.push('/auth/eo')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 shadow-md"
          >
            Sign in as Event Organizer
          </button>
        </div>

        <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>Choose your account type to continue</p>
        </div>
      </div>
    </div>
  )
}
