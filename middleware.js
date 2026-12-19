/**
 * Single-hop redirects for legacy state URLs.
 *
 * Vercel applies the apex-to-www domain redirect and trailingSlash before
 * vercel.json redirects, which currently turns
 *   https://iceskatingnearyou.com/states/ohio
 * into three hops. Middleware runs early enough to send every variant
 * straight to https://www.iceskatingnearyou.com/{state}/.
 */
const STATE_PATH = /^\/states\/([a-z-]+)\/?$/;

export default function middleware(request) {
  const url = new URL(request.url);
  const match = url.pathname.match(STATE_PATH);
  if (!match) return;
  const destination = `https://www.iceskatingnearyou.com/${match[1]}/${url.search}`;
  return Response.redirect(destination, 301);
}

export const config = {
  matcher: ['/states/:state', '/states/:state/'],
};
