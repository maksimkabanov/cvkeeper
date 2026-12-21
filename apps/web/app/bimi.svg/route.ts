export const dynamic = "force-static";

/**
 * The sign of the site (`app/icon.svg`) for the BIMI record of our mail domain (`deploy/README.md`): mail programs show
 * it next to the sender. They take only SVG Tiny PS, with a title and a solid background, and may cut it to a circle.
 */
const LOGO = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.2" baseProfile="tiny-ps" viewBox="0 0 40 40">
<title>cvkeeper</title>
<rect width="40" height="40" fill="#eff5f3"/>
<g transform="translate(8 8)"><rect x="8" y="2" width="13" height="17" rx="2.5" fill="#c3dddb"/><rect x="3" y="5" width="13" height="17" rx="2.5" fill="#0f766e"/><path d="M6.5 10h6M6.5 13.5h6M6.5 17h3.5" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/></g>
</svg>
`;

export const GET = () =>
  new Response(LOGO, {
    headers: {
      "Content-Type": "image/svg+xml",
      // The name has no hash: a new picture must get through within a day.
      "Cache-Control": "public, max-age=86400",
    },
  });
