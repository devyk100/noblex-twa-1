import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eventId } = await req.json()

    if (!eventId) {
      return NextResponse.json(
        { error: 'Event ID is required' },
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

    // Delete the interaction (undo the swipe)
    await prisma.eventInteraction.delete({
      where: {
        studentId_eventId: {
          studentId: student.id,
          eventId,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Undo swipe error:', error)
    return NextResponse.json(
      { error: 'Failed to undo swipe' },
      { status: 500 }
    )
  }
}
