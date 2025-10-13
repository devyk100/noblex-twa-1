import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eventId, activationCode } = await req.json()

    if (!eventId || !activationCode) {
      return NextResponse.json(
        { error: 'Event ID and activation code are required' },
        { status: 400 }
      )
    }

    // Get student
    const student = await prisma.student.findUnique({
      where: { email: session.user.email },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // Get event and verify activation code
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (event.activationCode !== activationCode) {
      return NextResponse.json(
        { error: 'Invalid activation code' },
        { status: 400 }
      )
    }

    // Check if already marked
    const existing = await prisma.eventAttendance.findUnique({
      where: {
        studentId_eventId: {
          studentId: student.id,
          eventId: eventId,
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Attendance already marked' },
        { status: 400 }
      )
    }

    // Mark attendance
    await prisma.eventAttendance.create({
      data: {
        studentId: student.id,
        eventId: eventId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Mark attendance error:', error)
    return NextResponse.json(
      { error: 'Failed to mark attendance' },
      { status: 500 }
    )
  }
}
