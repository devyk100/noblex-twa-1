import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { uploadToS3 } from '@/lib/s3'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get the EO account
    const eo = await prisma.eventOrganizer.findUnique({
      where: { email: session.user.email },
    })

    if (!eo || !eo.verified || !eo.onboarded) {
      return NextResponse.json({ error: 'EO account not ready' }, { status: 403 })
    }

    const formData = await req.formData()
    const name = formData.get('name') as string
    const subheading = formData.get('subheading') as string
    const activationCode = formData.get('activationCode') as string
    const moreInfo = formData.get('moreInfo') as string
    const registerUrl = formData.get('registerUrl') as string
    const venue = formData.get('venue') as string
    const startTimestamp = formData.get('startTimestamp') as string
    const endTimestamp = formData.get('endTimestamp') as string
    const bannerImgFile = formData.get('bannerImg') as File | null

    if (!name || !subheading || !activationCode || !moreInfo || !registerUrl || !venue || !startTimestamp || !endTimestamp) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    let bannerImgUrl = ''

    // Upload banner image to S3 if provided
    if (bannerImgFile) {
      const buffer = Buffer.from(await bannerImgFile.arrayBuffer())
      const fileName = `event-banners/${eo.id}/${Date.now()}-${bannerImgFile.name}`
      bannerImgUrl = await uploadToS3(buffer, fileName, bannerImgFile.type)
    }

    // Create event
    const event = await prisma.event.create({
      data: {
        name,
        subheading,
        bannerImg: bannerImgUrl,
        activationCode,
        moreInfo,
        registerUrl,
        venue,
        startTimestamp: new Date(startTimestamp),
        endTimestamp: new Date(endTimestamp),
        organizerId: eo.id,
        verified: false, // Admin must verify
      },
    })

    return NextResponse.json({ success: true, eventId: event.id })
  } catch (error) {
    console.error('Event creation error:', error)
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    )
  }
}
