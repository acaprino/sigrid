// A self-contained field note. The same document opens in the catalogue and in the local file demo.
export const FIELD_NOTE = `<!doctype html>
<html lang="en">
<head>
  <title>First light on the ridge</title>
  <style>
    body { margin: 0; background: #fcfaf4; color: #173c42; font: 16px/1.5 system-ui, sans-serif }
    svg { display: block; width: 100%; height: clamp(112px, 42vh, 220px) }
    article { max-width: 40em; margin: auto; padding: 24px 6% }
    small { font: bold 12px monospace; letter-spacing: .12em }
    h1 { font: 36px/1.1 Georgia, serif; margin: 12px 0 }
    p { margin: 0 }
  </style>
</head>
<body>
  <svg viewBox="0 0 800 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sunrise over the mountains">
    <rect width="800" height="200" fill="#f3d9b2"/>
    <circle cx="465" cy="82" r="44" fill="#fffae5"/>
    <path d="M0 64L95 92L212 50L331 108L410 87L512 121L630 67L687 86L800 36V200H0Z" fill="#ca8771"/>
    <path d="M0 42L123 113L199 95L339 147L458 115L548 139L694 100L800 123V200H0Z" fill="#657d7b"/>
    <path d="M0 160L146 129L360 174L462 163L617 113L800 69V200H0Z" fill="#28585c"/>
    <path d="M0 113L145 159L238 151L444 200H0Z" fill="#173c42"/>
  </svg>
  <article>
    <small>FIELD NOTES &nbsp; / &nbsp; 07</small>
    <h1>First light on the ridge</h1>
    <p>We reached the pass just before sunrise. Down in the valley, the last lights of the village were still on.</p>
  </article>
</body>
</html>`
