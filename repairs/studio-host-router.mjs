/**
 * Candidate Cloudflare Worker entrypoint for KavisMart static assets.
 * PREVIEW ONLY: do not deploy until the existing Worker entrypoint and
 * asset manifest are reviewed. Requires an ASSETS binding and worker-first
 * routing in the existing deployment configuration.
 *
 * Preserves account authentication, RLS, WAF and all non-Studio hosts.
 */
export default {
  async fetch(request, env) {
    if (!env?.ASSETS?.fetch) {
      return new Response('Static asset binding unavailable', { status: 503 });
    }
    const url = new URL(request.url);
    if (
      url.hostname.toLowerCase() === 'studio.kavismart.com' &&
      (url.pathname === '/' || url.pathname === '/index.html') &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      url.pathname = '/studio.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  }
};
