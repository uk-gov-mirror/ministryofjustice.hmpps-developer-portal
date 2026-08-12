/* eslint-disable import/prefer-default-export */
import Agent from 'agentkeepalive'

export class HttpProxyAgent extends Agent {
  constructor(_proxy: string) {
    super({ keepAlive: true })
  }
}
