# Sarissa website — V11 visual canon

The `site/` directory is the standalone static Cloudflare Pages front door. Its artwork and layout come from the user-approved `sarissa-screen-fixed-v11.html`. The site contains local, synthetic event review, non-executing planning, local decisions and downloadable records. Access requests are unsubmitted drafts; there is no real identity provider, external action, or live data collection. This does not change `skill v1`, the archival registry, the manual handoff contract, or execution authorization. Production hosting does not imply operational security capability.

Build: none. Cloudflare Pages output: `site/`. Rollback: revert the website-only commit or select a previous known-good Pages deployment. No DNS or Access-policy changes required.

## Narrated welcome and public discovery

The home page keeps the V11 artwork and offers a narrated welcome with a visible play/pause control. The public `/explore/` guide explains authorized cybersecurity assessment, evidence, priorities, and remediation handoff in plain language and links to the existing fictional scenarios. Product mission and current public preview capabilities are stated separately. The home and guide declare their own canonical URLs; the sitemap lists only these public routes. The narrator is synthetic, not a testimonial. The welcome script was rendered locally with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), using the af_heart voice in one continuous take. The deployed asset needs no third-party player, tracking, account, browser microphone or network request outside the site.

The sanctuary’s water, waterfalls, foliage and energy still move when enabled. Their drawing loop stops when the browser tab is hidden or the visitor requests reduced motion. The welcome attempts to start on the first visible homepage load. If the browser requires a gesture, Play intro is available immediately. Pause is visible during playback. Deep links and the standalone guide never attempt autoplay; closing the transcript, leaving the welcome, or hiding the tab pauses playback.
