# Security Policy

## Supported versions

Only the latest `main` branch is supported.

## Reporting a vulnerability

If you find a security issue in this project, please report it privately:

- Email: palacios_juan@hotmail.com
- Subject: `[SECURITY] portfolio-app — <short description>`

Please include:

- A description of the issue and its impact.
- Steps to reproduce (or a proof of concept).
- The affected URL or component.

Do not open a public issue or pull request for security vulnerabilities. I will acknowledge receipt within 7 days and aim to release a fix within 30 days.

## Scope

In scope: the Next.js application, the Express API server (`server/`), and the CI/CD configuration.

Out of scope: third-party services (OpenRouter, Resend, Upstash, Vercel, SCAudit) and their own security posture.

## Secret hygiene

- Never commit `.env`, `.env.local`, or any file containing API keys.
- Rotate any key that is accidentally committed immediately.
- `hooks.json` is gitignored; do not commit it.