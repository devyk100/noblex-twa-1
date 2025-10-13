import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get the EO account
    const eo = await prisma.eventOrganizer.findUnique({
      where: { email: session.user.email },
    })

    if (!eo) {
      return NextResponse.json({ error: 'EO account not found' }, { status: 404 })
    }

    // Fetch all events created by this EO with analytics
    const events = await prisma.event.findMany({
      where: { organizerId: eo.id },
      include: {
        interactions: {
          include: {
            student: {
              select: {
                gender: true,
                degree: true,
                branch: true,
                section: true,
                yearOfGraduation: true,
              },
            },
          },
        },
        attendances: {
          include: {
            student: {
              select: {
                gender: true,
                degree: true,
                branch: true,
                section: true,
                yearOfGraduation: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Calculate analytics for each event
    const eventsWithAnalytics = events.map(event => {
      const enrollments = event.interactions.filter(i => i.swipeType === 'right')
      const disinterests = event.interactions.filter(i => i.swipeType === 'left')
      const ratings = event.interactions.filter(i => i.rating !== null).map(i => i.rating!)
      const avgRating = ratings.length > 0
        ? ratings.reduce((sum: number, r: number) => sum + r, 0) / ratings.length
        : null

      // Demographics for enrollments
      const enrollmentDemographics = {
        byGender: enrollments.reduce((acc: any, e) => {
          const gender = e.student.gender || 'Unknown'
          acc[gender] = (acc[gender] || 0) + 1
          return acc
        }, {}),
        byDegree: enrollments.reduce((acc: any, e) => {
          const degree = e.student.degree || 'Unknown'
          acc[degree] = (acc[degree] || 0) + 1
          return acc
        }, {}),
        byBranch: enrollments.reduce((acc: any, e) => {
          const branch = e.student.branch || 'Unknown'
          acc[branch] = (acc[branch] || 0) + 1
          return acc
        }, {}),
        bySection: enrollments.reduce((acc: any, e) => {
          const section = e.student.section || 'Unknown'
          acc[section] = (acc[section] || 0) + 1
          return acc
        }, {}),
        byYear: enrollments.reduce((acc: any, e) => {
          const year = e.student.yearOfGraduation?.toString() || 'Unknown'
          acc[year] = (acc[year] || 0) + 1
          return acc
        }, {}),
      }

      // Demographics for attendance
      const attendanceDemographics = {
        byGender: event.attendances.reduce((acc: any, a) => {
          const gender = a.student.gender || 'Unknown'
          acc[gender] = (acc[gender] || 0) + 1
          return acc
        }, {}),
        byDegree: event.attendances.reduce((acc: any, a) => {
          const degree = a.student.degree || 'Unknown'
          acc[degree] = (acc[degree] || 0) + 1
          return acc
        }, {}),
        byBranch: event.attendances.reduce((acc: any, a) => {
          const branch = a.student.branch || 'Unknown'
          acc[branch] = (acc[branch] || 0) + 1
          return acc
        }, {}),
        bySection: event.attendances.reduce((acc: any, a) => {
          const section = a.student.section || 'Unknown'
          acc[section] = (acc[section] || 0) + 1
          return acc
        }, {}),
        byYear: event.attendances.reduce((acc: any, a) => {
          const year = a.student.yearOfGraduation?.toString() || 'Unknown'
          acc[year] = (acc[year] || 0) + 1
          return acc
        }, {}),
      }

      return {
        ...event,
        _count: {
          enrollments: enrollments.length,
          disinterests: disinterests.length,
          attendances: event.attendances.length,
        },
        avgRating,
        enrollmentDemographics,
        attendanceDemographics,
        interactions: undefined, // Remove from response
        attendances: undefined, // Remove from response
      }
    })

    return NextResponse.json({ events: eventsWithAnalytics })
  } catch (error) {
    console.error('Fetch events error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}
