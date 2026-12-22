/** Evaluated at the edge only. Never send a visitor's location to the client. */
const priorChoice = new Set([
  // EEA, including the outermost EU regions with distinct country codes.
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE", "IS", "LI", "NO", "AX", "GF", "GP", "MQ", "RE", "YT", "MF",
  // UK and Switzerland, Crown dependencies and other prior-choice markets.
  "GB", "UK", "CH", "IM", "GG", "JE", "GI", "TR", "CN", "VN",
]);

type LocationHint = { country?: string; regionCode?: string; isEUCountry?: string | boolean };

export function requiresChoice(cf?: LocationHint) {
  const country = cf?.country?.toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(country) || country === "XX" || country === "ZZ") return true;
  if (cf?.isEUCountry === true || cf?.isEUCountry === "1") return true;
  if (country === "CA" && (!cf?.regionCode || cf.regionCode.toUpperCase() === "QC")) return true;
  return priorChoice.has(country);
}

export function measurementResponse(cf?: LocationHint) {
  return Response.json({ ask: requiresChoice(cf) }, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex",
    },
  });
}
