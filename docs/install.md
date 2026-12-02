# Install Sarissa

Sarissa is a browser-installable defensive planning workspace (PWA), not a bootable OS or a device security agent. It requires HTTPS and network access. No service worker, background scanning, elevated privileges or additional data caching is introduced.

Deploy the existing site/ directory using the existing hosting pipeline. Both configured hostnames can serve the same files, but browsers treat separate origins as separate app identities; use the preferred www hostname after HTTPS is verified.

- Windows, macOS, Linux, ChromeOS: in a supporting Chrome or Edge browser, use the browser's Install app option.
- Android: open the site in Chrome and use Install app or Add to home screen.
- iPhone/iPad: open in Safari, choose Share, Add to Home Screen, and Open as Web App if shown.
- macOS Safari: File > Add to Dock when supported.

Run `python3 tests/test_installability.py` and the existing website workflow. After deployment, verify HTTPS, manifest and icon HTTP responses, browser installation, standalone launch, all existing navigation and uninstall on target devices. No live installation is established by this change.
