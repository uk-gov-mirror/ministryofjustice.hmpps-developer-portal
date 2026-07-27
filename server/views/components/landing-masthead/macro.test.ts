import nunjucks from 'nunjucks'

describe('appLandingMasthead', () => {
  describe('appLandingMasthead()', () => {
    let env: nunjucks.Environment

    const render = (params: Record<string, unknown>): string =>
      env.renderString(
        '{% from "components/landing-masthead/macro.njk" import appLandingMasthead %}{{ appLandingMasthead(params) }}',
        { params },
      )

    beforeEach(() => {
      env = nunjucks.configure([
        'server/views',
        'node_modules/govuk-frontend/dist/',
        'node_modules/@ministryofjustice/frontend/',
      ])
    })

    it('should render the title when no search is provided', () => {
      // Arrange
      const params = { title: 'Developer Portal' }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('app-landing-masthead__title')
      expect(output).toContain('Developer Portal')
    })

    it('should render the caption above the title when a caption is provided', () => {
      // Arrange
      const params = { title: 'Developer Portal', caption: 'HM Prison & Probation Service' }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('app-landing-masthead__caption')
      expect(output).toContain('HM Prison &amp; Probation Service')
    })

    it('should not render the caption when caption is omitted', () => {
      // Arrange
      const params = { title: 'Developer Portal' }

      // Act
      const output = render(params)

      // Assert
      expect(output).not.toContain('app-landing-masthead__caption')
    })

    it('should not render the search form when search is omitted', () => {
      // Arrange
      const params = { title: 'Developer Portal' }

      // Act
      const output = render(params)

      // Assert
      expect(output).not.toContain('app-landing-masthead__search')
      expect(output).not.toContain('<form')
    })

    it('should render the search form with action and default input name when search is provided', () => {
      // Arrange
      const params = {
        title: 'Developer Portal',
        search: { action: '/search', placeholder: 'Search for a service, team, product, alert…' },
      }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('<form')
      expect(output).toContain('action="/search"')
      expect(output).toContain('placeholder="Search for a service, team, product, alert…"')
      expect(output).toContain('name="q"')
    })
  })
})
