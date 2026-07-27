import { Router } from 'express'

import type { Services } from '../services'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function routes(services: Services): Router {
  const router = Router()

  router.get('/', (req, res) => {
    res.render('pages/developerPortalV2/landing', { title: 'Developer Portal' })
  })

  return router
}
