import { createRemoteJWKSet, jwtVerify } from 'jose';
import { serve } from './serve.js';

let keys;
let keyUrl;
export default {
  async fetch(request, env) {
    if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.OWNER_EMAIL)
      return new Response(
        'Private practice access is awaiting configuration.',
        { status: 503 },
      );
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token) return new Response('Sign-in required.', { status: 403 });
    try {
      const issuer = 'https://' + env.ACCESS_TEAM_DOMAIN;
      const url = issuer + '/cdn-cgi/access/certs';
      if (!keys || url !== keyUrl) {
        keys = createRemoteJWKSet(new URL(url));
        keyUrl = url;
      }
      const { payload } = await jwtVerify(token, keys, {
        issuer,
        audience: env.ACCESS_AUD,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'email'],
      });
      if (
        String(payload.email).toLowerCase() !==
        env.OWNER_EMAIL.trim().toLowerCase()
      )
        return new Response('Access denied.', { status: 403 });
    } catch {
      return new Response('A valid sign-in is required.', { status: 403 });
    }
    return serve(request, env);
  },
};
