import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ student: null }, { status: 200 })
    }

    const student = await prisma.student.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        email: true,
        name: true,
        studentEmail: true,
        studentEmailVerified: true,
        onboarded: true,
      },
    })

    return NextResponse.json({ student })
  } catch (error) {
    console.error('Status check error:', error)
    return NextResponse.json(
      { error: 'Failed to check status' },
      { status: 500 }
    )
  }
}
