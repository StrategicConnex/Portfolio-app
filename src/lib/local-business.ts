import { SITE } from './constants'

/**
 * NAP contract for the service-area business (spec Phase 3, §4.3).
 *
 * Pending values live only in this non-rendered config module. The layout does
 * not import the builder; it stays `null` until the owner supplies verified
 * data and flips `status` to `'verified'`. Placeholders never reach the HTML.
 */
export type NapStatus = 'pending' | 'verified'

export interface LocalBusinessProfile {
  status: NapStatus
  name: string
  locality: string
  region: string
  country: string
  streetAddress: string | null
  postalCode: string | null
  telephone: string | null
  geo: { latitude: number; longitude: number } | null
  openingHours: string[] | null
}

export const LOCAL_BUSINESS_PROFILE: LocalBusinessProfile = {
  status: 'pending',
  name: SITE.name,
  locality: 'Neuquén',
  region: 'Neuquén',
  country: 'AR',
  streetAddress: null,
  postalCode: null,
  telephone: null,
  geo: null,
  openingHours: null,
}

const PLACEHOLDER_TOKENS = ['owner-pending', 'example', 'dummy', 'pendiente']

function isPlaceholder(value: string): boolean {
  const normalized = value.toLowerCase()
  return PLACEHOLDER_TOKENS.some((token) => normalized.includes(token))
}

function isUsableString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !isPlaceholder(value)
}

function isValidGeo(
  geo: LocalBusinessProfile['geo'],
): geo is { latitude: number; longitude: number } {
  return (
    geo !== null &&
    typeof geo === 'object' &&
    Number.isFinite(geo.latitude) &&
    Number.isFinite(geo.longitude) &&
    geo.latitude >= -90 &&
    geo.latitude <= 90 &&
    geo.longitude >= -180 &&
    geo.longitude <= 180
  )
}

function isValidOpeningHours(
  hours: LocalBusinessProfile['openingHours'],
): hours is string[] {
  return Array.isArray(hours) && hours.length > 0 && hours.every((h) => isUsableString(h))
}

/**
 * Returns a complete LocalBusiness JSON-LD object only when the profile is
 * verified and every field is usable. Any missing, empty, partial or
 * placeholder value fails closed (`null`), never a partial schema.
 */
export function buildLocalBusinessJsonLd(
  profile: LocalBusinessProfile,
): Record<string, unknown> | null {
  if (profile.status !== 'verified') return null
  if (
    !isUsableString(profile.name) ||
    !isUsableString(profile.locality) ||
    !isUsableString(profile.region) ||
    !isUsableString(profile.country)
  ) {
    return null
  }
  if (
    !isUsableString(profile.streetAddress) ||
    !isUsableString(profile.postalCode) ||
    !isUsableString(profile.telephone)
  ) {
    return null
  }
  if (!isValidGeo(profile.geo)) return null
  if (!isValidOpeningHours(profile.openingHours)) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${SITE.url}/#local-business`,
    name: profile.name,
    url: SITE.url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: profile.streetAddress,
      addressLocality: profile.locality,
      addressRegion: profile.region,
      postalCode: profile.postalCode,
      addressCountry: profile.country,
    },
    telephone: profile.telephone,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: profile.geo.latitude,
      longitude: profile.geo.longitude,
    },
    openingHours: profile.openingHours,
  }
}
