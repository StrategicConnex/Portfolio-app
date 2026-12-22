import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import ReclutadorView from './ReclutadorView'
import { translations } from '@/context/translations'

const LINKEDIN_URL = 'https://linkedin.com/in/juanfpalacios'
const CV_URL = '/CV-JuanFelipePalacios.pdf'
const CREDLY_URL = 'https://www.credly.com/users/juan-palacios.88e7ba6c/badges/credly'

describe('ReclutadorView', () => {
  it('renders a single h1', () => {
    render(<ReclutadorView dict={translations.es} language="es" />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('shows the three jobs', () => {
    render(<ReclutadorView dict={translations.es} language="es" />)
    for (const company of [
      'YPY Oilfield Services',
      'Oilfield Production Services SRL',
      'Exterran Argentina SRL',
    ]) {
      expect(screen.getByText(company)).toBeDefined()
    }
  })

  it.each(['es', 'en'] as const)('shows the five certifications (%s)', (lang) => {
    render(<ReclutadorView dict={translations[lang]} language={lang} />)
    for (const key of [
      'certs.analyst',
      'certs.pm',
      'certs.ccna',
      'certs.cisco_cyber',
      'certs.english',
    ]) {
      expect(screen.getByText(translations[lang][key])).toBeDefined()
    }
  })

  it('shows the six stack groups', () => {
    const { container } = render(<ReclutadorView dict={translations.es} language="es" />)
    const stack = container.querySelector('#reclutador-stack')
    expect(stack).not.toBeNull()
    const headings = stack!.querySelectorAll('h3')
    expect(headings).toHaveLength(6)
  })

  it('shows the three actions with exact hrefs and download on the CV', () => {
    const { container } = render(<ReclutadorView dict={translations.es} language="es" />)
    const linkedin = container.querySelector(`a[href="${LINKEDIN_URL}"]`)
    const cv = container.querySelector(`a[href="${CV_URL}"]`)
    const credly = container.querySelector(`a[href="${CREDLY_URL}"]`)
    expect(linkedin).not.toBeNull()
    expect(cv).not.toBeNull()
    expect(credly).not.toBeNull()
    expect(cv!.hasAttribute('download')).toBe(true)
    expect(linkedin!.getAttribute('target')).toBe('_blank')
    expect(credly!.getAttribute('target')).toBe('_blank')
  })

  it('changes the print button text with the language', () => {
    const { unmount } = render(<ReclutadorView dict={translations.es} language="es" />)
    expect(screen.getByRole('button', { name: 'Imprimir / Guardar PDF' })).toBeDefined()
    unmount()
    render(<ReclutadorView dict={translations.en} language="en" />)
    expect(screen.getByRole('button', { name: 'Print / Save PDF' })).toBeDefined()
  })

  it('never shows raw keys with an empty dict and keeps the section anchors', () => {
    const { container } = render(<ReclutadorView dict={{}} language="es" />)
    expect(container.textContent ?? '').not.toMatch(/reclutador\.|exp\.|certs\.|stack\./)
    for (const id of ['reclutador-exp', 'reclutador-certs', 'reclutador-stack', 'reclutador-actions']) {
      expect(container.querySelector(`#${id}`)).not.toBeNull()
    }
  })
})
