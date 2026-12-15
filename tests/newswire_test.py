import importlib.util
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
import unittest
spec = importlib.util.spec_from_file_location('golf_news', Path(__file__).parents[1] / 'api/golf_news.py')
news = importlib.util.module_from_spec(spec)
spec.loader.exec_module(news)

class Newswire(unittest.TestCase):
    def test_age_and_publisher(self):
        def item(link, year):
            stamp = format_datetime(datetime(year, 12, 10, tzinfo=timezone.utc))
            return f'<item><title>Golf &amp; travel</title><link>{link}</link><pubDate>{stamp}</pubDate></item>'
        sample = f'<rss><channel>{item("https://golf.com/news/test/", 2026)}{item("https://golf.com/news/old/", 2024)}{item("https://example.org/news/test/", 2026)}</channel></rss>'
        rows = news.entries(sample.encode(), 'GOLF.com', {'golf.com'}, datetime(2026,12,15,tzinfo=timezone.utc))
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['title'], 'Golf & travel')

    def test_bounds(self):
        now = datetime.now(timezone.utc)
        self.assertEqual(news.entries(b' ' * (news.LIMIT+1), 'GOLF.com', {'golf.com'}, now), [])
        self.assertEqual(news.entries(b'<!DOCTYPE rss><rss/>', 'GOLF.com', {'golf.com'}, now), [])

if __name__ == '__main__':
    unittest.main()
