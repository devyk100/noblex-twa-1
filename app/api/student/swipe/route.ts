import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eventId, swipeType, rating } = await req.json()

    if (!eventId || !swipeType || !['right', 'left'].includes(swipeType)) {
      return NextResponse.json(
        { error: 'Invalid swipe data' },
        { status: 400 }
      )
    }

    // Get the student account
    const student = await prisma.student.findUnique({
      where: { email: session.user.email },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student account not found' }, { status: 404 })
    }

    // Create or update interaction
    await prisma.eventInteraction.upsert({
      where: {
        studentId_eventId: {
          studentId: student.id,
          eventId,
        },
      },
      create: {
        studentId: student.id,
        eventId,
        swipeType,
        rating: swipeType === 'right' && rating ? rating : null,
      },
      update: {
        swipeType,
        rating: swipeType === 'right' && rating ? rating : null,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Swipe interaction error:', error)
    return NextResponse.json(
      { error: 'Failed to record swipe' },
      { status: 500 }
    )
  }
}
