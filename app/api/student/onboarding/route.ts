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
    const gender = formData.get('gender') as string
    const branch = formData.get('branch') as string
    const section = formData.get('section') as string
    const yearOfGraduation = formData.get('yearOfGraduation') as string
    const degree = formData.get('degree') as string
    const interests = formData.get('interests') as string
    const dob = formData.get('dob') as string
    const profilePic = formData.get('profilePic') as File | null

    if (!name || !gender || !branch || !section || !yearOfGraduation || !degree || !dob) {
      return NextResponse.json(
        { error: 'All required fields must be filled' },
        { status: 400 }
      )
    }

    let profilePicKey: string | undefined

    if (profilePic) {
      const buffer = Buffer.from(await profilePic.arrayBuffer())
      const key = `student-profiles/${Date.now()}-${profilePic.name}`
      profilePicKey = await uploadToS3(buffer, key, profilePic.type)
    }

    const student = await prisma.student.update({
      where: { email: session.user.email },
      data: {
        name,
        gender,
        branch,
        section,
        yearOfGraduation: parseInt(yearOfGraduation),
        degree,
        interests,
        dob: new Date(dob),
        profilePic: profilePicKey,
        onboarded: true,
      },
    })

    return NextResponse.json({ success: true, student })
  } catch (error) {
    console.error('Onboarding error:', error)
    return NextResponse.json(
      { error: 'Failed to complete onboarding' },
      { status: 500 }
    )
  }
}
