import json, re, struct, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "site"

class Installability(unittest.TestCase):
    def test_manifest_and_links(self):
        m = json.loads((ROOT / "manifest.webmanifest").read_text())
        html = (ROOT / "index.html").read_text()
        self.assertIn('rel="manifest" href="/manifest.webmanifest"', html)
        self.assertIn('rel="apple-touch-icon" href="/assets/install-192.png"', html)
        self.assertEqual(m["display"], "standalone")
        self.assertEqual(m["start_url"], "/")
        self.assertEqual(m["scope"], "/")
        self.assertEqual(m["id"], "/")
        self.assertEqual({i["sizes"] for i in m["icons"]}, {"192x192", "512x512"})
        for i in m["icons"]:
            data = (ROOT / i["src"].lstrip("/")).read_bytes()
            self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n")
            width, height = struct.unpack(">II", data[16:24])
            self.assertEqual(i["sizes"], f"{width}x{height}")
    def test_security_boundary(self):
        headers = (ROOT / "_headers").read_text()
        for rule in ("manifest-src 'self'", "connect-src 'none'", "script-src 'self'", "frame-ancestors 'none'"):
            self.assertIn(rule, headers)
        self.assertNotIn("serviceWorker.register", (ROOT / "index.html").read_text())
        self.assertNotIn("serviceWorker.register", (ROOT / "assets/app.js").read_text())

if __name__ == "__main__":
    unittest.main()
