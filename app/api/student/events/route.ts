import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get the student account
    const student = await prisma.student.findUnique({
      where: { email: session.user.email },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student account not found' }, { status: 404 })
    }

    // Fetch all verified events with organizer info
    const events = await prisma.event.findMany({
      where: { verified: true },
      include: {
        organizer: {
          select: {
            name: true,
            profilePic: true,
          },
        },
        interactions: {
          where: { studentId: student.id },
          select: {
            swipeType: true,
            rating: true,
          },
        },
        attendances: {
          where: { studentId: student.id },
          select: {
            markedAt: true,
          },
        },
      },
      orderBy: {
        startTimestamp: 'asc',
      },
    })

    // Mark events that user has already interacted with
    const eventsWithStatus = events.map(event => {
      const interaction = event.interactions[0]
      const attendance = event.attendances[0]
      return {
        ...event,
        alreadyViewed: !!interaction,
        userSwipeType: interaction?.swipeType || null,
        userRating: interaction?.rating || null,
        attended: !!attendance,
        interactions: undefined, // Remove from response
        attendances: undefined, // Remove from response
      }
    })

    return NextResponse.json({ events: eventsWithStatus })
  } catch (error) {
    console.error('Fetch events error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}
