import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.redirect(new URL('/student/verify?error=invalid', req.url))
    }

    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
    })

    if (!verificationToken) {
      return NextResponse.redirect(new URL('/student/verify?error=invalid', req.url))
    }

    if (verificationToken.expires < new Date()) {
      await prisma.verificationToken.delete({ where: { token } })
      return NextResponse.redirect(new URL('/student/verify?error=expired', req.url))
    }

    // Update the student who has this studentEmail to mark it as verified
    await prisma.student.updateMany({
      where: {
        studentEmail: verificationToken.email,
        studentEmailVerified: false,
      },
      data: {
        studentEmailVerified: true,
      },
    })

    // Delete used token
    await prisma.verificationToken.delete({ where: { token } })

    // Just show success page, don't redirect to onboarding
    return NextResponse.redirect(new URL('/student/verify?success=true', req.url))
  } catch (error) {
    console.error('Verify email error:', error)
    return NextResponse.redirect(new URL('/student/verify?error=failed', req.url))
  }
}
