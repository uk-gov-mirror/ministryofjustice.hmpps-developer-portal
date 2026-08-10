import { expect, test } from '@playwright/test'
import { resetStubs, stubFor } from '../mockApis/wiremock'

test.describe('Snyk scan detail page', () => {
  test.beforeEach(async () => {
    await resetStubs()
  })

  test('shows the latest successful scan when multiple scan records match component and environment', async ({
    request,
  }) => {
    await stubFor({
      priority: 1,
      request: {
        method: 'GET',
        urlPath: '/serviceCatalogue/v1/snyk-scans',
        queryParameters: {
          'filters[name][$eq]': { equalTo: 'hmpps-example-service' },
          'filters[environment_name][$eq]': { equalTo: 'prod' },
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          data: [
            {
              id: 101,
              documentId: 'old-scan',
              name: 'hmpps-example-service',
              environment_name: 'prod',
              scan_status: 'Succeeded',
              build_image_tag: '2026-05-28.496.b6375d4',
              image_id: 'ghcr.io/ministryofjustice/hmpps-example-service:2026-05-28.496.b6375d4',
              snyk_scan_timestamp: '2026-08-07T21:25:30.000Z',
              critical_fixable: 1,
            },
            {
              id: 102,
              documentId: 'new-scan',
              name: 'hmpps-example-service',
              environment_name: 'prod',
              scan_status: 'Succeeded',
              build_image_tag: '2026-08-10.861.5ba0bc9',
              image_id: 'ghcr.io/ministryofjustice/hmpps-example-service:2026-08-10.861.5ba0bc9',
              snyk_scan_timestamp: '2026-08-10T07:27:29.000Z',
              critical_fixable: 0,
            },
          ],
          meta: {
            pagination: {
              page: 1,
              pageSize: 2,
              pageCount: 1,
              total: 2,
            },
          },
        },
      },
    })

    const response = await request.get('/snyk-scans/hmpps-example-service/environments/prod')
    const html = await response.text()

    expect(response.ok()).toBe(true)
    expect(html).toContain('Build Image Tag:</strong> 2026-08-10.861.5ba0bc9')
    expect(html).toContain('Image ID:</strong> ghcr.io/ministryofjustice/hmpps-example-service:2026-08-10.861.5ba0bc9')
    expect(html).not.toContain('Build Image Tag:</strong> 2026-05-28.496.b6375d4')
  })
})
