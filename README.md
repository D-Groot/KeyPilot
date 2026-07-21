# KeyPilot

## AI-Powered API Key Manager

**One secure place for every API key. One intelligent assistant to protect them all.**

---

## Overview

Modern developers rely on dozens of API keys every day. These credentials often end up scattered across `.env` files, desktop folders, cloud dashboards, browser notes, messaging apps, and multiple projects.

Managing them becomes increasingly difficult as projects grow, leading to forgotten secrets, duplicate credentials, accidental leaks, and security vulnerabilities.

**KeyPilot** solves this problem by providing a centralized, AI-powered platform for managing, analyzing, and protecting API keys throughout their lifecycle.

Unlike traditional secret managers that only store credentials, KeyPilot actively helps developers understand their security posture, detect risks, and respond quickly to potential incidents.

---

# The Problem

Developers commonly store secrets in places like:

```
Desktop
.env
.env.local
Notepad
Discord
Old Projects
Cloud Dashboards
```

As the number of projects increases, so do the risks.

Common issues include:

* Forgotten API keys
* Duplicate credentials
* Missing descriptions
* Keys shared across multiple applications
* Secrets committed into source code
* Difficult manual management
* Lack of visibility into security risks

---

# The Solution

KeyPilot transforms API key management into an intelligent developer experience.

Instead of simply storing secrets, it understands them.

```
                 +----------------------+
                 |      KeyPilot        |
                 +----------------------+

      OpenAI Key
      GitHub Token
      AWS Secret
      Stripe Key
      Firebase Key
      Supabase Key
      ...

      Everything in one place.
```

---

# Features

## 1. Centralized API Key Vault

Store every API key securely in one organized dashboard.

No more switching between folders, notes, or multiple `.env` files.

---

## 2. Automatic `.env` Import

Upload a `.env` file and KeyPilot automatically:

* Detects credentials
* Identifies providers
* Organizes keys
* Eliminates manual entry

Example

```
OPENAI_API_KEY=...
STRIPE_SECRET=...
AWS_SECRET=...
```

One upload.

Everything imported.

---

## 3. AI Security Analysis

Powered by **GPT-5.6**

After importing credentials, KeyPilot automatically performs a security assessment.

The AI evaluates:

* Security score
* Missing descriptions
* Stale credentials
* Shared secrets
* Risk level
* Improvement recommendations

Example

```
Security Score

72 / 100

Issues

• AWS Secret shared across multiple projects
• Stripe key not rotated
• OpenAI key missing description

Recommendations

Rotate AWS Secret

Rename OpenAI credential

Delete unused GitHub token
```

---

## 4. AI Assistant

Powered by **GPT-5.6**

Ask questions naturally.

Examples

```
Which keys are unused?

Which key belongs to my ecommerce app?

Show all production credentials.

Which key should I rotate first?
```

Instead of searching manually, developers simply ask.

---

## 5. Secret Leak Scanner

Upload a project folder or ZIP archive.

KeyPilot scans source code for exposed credentials.

Example output

```
OpenAI API Key

Location

src/chat.js

Risk

High

Recommendation

Move credential into .env
Rotate immediately
```

---

## 6. Emergency Mode

If an API key is compromised, KeyPilot performs an AI-powered impact analysis.

GPT-5.6 generates:

* Possible consequences
* Affected projects
* Recovery steps
* Estimated recovery effort

Helping developers respond within minutes instead of hours.

---

# Technology Stack

## Frontend

* React
* Vite
* Tailwind CSS

## Backend

* Node.js
* Express.js

## AI

OpenAI GPT-5.6

Used for:

* Security analysis
* Natural language querying
* Emergency response generation
* Intelligent recommendations

## Security Engine

* `.env` parser
* Secret scanner
* Pattern matching
* Risk evaluator

---

# Built with OpenAI Codex

One of the goals of this project was to explore AI-assisted software development.

The **entire application was developed using the OpenAI Codex Free Plan** during the OpenAI Build Week Hackathon.

Codex assisted us throughout the development lifecycle by helping with:

* Project architecture
* React components
* Backend APIs
* Prompt engineering
* Bug fixing
* Code refactoring
* Documentation
* Development acceleration

Rather than replacing developers, Codex acted as an AI pair programmer, allowing us to spend more time solving meaningful security problems.

---

# Why KeyPilot?

Traditional secret managers answer:

> "Where are my API keys?"

KeyPilot answers:

> "Are my API keys secure?"

That simple shift transforms KeyPilot from a storage solution into an AI Security Copilot for developers.

---

# Future Roadmap

* End-to-end encrypted synchronization
* One-click API key rotation
* GitHub & GitLab integrations
* Browser extension
* Team workspaces
* Continuous secret monitoring
* CI/CD security integration
* Compliance reports
* Enterprise dashboard
* Historical security analytics
* AI-powered proactive security recommendations

---

# OpenAI Build Week

This project was created for the **OpenAI Build Week Hackathon**.

We used:

* **OpenAI Codex Free Plan** to design, build, debug, and document the application.
* **GPT-5.6** to power intelligent security analysis, conversational search, and emergency recovery guidance.

KeyPilot demonstrates how AI can improve both **how software is built** and **how developers secure their applications**.
