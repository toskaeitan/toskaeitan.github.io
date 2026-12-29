"""Read-only projection for Eitan's static blog. Memos 26.11 / SQLite."""
import hashlib
import hmac
import json
import os
import re
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

DATA = Path("/mnt/memos")
OWNER = "users/eitan"
TYPES = {"image/" + t for t in ("jpeg", "png", "webp", "gif", "avif", "heic", "heif")}
# Both listing and individual image downloads must enforce the same policy.
PUBLIC = """
FROM memo m JOIN user u ON u.id = m.creator_id
WHERE u.username = 'eitan' AND u.row_status = 'NORMAL'
  AND m.visibility = 'PUBLIC' AND m.row_status = 'NORMAL' AND m.space_id IS NULL
  AND NOT EXISTS (SELECT 1 FROM memo_relation r
                  WHERE r.memo_id = m.id AND r.type = 'COMMENT')
"""
PHOTOS = """
FROM attachment a JOIN memo m ON a.memo_id = m.id
WHERE a.creator_id = m.creator_id AND m.id IN (SELECT m.id """ + PUBLIC + ")"

def iso(ts):
    return datetime.fromtimestamp(ts, timezone.utc).isoformat().replace("+00:00", "Z")

def snapshot(db):
    photos = {}
    for uid, memo, kind, modified in db.execute(
        "SELECT a.uid,m.uid,a.type,a.updated_ts " + PHOTOS + " ORDER BY a.id"
    ):
        if kind in TYPES:
            photos.setdefault(memo, []).append({
                "name": "attachments/" + uid, "type": kind, "memo": "memos/" + memo,
                "creator": OWNER, "updated": modified,
            })
    memos = []
    for uid, created, text, pinned, tags in db.execute(
        "SELECT m.uid,m.created_ts,m.content,m.pinned,json_extract(m.payload,'$.tags') "
        + PUBLIC + " ORDER BY m.id"
    ):
        memos.append({
            "name": "memos/" + uid, "visibility": "PUBLIC", "state": "NORMAL",
            "creator": OWNER, "createTime": iso(created), "content": text,
            "tags": json.loads(tags or "[]"), "pinned": bool(pinned),
            "attachments": photos.get(uid, []),
        })
    data = json.dumps(memos, ensure_ascii=False, separators=(",", ":")).encode()
    return {"revision": hashlib.sha256(data).hexdigest(), "memos": memos}

def photo(db, uid, base):
    row = db.execute("SELECT a.type,a.storage_type,a.reference,a.id " + PHOTOS +
                     " AND a.uid = ? AND a.size BETWEEN 1 AND 33554432", (uid,)).fetchone()
    if not row or row[0] not in TYPES:
        return None
    kind, storage, ref, row_id = row
    if storage == "LOCAL":
        ref = ref.removeprefix("/var/lib/eitan-memos/")
        path = (base / ref).resolve(strict=True)
        if not path.is_relative_to((base / "assets").resolve()) or path.stat().st_size > 33554432:
            return None
        return kind, path.read_bytes()
    if storage == "DATABASE":
        return kind, db.execute("SELECT blob FROM attachment WHERE id = ?", (row_id,)).fetchone()[0]
    return None

class Feed(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        auth = self.headers.get("Authorization", "")
        digest = hashlib.sha256(auth.encode()).hexdigest()
        if not hmac.compare_digest(digest, self.server.auth_digest):
            self.send_error(404)
            return
        try:
            uri = (DATA / "memos_prod.db").as_uri() + "?mode=ro"
            with closing(sqlite3.connect(uri, uri=True, timeout=3)) as db:
                db.execute("PRAGMA query_only=ON")
                db.execute("BEGIN")
                path = self.path
                image = re.fullmatch(r"/_blog-sync/file/attachments/([A-Za-z0-9_-]{1,128})", path)
                if path == "/_blog-sync/revision":
                    kind, body = "text/plain", snapshot(db)["revision"].encode()
                elif path == "/_blog-sync/memos":
                    kind = "application/json"
                    body = json.dumps(snapshot(db), ensure_ascii=False, separators=(",", ":")).encode()
                elif image and (result := photo(db, image.group(1), DATA)):
                    kind, body = result
                else:
                    self.send_error(404)
                    return
            self.send_response(200)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "private, no-store")
            self.end_headers()
            self.wfile.write(body)
        except (OSError, sqlite3.Error, ValueError, TypeError):
            self.send_error(503)

if __name__ == "__main__":
    with HTTPServer(("127.0.0.1", 5231), Feed) as server:
        server.auth_digest = os.environ["FEED_AUTH_DIGEST"]
        server.serve_forever()
