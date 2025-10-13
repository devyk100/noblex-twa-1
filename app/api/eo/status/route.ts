import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ eo: null }, { status: 200 })
    }

    const eo = await prisma.eventOrganizer.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        email: true,
        name: true,
        verified: true,
        onboarded: true,
        profilePic: true,
        aboutInfo: true,
      },
    })

    return NextResponse.json({ eo })
  } catch (error) {
    console.error('EO status check error:', error)
    return NextResponse.json(
      { error: 'Failed to check status' },
      { status: 500 }
    )
  }
}
