"""Fetch B.Y's Google Business reviews into reviews.json (run before build.py).

Uses the Google Places API (New). Needs the environment variable
GOOGLE_PLACES_API_KEY; GOOGLE_PLACE_ID is optional (looked up by name if empty).
Without a key, or on any error, the existing reviews.json is left untouched,
and with no reviews.json the homepage simply has no reviews section.
The API returns at most 5 reviews, chosen by Google.
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

KEY = os.environ.get('GOOGLE_PLACES_API_KEY', '').strip()
PLACE_ID = os.environ.get('GOOGLE_PLACE_ID', '').strip()
QUERY = os.environ.get('GOOGLE_PLACE_QUERY', 'B.Y הפקות ותוכן המגשימים 20 פתח תקווה')
OUT = Path('reviews.json')


def call(url, fields, body=None):
    request = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                     method='POST' if body else 'GET')
    request.add_header('X-Goog-Api-Key', KEY)
    request.add_header('X-Goog-FieldMask', fields)
    request.add_header('Content-Type', 'application/json')
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def main():
    if not KEY:
        print('GOOGLE_PLACES_API_KEY is not set; keeping the current reviews.json')
        return
    place = PLACE_ID
    if not place:
        found = call('https://places.googleapis.com/v1/places:searchText', 'places.id,places.displayName',
                     {'textQuery': QUERY, 'languageCode': 'he', 'regionCode': 'IL'})
        place = found['places'][0]['id']
        print('Found place', place, found['places'][0].get('displayName', {}).get('text'))
    data = call(f'https://places.googleapis.com/v1/places/{place}?languageCode=he&regionCode=IL',
                'displayName,rating,userRatingCount,reviews,googleMapsUri')
    reviews = []
    for item in data.get('reviews', []):
        author = item.get('authorAttribution', {})
        text = (item.get('originalText') or item.get('text') or {}).get('text', '').strip()
        if not text:
            continue
        reviews.append({
            'author': author.get('displayName', ''),
            'author_url': author.get('uri', ''),
            'photo': author.get('photoUri', ''),
            'rating': item.get('rating', 5),
            'text': text,
            'when': item.get('relativePublishTimeDescription', ''),
        })
    OUT.write_text(json.dumps({'place_id': place, 'rating': data.get('rating'), 'count': data.get('userRatingCount'),
                               'url': data.get('googleMapsUri', ''), 'reviews': reviews}, ensure_ascii=False, indent=2))
    print(f'Saved {len(reviews)} reviews')


try:
    main()
except Exception as error:  # keep the build going with the previous data
    print('Could not fetch reviews:', error, file=sys.stderr)
