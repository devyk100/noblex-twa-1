import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
    CredentialsProvider({
      name: 'EO Credentials',
      id: 'eo-credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const eo = await prisma.eventOrganizer.findUnique({
          where: { email: credentials.email },
        })

        if (!eo) {
          return null
        }

        const isValid = await bcrypt.compare(credentials.password, eo.password)

        if (!isValid) {
          return null
        }

        return {
          id: eo.id,
          email: eo.email,
          name: eo.name,
          type: 'eo',
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        // Check if email ends with @student.nitw.ac.in
        if (user.email?.endsWith('@student.nitw.ac.in')) {
          return false // Don't allow student emails for OAuth
        }

        // Create or update student
        const existingStudent = await prisma.student.findUnique({
          where: { email: user.email! },
        })

        if (!existingStudent) {
          await prisma.student.create({
            data: {
              email: user.email!,
              name: user.name,
              profilePic: user.image,
            },
          })
        }
      }
      return true
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.type = token.type as string
      }
      return session
    },
    async jwt({ token, user }) {
      if (user) {
        token.type = (user as any).type || 'student'
      }
      return token
    },
  },
  pages: {
    signIn: '/auth/signin',
  },
  session: {
    strategy: 'jwt',
  },
})

export { handler as GET, handler as POST }
