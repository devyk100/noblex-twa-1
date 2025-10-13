import sgMail from '@sendgrid/mail'

sgMail.setApiKey(process.env.SENDGRID_API_KEY!)

export async function sendVerificationEmail(email: string, token: string) {
  const verificationUrl = `${process.env.NEXTAUTH_URL}/api/student/verify-email?token=${token}`
  
  const msg = {
    to: email,
    from: process.env.SENDGRID_FROM_EMAIL!,
    subject: 'Verify your Noblex student email',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Verify Your Student Email</h2>
        <p>Click the link below to verify your student email address:</p>
        <a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px;">
          Verify Email
        </a>
        <p style="margin-top: 20px; color: #666;">This link will expire in 24 hours.</p>
        <p style="color: #666;">If you didn't request this verification, please ignore this email.</p>
        <p style="margin-top: 20px; color: #999; font-size: 12px;">Or copy this link: ${verificationUrl}</p>
      </div>
    `,
    trackingSettings: {
      clickTracking: {
        enable: false,
      },
    },
  }

  await sgMail.send(msg)
}
