// Approximate visitor location from Vercel's IP geolocation headers, for the
// homepage "near you" carousel and the search page. No IP address is logged or returned.
export default function handler(req, res) {
  const h = req.headers;
  const decode = (v) => {
    if (!v) return null;
    try { return decodeURIComponent(String(v)); } catch (e) { return String(v); }
  };
  const num = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.statusCode = 200;
  res.end(JSON.stringify({
    city: decode(h['x-vercel-ip-city']),
    region: decode(h['x-vercel-ip-country-region']),
    country: decode(h['x-vercel-ip-country']),
    latitude: num(h['x-vercel-ip-latitude']),
    longitude: num(h['x-vercel-ip-longitude']),
  }));
}
