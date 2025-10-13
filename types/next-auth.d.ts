import 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      type: string
    }
  }

  interface User {
    type?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    type?: string
  }
}
