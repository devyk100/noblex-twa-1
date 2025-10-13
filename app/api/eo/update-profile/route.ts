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

    const formData = await req.formData()
    const name = formData.get('name') as string
    const aboutInfo = formData.get('aboutInfo') as string
    const profilePicFile = formData.get('profilePic') as File | null

    if (!name || !aboutInfo) {
      return NextResponse.json(
        { error: 'Name and about info are required' },
        { status: 400 }
      )
    }

    let profilePicUrl: string | undefined = undefined

    // Upload profile picture to S3 if provided
    if (profilePicFile) {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer())
      const fileName = `eo-profiles/${Date.now()}-${profilePicFile.name}`
      profilePicUrl = await uploadToS3(buffer, fileName, profilePicFile.type)
    }

    // Update EO profile
    const updateData: any = {
      name,
      aboutInfo,
    }

    if (profilePicUrl) {
      updateData.profilePic = profilePicUrl
    }

    await prisma.eventOrganizer.updateMany({
      where: { email: session.user.email },
      data: updateData,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    )
  }
}
