from http.server import SimpleHTTPRequestHandler, HTTPServer
import json, os

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def do_GET(self):
        if self.path == "/list-files":
            files = [f for f in os.listdir("files") if f.endswith(".txt")]
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(files).encode())
        else:
            super().do_GET()

HTTPServer(("localhost", 8000), Handler).serve_forever()
