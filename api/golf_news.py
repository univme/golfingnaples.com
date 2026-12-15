"""Same-origin summaries of two allowlisted public RSS feeds."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from http.server import BaseHTTPRequestHandler
import json
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
import xml.etree.ElementTree as ET

FEEDS = (
    ("GOLF.com", "https://golf.com/feed/", {"golf.com", "www.golf.com"}),
    ("GoEuroGolf", "https://goeurogolf.com/feed/", {"goeurogolf.com", "www.goeurogolf.com"}),
)
LIMIT = 512_000

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def entries(data, source, hosts, now):
    # Do not parse entity declarations, non-UTF-8 data, or oversize payloads.
    if len(data) > LIMIT:
        return []
    decoded = data.decode("utf-8-sig")
    if "<!DOCTYPE" in decoded.upper() or "<!ENTITY" in decoded.upper():
        return []
    root = ET.fromstring(decoded)
    out = []
    for item in root.findall("./channel/item")[:40]:
        title = " ".join((item.findtext("title") or "").split())
        if source == "GOLF.com" and title.casefold().startswith(("low stock alert", "shop these ", "buy now:")):
            continue
        url = (item.findtext("link") or "").strip()
        try:
            parts = urlsplit(url)
            if (parts.scheme != "https" or parts.hostname not in hosts
                    or parts.username or parts.password or parts.port not in (None, 443)
                    or len(url) > 1024 or any(ch.isspace() or ord(ch) < 32 for ch in url)):
                continue
            stamp = parsedate_to_datetime(item.findtext("pubDate") or "")
            if stamp.tzinfo is None:
                continue
            stamp = stamp.astimezone(timezone.utc)
        except (TypeError, ValueError, OverflowError):
            continue
        if not title or not now - timedelta(days=7) <= stamp <= now + timedelta(minutes=5):
            continue
        out.append({"title": title[:220], "url": url, "source": source,
                    "published": stamp.isoformat().replace("+00:00", "Z")})
    return out

def fetch(feed, now):
    source, url, hosts = feed
    try:
        with build_opener(NoRedirect()).open(
            Request(url, headers={"Accept": "application/rss+xml, application/xml, text/xml",
                                  "User-Agent": "GolfingNaples RSS reader/1.0"}),
            timeout=4,
        ) as r:
            return entries(r.read(LIMIT + 1), source, hosts, now)
    except (OSError, ET.ParseError, UnicodeError, ValueError):
        return None

def read_news():
    now = datetime.now(timezone.utc)
    with ThreadPoolExecutor(max_workers=len(FEEDS)) as pool:
        groups = list(pool.map(lambda feed: fetch(feed, now), FEEDS))
    latest = sorted((item for group in groups if group for item in group),
                    key=lambda x: x["published"], reverse=True)
    distinct = {}
    for item in latest:
        distinct.setdefault(item["url"], item)
    return {"items": list(distinct.values())[:8]}, all(group is not None for group in groups)

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        payload, healthy = read_news()
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "public, max-age=60" if healthy else "no-store")
        if healthy:
            self.send_header("Vercel-CDN-Cache-Control", "public, s-maxage=900, stale-while-revalidate=120")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)
