import type { Express } from 'express'
import request from 'supertest'
import { appWithAllRoutes } from './testutils/appSetup'

let app: Express

beforeEach(() => {
  app = appWithAllRoutes({})
})

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET /developer-portal-v2', () => {
  it('should render landing page', () => {
    return request(app)
      .get('/developer-portal-v2')
      .expect(200)
      .expect('Content-Type', /html/)
      .expect(res => {
        expect(res.text).toContain('Developer Portal')
        expect(res.text).toContain('What are you here to do?')
        expect(res.text).toContain('Common tasks')
      })
  })
})
