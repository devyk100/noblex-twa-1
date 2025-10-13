import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { studentEmail } = await req.json()

    if (!studentEmail || !studentEmail.endsWith('@student.nitw.ac.in')) {
      return NextResponse.json(
        { error: 'Invalid student email. Must end with @student.nitw.ac.in' },
        { status: 400 }
      )
    }

    // Check if student email already used
    const existingStudent = await prisma.student.findUnique({
      where: { studentEmail },
    })

    if (existingStudent) {
      return NextResponse.json(
        { error: 'This student email is already registered' },
        { status: 400 }
      )
    }

    // Generate verification token
    const token = crypto.randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Store verification token with the user's OAuth email in the identifier field
    await prisma.verificationToken.create({
      data: {
        email: studentEmail, // The student email to verify
        token,
        expires,
      },
    })

    // Also store the mapping of who requested this
    // Update the student record to mark they requested verification for this email
    await prisma.student.updateMany({
      where: { email: session.user.email },
      data: { studentEmail: studentEmail },
    })

    // Send verification email
    await sendVerificationEmail(studentEmail, token)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Send verification error:', error)
    return NextResponse.json(
      { error: 'Failed to send verification email' },
      { status: 500 }
    )
  }
}
