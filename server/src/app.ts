import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import { z } from 'zod'
import OpenAI from 'openai'
import { prisma } from './db.js'
import { decryptValue, encryptValue } from './store.js'

type AuthUser = {
  id: string
  name: string
  email: string
  passwordHash: string
  createdAt: Date
}

const jwtSecret = process.env.JWT_SECRET ?? 'dev-only-secret'
const upload = multer({ storage: multer.memoryStorage() })
const app = express()

app.use(cors())
app.use(express.json({ limit: '1mb' }))

const authSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(8),
})

const projectSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(2),
})

const secretSchema = z.object({
  name: z.string().min(2),
  value: z.string().min(1),
  category: z.enum(['API Key', 'Access Token', 'Secret Key', 'Database URL', 'OAuth Credential', 'JWT Secret']),
  environment: z.enum(['Development', 'Testing', 'Production']),
  description: z.string().min(2),
})

const analyzeSchema = z.object({
  projectId: z.string().min(1),
})

const chatSchema = z.object({
  projectId: z.string().min(1),
  message: z.string().min(2),
})

const publicProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional().default(''),
})

const publicSecretSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  environment: z.string().min(1),
  description: z.string().optional().default(''),
})

const publicAnalyzeSchema = z.object({
  project: publicProjectSchema,
  secrets: z.array(publicSecretSchema),
})

const publicChatSchema = z.object({
  project: publicProjectSchema,
  secrets: z.array(publicSecretSchema),
  question: z.string().min(2),
})

const publicLeakSchema = z.object({
  fileName: z.string().min(1),
  source: z.string().min(1).max(200_000),
})

const publicEmergencySchema = z.object({
  keyName: z.string().min(1),
  projects: z.array(publicProjectSchema),
  secrets: z.array(publicSecretSchema),
})

const publicMonitoringSchema = z.object({
  projects: z.array(publicProjectSchema),
  secrets: z.array(publicSecretSchema),
})

const categories = ['API Key', 'Access Token', 'Secret Key', 'Database URL', 'OAuth Credential', 'JWT Secret'] as const
const environments = ['Development', 'Testing', 'Production'] as const
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null
const aiModel = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'

function toPublicUser(user: AuthUser) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt.toISOString() }
}

function getToken(payload: { userId: string }) {
  return jwt.sign(payload, jwtSecret, { expiresIn: '24h' })
}

function localReport(projectName: string, secrets: Array<{ name: string; description: string }>) {
  const duplicates = secrets.length - new Set(secrets.map((secret) => secret.name)).size
  const missingDescriptions = secrets.filter((secret) => !secret.description.trim()).length
  const score = Math.max(40, 100 - secrets.length * 2 - duplicates * 8 - missingDescriptions * 5)
  return {
    score,
    summary: secrets.length
      ? `Tracking ${projectName} with ${secrets.length} secrets.`
      : `Create secrets for ${projectName} to generate a stronger report.`,
    recommendations: [
      secrets.length ? 'Rotate production secrets on a schedule.' : 'Import a .env file first.',
      missingDescriptions ? 'Add descriptions to each secret.' : 'Descriptions look complete.',
      duplicates ? 'Remove duplicate secret names.' : 'No duplicate names detected.',
    ],
  }
}

function localAnswer(projectName: string, secrets: Array<{ name: string; description: string }>, question: string) {
  const text = question.toLowerCase()
  if (text.includes('risky')) return secrets.length ? `Most risky in ${projectName}: ${secrets.slice(0, 2).map((secret) => secret.name).join(', ')}` : 'No secrets exist yet.'
  if (text.includes('unused')) return 'Usage telemetry is not collected yet, but unlabelled secrets should be reviewed first.'
  if (text.includes('name')) return 'Use service + environment naming, such as OPENAI_CHATBOT_PROD_KEY.'
  return `I found ${secrets.length} secrets in ${projectName}.`
}

async function requireAuth(request: express.Request, response: express.Response, next: express.NextFunction) {
  const header = request.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return response.status(401).json({ message: 'Missing authorization token.' })
  }

  try {
    const payload = jwt.verify(header.slice(7), jwtSecret) as { userId: string }
    const user = await prisma.user.findUnique({ where: { id: payload.userId } })
    if (!user) {
      return response.status(401).json({ message: 'Invalid token.' })
    }

    request.user = user
    return next()
  } catch {
    return response.status(401).json({ message: 'Invalid token.' })
  }
}

app.post('/api/auth/register', async (request, response) => {
  const result = authSchema.safeParse(request.body)
  if (!result.success) {
    return response.status(400).json({ message: 'Invalid registration payload.', issues: result.error.issues })
  }

  const email = result.data.email.toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return response.status(409).json({ message: 'Email already registered.' })
  }

  const user = await prisma.user.create({
    data: {
      name: result.data.name ?? 'KeyPilot User',
      email,
      passwordHash: await bcrypt.hash(result.data.password, 10),
    },
  })

  return response.status(201).json({ token: getToken({ userId: user.id }), user: toPublicUser(user) })
})

app.post('/api/auth/login', async (request, response) => {
  const result = authSchema.safeParse(request.body)
  if (!result.success) {
    return response.status(400).json({ message: 'Invalid login payload.', issues: result.error.issues })
  }

  const user = await prisma.user.findUnique({ where: { email: result.data.email.toLowerCase() } })
  if (!user || !(await bcrypt.compare(result.data.password, user.passwordHash))) {
    return response.status(401).json({ message: 'Invalid credentials.' })
  }

  return response.json({ token: getToken({ userId: user.id }), user: toPublicUser(user) })
})

app.get('/api/auth/profile', requireAuth, (request, response) => {
  return response.json({ user: toPublicUser(request.user!) })
})

app.get('/api/projects', requireAuth, (request, response) => {
  void (async () => {
    const projects = await prisma.project.findMany({ where: { userId: request.user!.id }, orderBy: { createdAt: 'desc' } })
    response.json({ projects })
  })()
})

app.post('/api/projects', requireAuth, (request, response) => {
  void (async () => {
    const result = projectSchema.safeParse(request.body)
    if (!result.success) {
      response.status(400).json({ message: 'Invalid project payload.', issues: result.error.issues })
      return
    }

    const project = await prisma.project.create({
      data: {
        userId: request.user!.id,
        name: result.data.name,
        description: result.data.description,
      },
    })

    response.status(201).json({ project })
  })()
})

app.put('/api/projects/:id', requireAuth, (request, response) => {
  void (async () => {
    const result = projectSchema.partial().safeParse(request.body)
    if (!result.success) {
      response.status(400).json({ message: 'Invalid project payload.', issues: result.error.issues })
      return
    }

    const projectId = String(request.params.id)
    const project = await prisma.project.findFirst({ where: { id: projectId, userId: request.user!.id } })
    if (!project) {
      response.status(404).json({ message: 'Project not found.' })
      return
    }

    const updatedProject = await prisma.project.update({
      where: { id: project.id },
      data: {
        name: result.data.name ?? project.name,
        description: result.data.description ?? project.description,
      },
    })

    response.json({ project: updatedProject })
  })()
})

app.delete('/api/projects/:id', requireAuth, (request, response) => {
  void (async () => {
    const projectId = String(request.params.id)
    const project = await prisma.project.findFirst({ where: { id: projectId, userId: request.user!.id } })
    if (!project) {
      response.status(404).json({ message: 'Project not found.' })
      return
    }

    await prisma.project.delete({ where: { id: project.id } })
    response.status(204).send()
  })()
})

app.get('/api/projects/:id/secrets', requireAuth, (request, response) => {
  void (async () => {
    const projectId = String(request.params.id)
    const project = await prisma.project.findFirst({ where: { id: projectId, userId: request.user!.id } })
    if (!project) {
      response.status(404).json({ message: 'Project not found.' })
      return
    }

    const secrets = await prisma.secret.findMany({ where: { projectId: project.id }, orderBy: { createdAt: 'desc' } })
    response.json({ secrets })
  })()
})

app.post('/api/projects/:id/secrets', requireAuth, (request, response) => {
  void (async () => {
    const projectId = String(request.params.id)
    const project = await prisma.project.findFirst({ where: { id: projectId, userId: request.user!.id } })
    if (!project) {
      response.status(404).json({ message: 'Project not found.' })
      return
    }

    const result = secretSchema.safeParse(request.body)
    if (!result.success) {
      response.status(400).json({ message: 'Invalid secret payload.', issues: result.error.issues })
      return
    }

    const secret = await prisma.secret.create({
      data: {
        projectId: project.id,
        name: result.data.name,
        encryptedValue: encryptValue(result.data.value),
        category: result.data.category,
        environment: result.data.environment,
        description: result.data.description,
      },
    })

    response.status(201).json({ secret })
  })()
})

app.put('/api/secrets/:id', requireAuth, (request, response) => {
  void (async () => {
    const result = secretSchema.partial().safeParse(request.body)
    if (!result.success) {
      response.status(400).json({ message: 'Invalid secret payload.', issues: result.error.issues })
      return
    }

    const secretId = String(request.params.id)
    const secret = await prisma.secret.findUnique({ where: { id: secretId } })
    if (!secret) {
      response.status(404).json({ message: 'Secret not found.' })
      return
    }

    const updatedSecret = await prisma.secret.update({
      where: { id: secret.id },
      data: {
        name: result.data.name ?? secret.name,
        encryptedValue: result.data.value ? encryptValue(result.data.value) : secret.encryptedValue,
        category: result.data.category ?? secret.category,
        environment: result.data.environment ?? secret.environment,
        description: result.data.description ?? secret.description,
      },
    })

    response.json({ secret: updatedSecret })
  })()
})

app.delete('/api/secrets/:id', requireAuth, (request, response) => {
  void (async () => {
    const secretId = String(request.params.id)
    const secret = await prisma.secret.findUnique({ where: { id: secretId } })
    if (!secret) {
      response.status(404).json({ message: 'Secret not found.' })
      return
    }

    await prisma.secret.delete({ where: { id: secret.id } })
    response.status(204).send()
  })()
})

app.post('/api/import/env', requireAuth, upload.single('file'), (request, response) => {
  const rawContent = request.file?.buffer.toString('utf8') ?? (typeof request.body?.content === 'string' ? request.body.content : '')
  const detected = rawContent
    .split(/\r?\n/)
    .map((line: string) => line.trim())
    .filter(Boolean)
    .filter((line: string) => line.includes('='))
    .map((line: string) => {
      const [name, ...rest] = line.split('=')
      return {
        name: name.trim(),
        value: rest.join('=').trim(),
      }
    })

  const duplicates = detected
    .map((secret: { name: string }) => secret.name)
    .filter((name: string, index: number, list: string[]) => list.indexOf(name) !== index)

  return response.json({
    count: detected.length,
    detected,
    duplicates,
  })
})

app.post('/api/ai/analyze', requireAuth, (request, response) => {
  void (async () => {
    const result = analyzeSchema.safeParse(request.body)
    if (!result.success) {
      response.status(400).json({ message: 'Invalid analyze payload.', issues: result.error.issues })
      return
    }

    const project = await prisma.project.findFirst({ where: { id: result.data.projectId, userId: request.user!.id } })
    if (!project) {
      response.status(404).json({ message: 'Project not found.' })
      return
    }

    const projectSecrets = await prisma.secret.findMany({ where: { projectId: project.id } })
    const duplicates = new Set(projectSecrets.map((secret: { name: string }) => secret.name))
    const score = Math.max(55, 95 - projectSecrets.length - duplicates.size)

    const report = await prisma.securityReport.create({
      data: {
        projectId: project.id,
        score,
        summary: 'Risk is manageable, but a few secrets need better descriptions and rotation.',
        recommendations: [
          'Rename secrets with project-scoped context',
          'Rotate stale API keys',
          'Remove duplicates before sharing access',
        ],
      },
    })

    response.json({ report })
  })()
})

app.post('/api/ai/chat', requireAuth, (request, response) => {
  void (async () => {
    const result = chatSchema.safeParse(request.body)
    if (!result.success) {
      response.status(400).json({ message: 'Invalid chat payload.', issues: result.error.issues })
      return
    }

    const project = await prisma.project.findFirst({ where: { id: result.data.projectId, userId: request.user!.id } })
    if (!project) {
      response.status(404).json({ message: 'Project not found.' })
      return
    }

    const projectSecrets = await prisma.secret.findMany({ where: { projectId: project.id } })
    const prompt = result.data.message.toLowerCase()

    let reply = 'I can help analyze the project metadata, usage patterns, and security posture.'

    if (prompt.includes('risky')) {
      reply = `The riskiest secrets are ${projectSecrets.slice(0, 2).map((secret: { name: string }) => secret.name).join(', ') || 'none yet'}. Rotate the oldest credentials first.`
    } else if (prompt.includes('unused')) {
      reply = 'No usage telemetry is wired yet, but secrets without descriptions or project references should be reviewed first.'
    } else if (prompt.includes('name')) {
      reply = 'Prefer names that include the service, scope, and environment, for example OPENAI_CHATBOT_PROD_KEY.'
    }

    response.json({
      answer: reply,
      sources: projectSecrets.map((secret: { name: string; description: string; encryptedValue: string }) => ({ name: secret.name, description: secret.description, valuePreview: decryptValue(secret.encryptedValue).slice(0, 4) })),
    })
  })()
})

app.post('/api/ai/analyze/public', async (request, response) => {
  const result = publicAnalyzeSchema.safeParse(request.body)
  if (!result.success) {
    return response.status(400).json({ message: 'Invalid analyze payload.', issues: result.error.issues })
  }

  if (!openai) {
    return response.status(503).json({ message: 'AI service is not configured. Add OPENAI_API_KEY to server/.env.' })
  }

  try {
    const completion = await openai.chat.completions.create({
      model: aiModel,
      messages: [
        { role: 'system', content: 'You are KeyPilot, a practical API-key security analyst. Return only valid JSON: {"score": number 0-100, "summary": string, "recommendations": string[]}. Use only the supplied metadata. Identify missing ownership, ambiguous names, production exposure, duplicate names, and likely stale credentials. Give 3-5 specific, prioritized recommendations. Never invent secret values or claim usage telemetry that is not provided.' },
        { role: 'user', content: JSON.stringify({ project: result.data.project, secrets: result.data.secrets.map(({ name, category, environment, description }) => ({ name, category, environment, description })) }) },
      ],
      response_format: { type: 'json_object' },
    })

    const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as { score?: number; summary?: string; recommendations?: string[] }
    return response.json({
      report: {
        id: crypto.randomUUID(),
        projectId: result.data.project.id,
        score: typeof parsed.score === 'number' ? Math.min(100, Math.max(0, parsed.score)) : 0,
        summary: parsed.summary ?? 'AI returned an incomplete report. Run the analysis again.',
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        createdAt: new Date().toISOString(),
      },
    })
  } catch {
    return response.status(502).json({ message: 'AI report generation failed. Check the server key and try again.' })
  }
})

app.post('/api/ai/chat/public', async (request, response) => {
  const result = publicChatSchema.safeParse(request.body)
  if (!result.success) {
    return response.status(400).json({ message: 'Invalid chat payload.', issues: result.error.issues })
  }

  if (!openai) {
    return response.status(503).json({ message: 'AI service is not configured. Add OPENAI_API_KEY to server/.env.' })
  }

  try {
    const completion = await openai.chat.completions.create({
      model: aiModel,
      messages: [
        { role: 'system', content: 'You are KeyPilot’s API-key security copilot. Answer the user’s question directly using only the supplied workspace metadata. Be concrete: mention the relevant key names and project context, explain uncertainty when data is absent, and end with one practical next step. Do not expose or request key values. Do not claim telemetry, provider-console access, or rotation dates unless the metadata explicitly includes it.' },
        { role: 'user', content: JSON.stringify({ project: result.data.project, secrets: result.data.secrets.map(({ name, category, environment, description }) => ({ name, category, environment, description })), question: result.data.question }) },
      ],
    })

    const answer = completion.choices[0]?.message?.content?.trim()
    if (!answer) return response.status(502).json({ message: 'AI returned an empty chat response. Please try again.' })
    return response.json({ answer })
  } catch {
    return response.status(502).json({ message: 'AI chat failed. Check the server key and try again.' })
  }
})

app.post('/api/ai/leak-scan/public', async (request, response) => {
  const result = publicLeakSchema.safeParse(request.body)
  if (!result.success) return response.status(400).json({ message: 'Invalid scan payload.' })
  const findings = detectLeaks(result.data.source, result.data.fileName)
  if (!openai) return response.status(503).json({ message: 'AI service is not configured. Add OPENAI_API_KEY to server/.env.' })
  if (!findings.length) return response.json({ findings, summary: 'No credential patterns detected in the source you supplied.' })
  try {
    const completion = await openai.chat.completions.create({
      model: aiModel,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are a security analyst. Return JSON only: {"summary": string, "findings": [{"key": string, "location": string, "risk": "High"|"Medium"|"Low", "detail": string}]}. Do not return secret values.' },
        { role: 'user', content: JSON.stringify({ fileName: result.data.fileName, detected: findings }) },
      ],
    })
    const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as { summary?: string; findings?: unknown[] }
    return response.json({ summary: parsed.summary ?? `${findings.length} potential secrets found.`, findings: Array.isArray(parsed.findings) ? parsed.findings : findings })
  } catch { return response.json({ findings, summary: `${findings.length} potential secrets found.` }) }
})

app.post('/api/ai/emergency/public', async (request, response) => {
  const result = publicEmergencySchema.safeParse(request.body)
  if (!result.success) return response.status(400).json({ message: 'Invalid emergency payload.' })
  const affectedProjects = result.data.projects.filter((project) => result.data.secrets.some((secret) => secret.name.toLowerCase().includes(serviceName(result.data.keyName)) && secret.description.toLowerCase().includes(project.name.toLowerCase())))
  const fallback = { impact: `Unauthorized use of ${result.data.keyName} may continue until it is revoked.`, affectedProjects: (affectedProjects.length ? affectedProjects : result.data.projects.slice(0, 3)).map((project) => project.name), steps: [`Rotate ${result.data.keyName} at its provider.`, 'Update the protected environment variables.', 'Redeploy and verify affected applications.'], recoveryMinutes: 10 }
  if (!openai) return response.status(503).json({ message: 'AI service is not configured. Add OPENAI_API_KEY to server/.env.' })
  try {
    const completion = await openai.chat.completions.create({ model: aiModel, response_format: { type: 'json_object' }, messages: [
      { role: 'system', content: 'Return concise JSON only: {"impact": string, "affectedProjects": string[], "steps": string[], "recoveryMinutes": number}. Give safe incident-response guidance. Never include secret values.' },
      { role: 'user', content: JSON.stringify({ keyName: result.data.keyName, projects: result.data.projects, secrets: result.data.secrets.map(({ name, category, environment, description }) => ({ name, category, environment, description })) }) },
    ] })
    const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as Partial<typeof fallback>
    return response.json({ ...fallback, ...parsed, affectedProjects: Array.isArray(parsed.affectedProjects) ? parsed.affectedProjects : fallback.affectedProjects, steps: Array.isArray(parsed.steps) ? parsed.steps : fallback.steps })
  } catch { return response.status(502).json({ message: 'AI emergency analysis failed. Please try again.' }) }
})

app.post('/api/ai/monitor/public', async (request, response) => {
  const result = publicMonitoringSchema.safeParse(request.body)
  if (!result.success) return response.status(400).json({ message: 'Invalid monitoring payload.' })
  const stale = result.data.secrets.filter((secret) => secret.environment === 'Production' || !secret.description.trim())
  const fallback = { health: Math.max(48, 96 - stale.length * 9 - result.data.secrets.length), alerts: stale.slice(0, 4).map((secret) => ({ title: `${secret.name} needs review`, detail: !secret.description.trim() ? 'Missing ownership or purpose details.' : 'Production credential should be checked for rotation.', severity: !secret.description.trim() ? 'Medium' : 'High' })), checkedAt: new Date().toISOString() }
  if (!openai) return response.status(503).json({ message: 'AI service is not configured. Add OPENAI_API_KEY to server/.env.' })
  try {
    const completion = await openai.chat.completions.create({ model: aiModel, response_format: { type: 'json_object' }, messages: [
      { role: 'system', content: 'Return JSON only: {"health": number, "alerts": [{"title": string, "detail": string, "severity": "High"|"Medium"|"Low"}]}. Assess secret metadata only. Never ask for or expose secret values.' },
      { role: 'user', content: JSON.stringify({ projects: result.data.projects, secrets: result.data.secrets.map(({ name, category, environment, description }) => ({ name, category, environment, description })) }) },
    ] })
    const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as Partial<typeof fallback>
    return response.json({ ...fallback, ...parsed, alerts: Array.isArray(parsed.alerts) ? parsed.alerts : fallback.alerts, checkedAt: new Date().toISOString() })
  } catch { return response.status(502).json({ message: 'AI monitoring check failed. Please try again.' }) }
})

function serviceName(keyName: string) { return keyName.toLowerCase().replace(/(_api|_secret|_access|_key|token)/g, '').replace(/[^a-z0-9]/g, '') }

function detectLeaks(source: string, fileName: string) {
  const patterns: Array<[RegExp, string, 'High' | 'Medium', string]> = [
    [/(sk-(?:live|proj|test)?[_-]?[a-zA-Z0-9-]{8,})/, 'OpenAI / Stripe key', 'High', 'A credential is embedded directly in source code.'],
    [/(AIza[a-zA-Z0-9_-]{6,})/, 'Firebase API key', 'Medium', 'A Firebase credential is present in project source.'],
    [/(AKIA[0-9A-Z]{8,})/, 'AWS access key', 'High', 'AWS access credentials should be rotated and removed from source.'],
    [/(ghp_[a-zA-Z0-9]{8,})/, 'GitHub token', 'High', 'A GitHub personal access token is visible in source.'],
  ]
  return source.split(/\r?\n/).flatMap((line, index) => patterns.filter(([pattern]) => pattern.test(line)).map(([, key, risk, detail]) => ({ key, risk, detail, location: `${fileName}:${index + 1}` })))
}

app.get('/api/health', (_request, response) => {
  return response.json({ ok: true })
})

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

export default app
