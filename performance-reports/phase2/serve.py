"""Serve one static export over loopback with gzip for the Lighthouse comparison."""
import gzip
import io
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class ExportHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = Path(self.translate_path(self.path))
        if path.is_dir() and self.path.split("?")[0].endswith("/"):
            path = path / "index.html"
        if (path.suffix in {".html", ".css", ".js", ".txt", ".svg", ".json"}
                and path.is_file() and "gzip" in self.headers.get("Accept-Encoding", "")):
            data = gzip.compress(path.read_bytes(), compresslevel=6, mtime=0)
            self.send_response(200)
            self.send_header("Content-Type", self.guess_type(str(path)))
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
        return super().send_head()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    from functools import partial
    ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2])),
                        partial(ExportHandler, directory=sys.argv[1])).serve_forever()
