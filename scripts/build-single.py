#!/usr/bin/env python3
"""Inline css/js/icons from www/ into one self-contained HTML file."""
import re, base64, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent / 'www'
html = (root / 'index.html').read_text()
def css(m):
    return '<style>' + (root / m.group(1)).read_text() + '</style>'
def js(m):
    return '<script>' + (root / m.group(1)).read_text().replace('</script', '<\\/script') + '</script>'
html = re.sub(r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>', css, html)
html = re.sub(r'<script[^>]+src="([^"]+)"[^>]*></script>', js, html)
icon = 'data:image/png;base64,' + base64.b64encode((root / 'icons/icon-192.png').read_bytes()).decode()
html = re.sub(r'<link[^>]+rel="(?:apple-touch-icon|icon)"[^>]*>', '<link rel="icon" href="%s">' % icon, html)
html = re.sub(r'<link[^>]+rel="manifest"[^>]*>', '', html)
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'evolve-single.html')
out.write_text(html)
print(out, len(html) // 1024, 'KB')
