import { Suspense } from 'react'
import StudentVerifyContent from './StudentVerifyContent'

export default function StudentVerifyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <StudentVerifyContent />
    </Suspense>
  )
}
