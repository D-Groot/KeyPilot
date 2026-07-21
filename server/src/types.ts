export type Category =
  | 'API Key'
  | 'Access Token'
  | 'Secret Key'
  | 'Database URL'
  | 'OAuth Credential'
  | 'JWT Secret'

export type Environment = 'Development' | 'Testing' | 'Production'

export type User = {
  id: string
  name: string
  email: string
  passwordHash: string
  createdAt: string
}

export type Project = {
  id: string
  userId: string
  name: string
  description: string
  createdAt: string
}

export type Secret = {
  id: string
  projectId: string
  name: string
  encryptedValue: string
  category: Category
  environment: Environment
  description: string
  createdAt: string
  updatedAt: string
}

export type SecurityReport = {
  id: string
  projectId: string
  score: number
  summary: string
  recommendations: string[]
  createdAt: string
}