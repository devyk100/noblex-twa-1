'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

export default function SignInContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl')
  const error = searchParams.get('error')

  useEffect(() => {
    // Redirect to student verify if callback was for student
    if (callbackUrl?.includes('/student/verify')) {
      router.push('/student/verify')
    } else {
      // Otherwise go to home
      router.push('/')
    }
  }, [callbackUrl, router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          {error ? 'Authentication Error' : 'Redirecting...'}
        </h2>
        {error && (
          <p className="text-red-600 dark:text-red-400 mb-4">
            There was an error signing in. Please try again.
          </p>
        )}
        <button
          onClick={() => router.push('/')}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
        >
          Go to Home
        </button>
      </div>
    </div>
  )
}
