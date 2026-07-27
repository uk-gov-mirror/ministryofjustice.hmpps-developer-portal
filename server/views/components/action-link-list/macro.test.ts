import nunjucks from 'nunjucks'

describe('appActionLinkList', () => {
  describe('appActionLinkList()', () => {
    let env: nunjucks.Environment

    const render = (params: Record<string, unknown>): string =>
      env.renderString(
        '{% from "components/action-link-list/macro.njk" import appActionLinkList %}{{ appActionLinkList(params) }}',
        { params },
      )

    beforeEach(() => {
      env = nunjucks.configure([
        'server/views',
        'node_modules/govuk-frontend/dist/',
        'node_modules/@ministryofjustice/frontend/',
      ])
    })

    it('should render a list item with title and href for each entry', () => {
      // Arrange
      const params = {
        items: [
          { title: 'Find a team', href: '/teams' },
          { title: 'Check service health', href: '/health' },
        ],
      }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('app-action-link-list__item')
      expect(output).toContain('href="/teams"')
      expect(output).toContain('Find a team')
      expect(output).toContain('href="/health"')
      expect(output).toContain('Check service health')
    })

    it('should render the description paragraph when a description is provided', () => {
      // Arrange
      const params = { items: [{ title: 'Find a team', href: '/teams', description: 'Catalogue of teams' }] }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('app-action-link-list__description')
      expect(output).toContain('Catalogue of teams')
    })

    it('should omit the description paragraph when no description is provided', () => {
      // Arrange
      const params = { items: [{ title: 'Find a team', href: '/teams' }] }

      // Act
      const output = render(params)

      // Assert
      expect(output).not.toContain('app-action-link-list__description')
    })

    it('should render a chevron svg for each item', () => {
      // Arrange
      const params = { items: [{ title: 'Find a team', href: '/teams' }] }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('app-action-link-list__chevron')
      expect(output).toContain('<svg')
    })

    it('should append extra classes to the list when classes are provided', () => {
      // Arrange
      const params = { items: [] as { title: string; href: string }[], classes: 'app-extra' }

      // Act
      const output = render(params)

      // Assert
      expect(output).toContain('<ul class="app-action-link-list app-extra">')
    })
  })
})
