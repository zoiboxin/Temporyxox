# Task ID: 6+7+settings — HR + CRM + Settings modules

## Agent
full-stack-developer (HR+CRM+Settings)

## Goal
Build three full modules with backend APIs for OryxOS:
1. HR Module — employees, departments, attendance, leave, payroll
2. CRM Module — customers, leads, deals pipeline, activities
3. Settings Module — user profile, workspace, preferences

## Tech Used
- Next.js 16 App Router + TypeScript 5
- Prisma ORM (SQLite) — `import { db } from '@/lib/db'`
- Auth: `import { getSessionFromCookie } from '@/lib/auth'`
- API helper: `import { api } from '@/lib/api-client'`
- TanStack Query for data fetching
- recharts for charts
- shadcn/ui (New York) components
- Microsoft Office 365 color theme, 4px border radius everywhere

## Status
In progress — see worklog.md for final stage summary.
