"""Serve the bundled game, comparison and allowlisted release downloads."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

game = Path(__file__).resolve().parent.parent / 'shared/downloads/Whiteout-1.4.html'

local = Path(__file__).resolve().parent / 'dist' / game.name
if local.is_file():
    game = local

files = {'/' + name: game.with_name(name) for name in ('Whiteout-1.4.html', 'Whiteout-1.4-project.zip', 'Whiteout-1.3.html', 'Whiteout-1.3-project.zip', 'Whiteout-1.2.html', 'Whiteout-1.2-project.zip', 'Whiteout-1.1.html', 'Whiteout-1.1-project.zip', 'Whiteout-1.0.html', 'Whiteout-1.0-project.zip', 'Whiteout-0.9.html', 'Whiteout-0.9-project.zip', 'Whiteout-0.8.html', 'Whiteout-0.8-project.zip', 'Whiteout-0.5.html', 'Whiteout-0.6.html', 'Whiteout-0.6.1.html', 'Whiteout-0.7.html', 'Storm-Watch-starter.json', 'Whiteout-0.7-project.zip', 'Whiteout-0.7.1.html', 'Whiteout-0.7.1-project.zip', 'Whiteout-visuals.html')}

pages = {'/': game, '/index.html': game, '/compare': game.with_name('Whiteout-visuals.html')}

class Whiteout(BaseHTTPRequestHandler):
    def do_HEAD(self):
        path = urlsplit(self.path).path
        if path not in pages and path not in files:
            self.send_error(404)
            return
        target = files.get(path) or pages[path]
        if not target.is_file():
            self.send_error(404)
            return
        data = target.read_bytes()
        self.send_response(200)
        if path in files:
            self.send_header('Content-Disposition', f'attachment; filename="{target.name}"')
            self.send_header('Content-Type', 'application/octet-stream')
        else:
            self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if self.command == 'GET':
            self.wfile.write(data)

    do_GET = do_HEAD

if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', 3000), Whiteout).serve_forever()
