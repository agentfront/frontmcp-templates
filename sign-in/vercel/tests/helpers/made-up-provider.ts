import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createServer } from 'node:http';

/** What the provider says about somebody. */
export type Account = Record<string, unknown> & { sub: string };

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** An OpenID provider without passwords, for tests only: it signs in whoever `signInAs` named last. */
export async function openMadeUpProvider(port: number) {
  const issuer = `http://localhost:${port}`;
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'made-up', use: 'sig', alg: 'RS256' };
  const codes = new Map<string, { account: Account; nonce: string | null; client: string | null }>();
  const accounts = new Map<string, Account>();
  let current: Account = { sub: 'nobody' };

  function signIdToken(claims: object): string {
    const words = `${encode({ alg: 'RS256', kid: jwk.kid, typ: 'JWT' })}.${encode(claims)}`;
    return `${words}.${sign('sha256', Buffer.from(words), privateKey).toString('base64url')}`;
  }

  const metadata = {
    issuer,
    authorization_endpoint: `${issuer}/authorize`,
    token_endpoint: `${issuer}/token`,
    userinfo_endpoint: `${issuer}/userinfo`,
    jwks_uri: `${issuer}/jwks`,
    response_types_supported: ['code'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post'],
  };

  const server = createServer(async (request, response) => {
    const url = new URL(request.url!, issuer);
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const form = new URLSearchParams(Buffer.concat(chunks).toString());
    const answer = (status: number, body: unknown) => void response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));

    switch (url.pathname) {
      case '/.well-known/openid-configuration':
        return answer(200, metadata);
      case '/jwks':
        return answer(200, { keys: [jwk] });
      case '/authorize': {
        const code = randomUUID();
        codes.set(code, { account: current, nonce: url.searchParams.get('nonce'), client: url.searchParams.get('client_id') });
        const back = new URL(url.searchParams.get('redirect_uri')!);
        back.searchParams.set('code', code);
        back.searchParams.set('state', url.searchParams.get('state')!);
        return void response.writeHead(302, { location: back.href }).end();
      }
      case '/token': {
        const grant = codes.get(form.get('code') ?? '');
        if (!grant) return answer(400, { error: 'invalid_grant' });
        codes.delete(form.get('code')!);
        const now = Math.floor(Date.now() / 1000);
        const accessToken = randomUUID();
        accounts.set(accessToken, grant.account);
        const idToken = signIdToken({ iss: issuer, aud: grant.client, iat: now, exp: now + 3600, auth_time: now, ...(grant.nonce && { nonce: grant.nonce }), ...grant.account });
        return answer(200, { access_token: accessToken, token_type: 'Bearer', expires_in: 3600, id_token: idToken });
      }
      case '/userinfo': {
        const account = accounts.get((request.headers.authorization ?? '').slice('Bearer '.length));
        return account ? answer(200, account) : answer(401, {});
      }
      default:
        return answer(404, {});
    }
  });
  await new Promise<void>((resolve) => server.listen(port, resolve));

  return { issuer, signInAs: (account: Account) => void (current = account), close: () => server.close() };
}

const [, , port, account] = process.argv;
if (import.meta.main && port) (await openMadeUpProvider(Number(port))).signInAs(JSON.parse(account!) as Account);
