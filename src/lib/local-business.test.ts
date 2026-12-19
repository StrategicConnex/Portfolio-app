import { describe, expect, it } from 'vitest'
import {
  LOCAL_BUSINESS_PROFILE,
  buildLocalBusinessJsonLd,
  type LocalBusinessProfile,
} from './local-business'

const VERIFIED: LocalBusinessProfile = {
  status: 'verified',
  name: 'Juan Felipe Palacios',
  locality: 'Neuquén',
  region: 'Neuquén',
  country: 'AR',
  streetAddress: 'Av. Siempre Viva 123',
  postalCode: '8300',
  telephone: '+54 299 1234567',
  geo: { latitude: -38.9516, longitude: -68.0591 },
  openingHours: ['Mo-Fr 09:00-18:00'],
}

const FORBIDDEN_PENDING = [
  'streetAddress',
  'GeoCoordinates',
  'latitude',
  'longitude',
  'openingHours',
  'telephone',
  'aggregateRating',
  'review',
]

describe('local-business NAP contract (fail-closed)', () => {
  it('starts pending with all sensitive fields null', () => {
    expect(LOCAL_BUSINESS_PROFILE.status).toBe('pending')
    expect(LOCAL_BUSINESS_PROFILE.streetAddress).toBeNull()
    expect(LOCAL_BUSINESS_PROFILE.postalCode).toBeNull()
    expect(LOCAL_BUSINESS_PROFILE.telephone).toBeNull()
    expect(LOCAL_BUSINESS_PROFILE.geo).toBeNull()
    expect(LOCAL_BUSINESS_PROFILE.openingHours).toBeNull()
  })

  it('returns null while pending and leaks no LocalBusiness fields', () => {
    const ld = buildLocalBusinessJsonLd(LOCAL_BUSINESS_PROFILE)
    expect(ld).toBeNull()

    const serialized = JSON.stringify(ld)
    expect(serialized).toBe('null')
    for (const key of FORBIDDEN_PENDING) {
      expect(serialized).not.toContain(key)
    }
  })

  it('builds a valid LocalBusiness schema only when verified and complete', () => {
    const ld = buildLocalBusinessJsonLd(VERIFIED)
    expect(ld).not.toBeNull()
    expect(ld).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: 'Juan Felipe Palacios',
      telephone: '+54 299 1234567',
      openingHours: ['Mo-Fr 09:00-18:00'],
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Av. Siempre Viva 123',
        addressLocality: 'Neuquén',
        addressRegion: 'Neuquén',
        postalCode: '8300',
        addressCountry: 'AR',
      },
      geo: { '@type': 'GeoCoordinates', latitude: -38.9516, longitude: -68.0591 },
    })
  })

  it.each([
    ['missing name', { name: '' }],
    ['missing locality', { locality: '   ' }],
    ['missing region', { region: '' }],
    ['missing country', { country: '' }],
    ['missing streetAddress', { streetAddress: null }],
    ['missing postalCode', { postalCode: null }],
    ['missing telephone', { telephone: null }],
  ] satisfies Array<[string, Partial<LocalBusinessProfile>]>)(
    'returns null when verified but %s',
    (_label, patch) => {
      expect(buildLocalBusinessJsonLd({ ...VERIFIED, ...patch })).toBeNull()
    },
  )

  it('returns null with partial or out-of-range geo', () => {
    expect(buildLocalBusinessJsonLd({ ...VERIFIED, geo: null })).toBeNull()
    expect(
      buildLocalBusinessJsonLd({
        ...VERIFIED,
        geo: { latitude: -38.95 } as unknown as LocalBusinessProfile['geo'],
      }),
    ).toBeNull()
    expect(
      buildLocalBusinessJsonLd({
        ...VERIFIED,
        geo: { latitude: 91, longitude: -68 },
      }),
    ).toBeNull()
    expect(
      buildLocalBusinessJsonLd({
        ...VERIFIED,
        geo: { latitude: Number.NaN, longitude: -68 },
      }),
    ).toBeNull()
  })

  it('returns null with missing or invalid openingHours', () => {
    expect(buildLocalBusinessJsonLd({ ...VERIFIED, openingHours: null })).toBeNull()
    expect(buildLocalBusinessJsonLd({ ...VERIFIED, openingHours: [] })).toBeNull()
    expect(buildLocalBusinessJsonLd({ ...VERIFIED, openingHours: [''] })).toBeNull()
  })

  it.each([
    ['name', { name: 'OWNER-PENDING' }],
    ['locality', { locality: 'Example City' }],
    ['region', { region: 'dummy region' }],
    ['streetAddress', { streetAddress: 'Calle pendiente 123' }],
    ['postalCode', { postalCode: 'EXAMPLE' }],
    ['telephone', { telephone: 'pendiente' }],
    ['openingHours', { openingHours: ['Mo-Fr OWNER-PENDING'] }],
  ] satisfies Array<[string, Partial<LocalBusinessProfile>]>)(
    'rejects placeholder tokens in %s',
    (_label, patch) => {
      expect(buildLocalBusinessJsonLd({ ...VERIFIED, ...patch })).toBeNull()
    },
  )
})
