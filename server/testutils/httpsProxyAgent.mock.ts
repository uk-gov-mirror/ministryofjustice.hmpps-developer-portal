/* eslint-disable import/prefer-default-export */
import { HttpsAgent } from 'agentkeepalive'

export class HttpsProxyAgent extends HttpsAgent {
  constructor(_proxy: string) {
    super({ keepAlive: true })
  }
}
