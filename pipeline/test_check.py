"""Shows that check.py catches the mistakes it was written for.  Run:  python3 pipeline/test_check.py"""
import copy, json, os, unittest

import check  # also moves into pipeline/

FILMS = json.load(open('../data.json'))


def film(title):
    films = copy.deepcopy(FILMS)
    return films, next(f for f in films if f['t'] == title)


class Checks(unittest.TestCase):
    def test_built_data_passes(self):
        self.assertEqual(check.check(FILMS), [])

    def test_same_title_different_film(self):
        # the 86-minute Odyssey of 2026, once shown in place of Christopher Nolan's
        films, f = film('The Odyssey')
        f.update(imdb='tt41605854', iv=1396)
        self.assertTrue(any('The Odyssey' in p for p in check.matches(films)))

    def test_too_few_votes(self):
        films, f = film('The Odyssey')
        f['iv'] = 1396
        self.assertTrue(any('IMDb votes' in p for p in check.matches(films)))

    def test_wikipedia_page_of_another_film(self):
        films, f = film('Avengers: Endgame')
        f['wiki'] = 'https://en.wikipedia.org/wiki/Avengers_Endgame:_Encore'
        self.assertTrue(any('Encore' in p for p in check.matches(films)))

    def test_id_used_twice(self):
        films, f = film('Frozen')
        f['imdb'] = next(x['imdb'] for x in films if x['t'] == 'Moana')
        self.assertTrue(any('shares' in p for p in check.matches(films)))

    def test_years_must_add_up(self):
        films, f = film('Avatar')
        f['tr'][0][1] -= 5_000_000
        self.assertTrue(any('do not add up' in p for p in check.figures(films)))


if __name__ == '__main__':
    unittest.main()
