declare module '#auth-utils' {
  interface User {
    name: string
    role: 'admin'
  }

  interface UserSession {
    loggedInAt: number
  }
}

export {}
