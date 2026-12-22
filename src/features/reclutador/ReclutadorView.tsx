import Image from 'next/image'
import { JOBS } from '@/data/experiencia'
import { TrackedActionLink } from './TrackedActionLink'
import PrintButton from './PrintButton'
import type { RecruiterEvent } from '@/lib/observability/reclutador'

interface ReclutadorViewProps {
  dict: Record<string, string>
  language: 'es' | 'en'
}

const CERT_KEYS = [
  'certs.analyst',
  'certs.pm',
  'certs.ccna',
  'certs.cisco_cyber',
  'certs.english',
]

interface Action {
  href: string
  titleKey: string
  subKey: string
  event: RecruiterEvent
  external?: boolean
  download?: boolean
}

const ACTIONS: Action[] = [
  {
    href: 'https://linkedin.com/in/juanfpalacios',
    titleKey: 'reclutador.action.linkedin',
    subKey: 'reclutador.action.linkedin.sub',
    event: 'linkedin',
    external: true,
  },
  {
    href: '/CV-JuanFelipePalacios.pdf',
    titleKey: 'reclutador.action.cv',
    subKey: 'reclutador.action.cv.sub',
    event: 'cv',
    download: true,
  },
  {
    href: 'https://www.credly.com/users/juan-palacios.88e7ba6c/badges/credly',
    titleKey: 'reclutador.action.credly',
    subKey: 'reclutador.action.credly.sub',
    event: 'credly',
    external: true,
  },
]

const METRICS = [
  { valueKey: 'reclutador.metrics.years.value', labelKey: 'reclutador.metrics.years.label' },
  { valueKey: 'reclutador.metrics.certs.value', labelKey: 'reclutador.metrics.certs.label' },
  { valueKey: 'reclutador.metrics.companies.value', labelKey: 'reclutador.metrics.companies.label' },
  { valueKey: 'reclutador.metrics.areas.value', labelKey: 'reclutador.metrics.areas.label' },
]

const LINKEDIN_RECOMMENDATIONS_URL = 'https://www.linkedin.com/in/juanfpalacios/details/recommendations/'

const ACTION_CLASS =
  'flex flex-col rounded-xl border border-[var(--border-interactive)] px-3 py-2 transition-colors hover:border-[var(--blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]'

const STACK_SUMMARY = [
  {
    titleKey: 'stack.title.security',
    tags: [
      'stack.tag.siem',
      'stack.tag.firewalls',
      'stack.tag.iam',
      'stack.tag.iec',
      'stack.tag.purdue',
    ],
  },
  {
    titleKey: 'stack.title.network',
    tags: [
      'stack.tag.networks',
      'stack.tag.mpls',
      'stack.tag.mikrotik',
      'stack.tag.vsat',
      'stack.tag.vpn',
    ],
  },
  {
    titleKey: 'stack.title.cloud',
    tags: [
      'stack.tag.azure',
      'stack.tag.vmware',
      'stack.tag.windows',
      'stack.tag.ad',
      'stack.tag.linux',
    ],
  },
  {
    titleKey: 'stack.title.ot',
    tags: [
      'stack.tag.scada',
      'stack.tag.modbus',
      'stack.tag.opc',
      'stack.tag.dnp3',
      'stack.tag.edge',
    ],
  },
  {
    titleKey: 'stack.title.dev',
    tags: [
      'stack.tag.nextjs',
      'stack.tag.react',
      'stack.tag.tailwind',
      'stack.tag.ts',
      'stack.tag.vercel',
    ],
  },
  {
    titleKey: 'stack.title.ai',
    tags: [
      'stack.tag.python',
      'stack.tag.powerbi',
      'stack.tag.powershell',
      'stack.tag.kpi',
      'stack.tag.data_analysis',
    ],
  },
]

export default function ReclutadorView({ dict, language }: ReclutadorViewProps) {
  const label = (key: string, fallback?: string): string | undefined =>
    dict[key] || fallback || undefined

  const name = [dict['hero.title.first'], dict['hero.title.last']].filter(Boolean).join(' ')
  const role = label('hero.role')
  const tagline = label('hero.tagline')
  const printLabel = label('reclutador.print', language === 'es' ? 'Imprimir / Guardar PDF' : 'Print / Save PDF')
  const printHint = label('reclutador.print_hint') ?? ''
  const externalHint = label('reclutador.actions.external') ?? ''
  const metrics = METRICS.map((metric) => ({
    value: label(metric.valueKey),
    label: label(metric.labelKey),
  })).filter((metric) => metric.value && metric.label)
  const socialTitle = label('reclutador.social.title')
  const socialText = label('reclutador.social.text')
  const socialLink = label('reclutador.social.link')
  const qrLabel = label('reclutador.qr.label') ?? 'QR'
  const qrHint = label('reclutador.qr.hint') ?? ''

  return (
    <main
      id="main-content"
      data-lang={language}
      className="reclutador-page min-h-screen px-4 pt-20 pb-8 sm:px-6"
    >
      <div className="mx-auto grid max-w-6xl gap-3">
        <header
          id="reclutador-header"
          className="reclutador-block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Image
                src="/JuanPalacios.webp"
                alt={label('profile.photo_alt') ?? name ?? 'Juan Felipe Palacios'}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-full border border-[var(--border)] object-cover"
                priority
              />
              <div className="min-w-0">
                {name && <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{name}</h1>}
                {role && <p className="mt-0.5 text-sm font-semibold text-[var(--blue)]">{role}</p>}
                {tagline && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">{tagline}</p>}
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Neuquén, Argentina
                </p>
              </div>
            </div>
            {printLabel && <PrintButton label={printLabel} hint={printHint} />}
          </div>
        </header>

        {metrics.length > 0 && (
          <dl id="reclutador-metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="reclutador-block rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2"
              >
                <dd className="text-lg font-extrabold leading-tight text-foreground">{metric.value}</dd>
                <dt className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {metric.label}
                </dt>
              </div>
            ))}
          </dl>
        )}

        <div className="hidden print:flex reclutador-block items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <Image
            src="/qr-reclutador.svg"
            alt={qrLabel}
            width={88}
            height={88}
            className="h-24 w-24 shrink-0"
          />
          <div>
            <p className="text-sm font-bold text-foreground">{qrLabel}</p>
            {qrHint && <p className="text-xs text-muted-foreground">{qrHint}</p>}
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <section
            id="reclutador-exp"
            aria-labelledby="reclutador-exp-title"
            className="reclutador-block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 lg:col-span-2"
          >
            <h2 id="reclutador-exp-title" className="mb-3 text-base font-bold text-foreground">
              {label('reclutador.section.experience')}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {JOBS.map((job) => {
                const period = label(job.periodKey)
                const jobRole = label(job.roleKey)
                const achievements = job.achievements
                  .slice(0, 2)
                  .map((a) => label(a.textKey))
                  .filter(Boolean)
                return (
                  <article key={job.company} className="reclutador-block flex flex-col gap-1.5">
                    <h3 className="text-sm font-bold text-foreground">{job.company}</h3>
                    {jobRole && <p className="text-xs font-semibold text-[var(--blue)]">{jobRole}</p>}
                    {period && <p className="text-[11px] text-muted-foreground">{period}</p>}
                    {achievements.length > 0 && (
                      <ul className="list-disc space-y-0.5 pl-4 text-[11px] leading-relaxed text-muted-foreground">
                        {achievements.map((text) => (
                          <li key={text}>{text}</li>
                        ))}
                      </ul>
                    )}
                    {job.tags.length > 0 && (
                      <ul className="mt-1 flex flex-wrap gap-1">
                        {job.tags.slice(0, 5).map((tag) => {
                          const text = tag.startsWith('exp.tag.') ? label(tag) : tag
                          if (!text) return null
                          return (
                            <li
                              key={tag}
                              className="rounded-full border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-muted-foreground"
                            >
                              {text}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          <section
            id="reclutador-certs"
            aria-labelledby="reclutador-certs-title"
            className="reclutador-block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5"
          >
            <h2 id="reclutador-certs-title" className="mb-3 text-base font-bold text-foreground">
              {label('reclutador.section.certs')}
            </h2>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
              {CERT_KEYS.map((key) => {
                const text = label(key)
                if (!text) return null
                return <li key={key}>{text}</li>
              })}
            </ul>
          </section>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <section
            id="reclutador-stack"
            aria-labelledby="reclutador-stack-title"
            className="reclutador-block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 lg:col-span-2"
          >
            <h2 id="reclutador-stack-title" className="mb-3 text-base font-bold text-foreground">
              {label('reclutador.section.stack')}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {STACK_SUMMARY.map((group) => {
                const title = label(group.titleKey)
                const tags = group.tags.map((tag) => label(tag)).filter(Boolean)
                if (!title && tags.length === 0) return null
                return (
                  <div key={group.titleKey}>
                    {title && <h3 className="text-xs font-bold text-foreground">{title}</h3>}
                    {tags.length > 0 && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                        {tags.join(' · ')}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <section
            id="reclutador-actions"
            aria-labelledby="reclutador-actions-title"
            className="reclutador-block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5"
          >
            <h2 id="reclutador-actions-title" className="mb-3 text-base font-bold text-foreground">
              {label('reclutador.section.actions')}
            </h2>
            <ul className="grid gap-2">
              {ACTIONS.map((action) => (
                <li key={action.href}>
                  <TrackedActionLink
                    href={action.href}
                    event={action.event}
                    download={action.download}
                    external={action.external}
                    className={ACTION_CLASS}
                  >
                    <span className="text-xs font-semibold text-foreground">{label(action.titleKey)}</span>
                    <span className="text-[11px] text-muted-foreground">{label(action.subKey)}</span>
                    {action.external && externalHint && <span className="sr-only"> {externalHint}</span>}
                  </TrackedActionLink>
                </li>
              ))}
            </ul>
            {socialText && socialLink && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                {socialTitle && <p className="text-xs font-bold text-foreground">{socialTitle}</p>}
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{socialText}</p>
                <TrackedActionLink
                  href={LINKEDIN_RECOMMENDATIONS_URL}
                  event="linkedin"
                  external
                  className="mt-1 inline-block text-[11px] font-semibold text-[var(--blue)] hover:underline"
                >
                  {socialLink}
                </TrackedActionLink>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
