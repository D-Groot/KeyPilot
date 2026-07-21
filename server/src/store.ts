import crypto from 'node:crypto'
import type { Project, Secret, SecurityReport, User } from './types.js'

const now = () => new Date().toISOString()

export const store = {
  users: [] as User[],
  projects: [] as Project[],
  secrets: [] as Secret[],
  reports: [] as SecurityReport[],
}

export function createId() {
  return crypto.randomUUID()
}

export function seedDemoData(userId: string) {
  if (store.projects.length > 0) {
    return
  }

  const demoProjectId = createId()
  store.projects.push({
    id: demoProjectId,
    userId,
    name: 'AI Chatbot',
    description: 'Demo project seeded for the KeyPilot MVP.',
    createdAt: now(),
  })

  store.secrets.push(
    {
      id: createId(),
      projectId: demoProjectId,
      name: 'OPENAI_API_KEY',
      encryptedValue: encryptValue('demo-openai-secret'),
      category: 'API Key',
      environment: 'Production',
      description: 'OpenAI access used by the chat assistant.',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: createId(),
      projectId: demoProjectId,
      name: 'STRIPE_SECRET_KEY',
      encryptedValue: encryptValue('demo-stripe-secret'),
      category: 'Secret Key',
      environment: 'Development',
      description: 'Stripe test secret for local checkout flows.',
      createdAt: now(),
      updatedAt: now(),
    },
  )

  store.reports.push({
    id: createId(),
    projectId: demoProjectId,
    score: 86,
    summary: 'Moderate risk with a few stale and duplicate credentials.',
    recommendations: ['Rotate old credentials', 'Add missing descriptions', 'Remove duplicate secrets'],
    createdAt: now(),
  })
}

export function encryptValue(value: string) {
  return Buffer.from(value).toString('base64')
}

export function decryptValue(value: string) {
  return Buffer.from(value, 'base64').toString('utf8')
}