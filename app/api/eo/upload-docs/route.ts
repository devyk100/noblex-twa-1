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

    if (!eo) {
      return NextResponse.json({ error: 'EO account not found' }, { status: 404 })
    }

    const formData = await req.formData()
    const files = formData.getAll('documents') as File[]

    if (files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const uploadedUrls: string[] = []

    // Upload each file to S3
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer())
      const fileName = `eo-docs/${eo.id}/${Date.now()}-${file.name}`
      
      const url = await uploadToS3(buffer, fileName, file.type)
      uploadedUrls.push(url)

      // Store document reference in database
      await prisma.document.create({
        data: {
          url,
          organizerId: eo.id,
        },
      })
    }

    return NextResponse.json({
      success: true,
      urls: uploadedUrls,
    })
  } catch (error) {
    console.error('Document upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload documents' },
      { status: 500 }
    )
  }
}
