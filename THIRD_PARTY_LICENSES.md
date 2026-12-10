# Third-party licenses

`index.html` inlines these libraries (base64, loaded as same-origin blobs) so the app needs no CDN
at run time. Their exact bytes are pinned by SHA-256 in [`scripts/vendor-lock.json`](scripts/vendor-lock.json),
and CI fails if the page and the lock file disagree.

| File | Library | Version | License | Upstream |
|---|---|---|---|---|
| `pdf.min.js` | PDF.js | 2.16.105 | Apache-2.0 | https://github.com/mozilla/pdf.js |
| `pdf.worker.min.js` | PDF.js worker | 2.16.105 | Apache-2.0 | https://github.com/mozilla/pdf.js |
| `mammoth.browser.min.js` | mammoth.js | 1.6.0 | BSD-2-Clause | https://github.com/mwilliamson/mammoth.js |

To update a library: replace its base64 in `index.html`, update its version and `sha256` in
`scripts/vendor-lock.json`, and say in the PR where the new bytes came from.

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

`index.html` uses the fonts already on the reader's device and loads no web fonts. The optional
`floot-app/` template imports Red Hat Display, Red Hat Text and JetBrains Mono from Google Fonts
(fonts.googleapis.com, fonts.gstatic.com) under the SIL Open Font License 1.1; they are not part of
this repository.
