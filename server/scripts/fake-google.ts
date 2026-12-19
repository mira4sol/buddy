import { randomUUID } from 'crypto'
import http from 'http'
import { SignJWT, exportJWK, generateKeyPair } from 'jose'

export type FakeProfile = { sub: string; email: string; name: string; hd?: string; picture?: string; email_verified?: boolean }

/**
 * Stands in for Google's token and key endpoints, so sign-in can be tested end
 * to end. `issue` plays the person choosing an account: it returns the code
 * Google would send back.
 */
export const startFakeGoogle = async (clientId: string) => {
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'RS256', use: 'sig' }
  const codes = new Map<string, { profile: FakeProfile; nonce: string }>()

  const server = http.createServer((req, res) => {
    const send = (status: number, body: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
    if (req.url === '/certs') {
      send(200, { keys: [jwk] })
      return
    }
    let raw = ''
    req.on('data', (chunk: Buffer) => (raw += chunk.toString()))
    req.on('end', () => {
      const form = new URLSearchParams(raw)
      const code = form.get('code') ?? ''
      const issued = codes.get(code)
      codes.delete(code)
      if (!issued || !form.get('code_verifier')) {
        send(400, { error: 'invalid_grant' })
        return
      }
      const { profile, nonce } = issued
      void new SignJWT({ email_verified: true, ...profile, nonce })
        .setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuer('https://accounts.google.com')
        .setAudience(clientId)
        .setIssuedAt()
        .setExpirationTime('5m')
        .sign(privateKey)
        .then((id_token) => send(200, { id_token }))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('The fake Google has no port')
  return {
    url: `http://127.0.0.1:${address.port}`,
    issue: (profile: FakeProfile, nonce: string) => {
      const code = randomUUID()
      codes.set(code, { profile, nonce })
      return code
    },
    stop: () => server.close(),
  }
}
