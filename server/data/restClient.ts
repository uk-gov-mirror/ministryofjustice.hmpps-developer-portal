import { Readable } from 'stream'
import superagent from 'superagent'
import Agent, { HttpsAgent } from 'agentkeepalive'
import { HttpProxyAgent } from 'http-proxy-agent'
import { HttpsProxyAgent } from 'https-proxy-agent'

import logger from '../../logger'
import sanitiseError from '../sanitisedError'
import { ApiConfig } from '../config'
import type { UnsanitisedError } from '../sanitisedError'

interface GetRequest {
  path?: string
  query?: string
  headers?: Record<string, string>
  responseType?: string
  raw?: boolean
}

interface PostRequest {
  path?: string
  headers?: Record<string, string>
  responseType?: string
  data?: Record<string, unknown>
  raw?: boolean
}

interface StreamRequest {
  path?: string
  headers?: Record<string, string>
  errorLogger?: (e: UnsanitisedError) => void
}

export default class RestClient {
  agent: Agent | HttpsAgent | HttpProxyAgent<string> | HttpsProxyAgent<string>

  constructor(
    private readonly name: string,
    private readonly config: ApiConfig,
    private readonly token: string,
  ) {
    const getEnvValue = (envVarName?: string): string | undefined => {
      if (!envVarName) return undefined
      return process.env[envVarName] || process.env[envVarName.toLowerCase()]
    }

    const isHttpsTarget = config.url.startsWith('https')

    if (config.useProxy === false) {
      this.agent = isHttpsTarget ? new HttpsAgent(config.agent) : new Agent(config.agent)
      logger.info(`Proxy bypass enabled for ${this.name}; using direct connection`)
      return
    }

    const scopedHttpsProxy = getEnvValue(config.proxyHttpsEnvVar)
    const scopedHttpProxy = getEnvValue(config.proxyHttpEnvVar)
    const globalHttpsProxy = process.env.HTTPS_PROXY || process.env.https_proxy
    const globalHttpProxy = process.env.HTTP_PROXY || process.env.http_proxy

    const hasScopedProxyConfig = Boolean(scopedHttpsProxy || scopedHttpProxy)

    const effectiveHttpsProxy = hasScopedProxyConfig
      ? scopedHttpsProxy || scopedHttpProxy
      : globalHttpsProxy || globalHttpProxy
    const effectiveHttpProxy = hasScopedProxyConfig
      ? scopedHttpProxy || scopedHttpsProxy
      : globalHttpProxy || globalHttpsProxy

    const proxyUrl = isHttpsTarget ? effectiveHttpsProxy : effectiveHttpProxy

    if (proxyUrl) {
      this.agent = config.url.startsWith('https') ? new HttpsProxyAgent(proxyUrl) : new HttpProxyAgent(proxyUrl)
      logger.info(`Using proxy for ${this.name} via ${proxyUrl}`)
      return
    }

    this.agent = config.url.startsWith('https') ? new HttpsAgent(config.agent) : new Agent(config.agent)
    logger.info(`Proxy not configured for ${this.name}; using direct connection`)
  }

  private apiUrl() {
    return this.config.url
  }

  private timeoutConfig() {
    return this.config.timeout
  }

  private requestDiagnostics(path: string, query = '') {
    return {
      targetUrl: `${this.apiUrl()}${path}`,
      query,
      timeoutResponseMs: this.timeoutConfig().response,
      timeoutDeadlineMs: this.timeoutConfig().deadline,
      proxyBypassed: this.config.useProxy === false,
      proxyConfigured: Boolean(
        process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy,
      ),
      apiScopedProxyConfigured: Boolean(
        (this.config.proxyHttpsEnvVar &&
          (process.env[this.config.proxyHttpsEnvVar] || process.env[this.config.proxyHttpsEnvVar.toLowerCase()])) ||
        (this.config.proxyHttpEnvVar &&
          (process.env[this.config.proxyHttpEnvVar] || process.env[this.config.proxyHttpEnvVar.toLowerCase()])),
      ),
    }
  }

  async get<T>({ path = null, query = '', headers = {}, responseType = '', raw = false }: GetRequest): Promise<T> {
    logger.info(this.requestDiagnostics(path, query), `Get calling ${this.name}`)
    try {
      const result = await superagent
        .get(`${this.apiUrl()}${path}`)
        .agent(this.agent)
        .retry(2, (err, res) => {
          if (err) logger.error(`Retry handler found API error with ${err.code} ${err.message}`)
          return undefined // retry handler only for logging retries, not to influence retry logic
        })
        .query(query)
        .auth(this.token, { type: 'bearer' })
        .set(headers)
        .responseType(responseType)
        .timeout(this.timeoutConfig())

      return raw ? (result as T) : result.body
    } catch (error) {
      const sanitisedError = sanitiseError(error)
      logger.warn({ ...sanitisedError, query }, `Error calling ${this.name}, path: '${path}', verb: 'GET'`)
      throw sanitisedError
    }
  }

  async post<T>({
    path = null,
    headers = {},
    responseType = '',
    data = {},
    raw = false,
  }: PostRequest = {}): Promise<T> {
    logger.info(this.requestDiagnostics(path), `Post calling ${this.name}`)
    try {
      const result = await superagent
        .post(`${this.apiUrl()}${path}`)
        .send(data)
        .agent(this.agent)
        .retry(2, (err, res) => {
          if (err) logger.error(`Retry handler found API error with ${err.code} ${err.message}`)
          return undefined // retry handler only for logging retries, not to influence retry logic
        })
        .auth(this.token, { type: 'bearer' })
        .set(headers)
        .responseType(responseType)
        .timeout(this.timeoutConfig())

      return raw ? (result as T) : result.body
    } catch (error) {
      const sanitisedError = sanitiseError(error)
      logger.warn({ ...sanitisedError }, `Error calling ${this.name}, path: '${path}', verb: 'POST'`)
      throw sanitisedError
    }
  }

  async stream({ path = null, headers = {} }: StreamRequest = {}): Promise<unknown> {
    logger.info(this.requestDiagnostics(path), `Stream calling ${this.name}`)
    return new Promise((resolve, reject) => {
      superagent
        .get(`${this.apiUrl()}${path}`)
        .agent(this.agent)
        .auth(this.token, { type: 'bearer' })
        .retry(2, (err, res) => {
          if (err) logger.error(`Retry handler found API error with ${err.code} ${err.message}`)
          return undefined // retry handler only for logging retries, not to influence retry logic
        })
        .timeout(this.timeoutConfig())
        .set(headers)
        .end((error, response) => {
          if (error) {
            logger.warn(sanitiseError(error), `Error calling ${this.name}`)
            reject(error)
          } else if (response) {
            const s = new Readable()
            // eslint-disable-next-line no-underscore-dangle
            s._read = () => {}
            s.push(response.body)
            s.push(null)
            resolve(s)
          }
        })
    })
  }
}
