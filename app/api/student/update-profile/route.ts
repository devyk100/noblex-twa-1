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
    const profilePicFile = formData.get('profilePic') as File | null

    if (!name || !gender || !branch || !section || !yearOfGraduation || !degree || !interests || !dob) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // Get existing student
    const student = await prisma.student.findUnique({
      where: { email: session.user.email },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // Handle profile picture upload if provided
    let profilePicKey = student.profilePic
    if (profilePicFile && profilePicFile.size > 0) {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer())
      profilePicKey = await uploadToS3(buffer, profilePicFile.name, profilePicFile.type)
    }

    // Update student profile
    const updatedStudent = await prisma.student.update({
      where: { email: session.user.email },
      data: {
        name,
        profilePic: profilePicKey,
        gender,
        branch,
        section,
        yearOfGraduation: parseInt(yearOfGraduation),
        degree,
        interests,
        dob: new Date(dob),
      },
    })

    return NextResponse.json({ 
      success: true,
      student: updatedStudent
    })
  } catch (error) {
    console.error('Update profile error:', error)
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    )
  }
}
