import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const existingEO = await prisma.eventOrganizer.findUnique({
      where: { email },
    })

    if (existingEO) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const eo = await prisma.eventOrganizer.create({
      data: {
        email,
        password: hashedPassword,
      },
    })

    return NextResponse.json({
      success: true,
      eoId: eo.id,
    })
  } catch (error) {
    console.error('EO signup error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
