"""Title and year comparison shared by the refresh and check scripts."""
import re, unicodedata


def norm(s):
    """Lower case, no accents or punctuation, '&' read as 'and'."""
    s = unicodedata.normalize('NFKD', (s or '').lower().replace('&', 'and')).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]', '', s)


def year_ok(a, b, slack=1):
    """True when both are years no more than `slack` apart (festival and local premieres differ)."""
    return str(a).isdigit() and str(b).isdigit() and abs(int(a) - int(b)) <= slack
