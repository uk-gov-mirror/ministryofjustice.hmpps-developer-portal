/* eslint-disable import/first */
/*
 * Do appinsights first as it does some magic instrumentation work, i.e. it affects other 'require's
 * In particular, applicationinsights automatically collects bunyan logs
 */
import { initialiseAppInsights, buildAppInsightsClient } from '../utils/azureAppInsights'
import applicationInfoSupplier from '../applicationInfo'
import logger from '../../logger'

const applicationInfo = applicationInfoSupplier()
initialiseAppInsights()
buildAppInsightsClient(applicationInfo)

import StrapiApiClient from './strapiApiClient'
import AlertsApiClient from './alertsApiClient'

function logProxyMode(): void {
  const proxyUrl =
    process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy
  const proxyMode = proxyUrl ? 'ENABLED' : 'DISABLED'
  const proxyEndpoint = proxyUrl ? 'configured' : 'not configured'

  logger.info(`Outbound proxy mode: ${proxyMode} (${proxyEndpoint})`)
}

export const dataAccess = () => {
  logProxyMode()

  return {
    applicationInfo,
    strapiApiClient: new StrapiApiClient(),
    alertsApiClient: new AlertsApiClient(),
  }
}

export type DataAccess = ReturnType<typeof dataAccess>

export { StrapiApiClient, AlertsApiClient }
