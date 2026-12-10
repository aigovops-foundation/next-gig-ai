# Third-party licenses

`index.html` inlines these libraries (base64, loaded as same-origin blobs) so the app needs no CDN
at run time. Their exact bytes are pinned by SHA-256 in [`scripts/vendor-lock.json`](scripts/vendor-lock.json),
and CI fails if the page and the lock file disagree.

| File | Library | Version | License | Upstream |
|---|---|---|---|---|
| `pdf.min.mjs` | PDF.js (pdfjs-dist legacy build) | 6.5.438 | Apache-2.0 | https://github.com/mozilla/pdf.js |
| `pdf.worker.min.mjs` | PDF.js worker (pdfjs-dist legacy build) | 6.5.438 | Apache-2.0 | https://github.com/mozilla/pdf.js |
| `mammoth.browser.min.js` | mammoth.js | 1.13.1 | BSD-2-Clause | https://github.com/mwilliamson/mammoth.js |

To update a library: replace its base64 in `index.html`, update its version and `sha256` in
`scripts/vendor-lock.json`, and say in the PR where the new bytes came from. The bytes above come
from the npm tarballs named in each lock entry's `source`, whose registry integrity hashes were
checked when they were vendored. `node scripts/check-advisories.mjs` asks the OSV database
(https://osv.dev) about every locked package version; CI runs it on each PR and weekly.

## PDF.js

Copyright 2022 Mozilla Foundation. Licensed under the Apache License, Version 2.0 (see
[LICENSE](LICENSE)). The library's own license notice is kept at the top of the inlined files.

## mammoth.js

```
Copyright (c) 2013, Michael Williamson
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Fonts

Fonts are served at run time by Google Fonts (fonts.googleapis.com, fonts.gstatic.com) under the
SIL Open Font License 1.1. They are not part of this repository.
