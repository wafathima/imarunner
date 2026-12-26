# Deployment (AWS reference)

## Components
| Component | AWS suggestion |
|---|---|
| Web (Next.js, `npm start`) | ECS Fargate service behind an Application Load Balancer (2+ tasks), or App Runner |
| Worker (`npm run worker`) | ECS Fargate service, 1–2 tasks (BullMQ coordinates schedules; concurrency via `WORKER_CONCURRENCY`) |
| PostgreSQL 16 | RDS (Multi-AZ, automated backups + PITR, `pg_trgm` is supported) |
| Redis 7 | ElastiCache (Redis OSS), TLS on |
| Secrets | AWS Secrets Manager / SSM Parameter Store → task environment |
| Uploads | S3 + CloudFront (enable the S3 adapter in `lib/storage.ts`) |
| CDN/HTTPS | CloudFront or ALB with ACM certificate; HSTS is sent by the app |
| Email | SES (SMTP credentials) |
| Region | `ap-south-1` (Mumbai) for Indian users and data locality |

## Steps
1. Build the image: `docker build -t runspec .` and push it to ECR.
2. Run migrations as a one-off task: `npx prisma migrate deploy`. Then run `npx tsx prisma/seed.ts` once for reference data.
3. Deploy the web service (port 3000, health check `/api/health`) and the worker service (`npm run worker`) from the same image.
4. Set the environment variables from `.env.example`. `APP_URL` must be the public https origin. Generate `SESSION_SECRET` with `openssl rand -base64 48`.
5. Create the first admin with `npm run admin:create`.
6. Configure integrations in /admin/integrations.

## Monitoring
- `/api/health` covers the database, Redis and the worker heartbeat. Point uptime checks and ALB health checks at it.
- The job dashboard (/admin/jobs) shows queue depth, failures and the heartbeat. Failed syncs alert admins by email.
- Error tracking: add Sentry (`@sentry/nextjs`) with `SENTRY_DSN`. The slot is reserved and shown in /admin/settings.
- APM: CloudWatch Container Insights or OpenTelemetry. Prisma query logs can be enabled with `log: ["query"]` when debugging.

## Security checklist
- [x] bcrypt (cost 12) password hashing, session tokens stored as SHA-256, HttpOnly/SameSite cookies (Secure in prod)
- [x] RBAC on every admin page and API, audit logging
- [x] CSRF origin check, CSP, HSTS, X-Frame-Options DENY, nosniff, referrer policy
- [x] zod validation on all inputs; Prisma parameterised queries (raw SQL uses tagged templates)
- [x] Sanitised markdown rendering (DOMPurify); JSON-LD escaped
- [x] Upload validation by magic bytes, size limit, random names, SVG refused
- [x] Rate limiting (Redis). Behind a proxy, make sure the proxy sets `X-Forwarded-For` and strips client-supplied values
- [x] Secrets only in env/secrets manager; `assertNoSecrets` guards integration config
- [ ] Before launch: legal review of privacy/terms templates, a penetration test, DPDP consent records review, Grievance Officer details
