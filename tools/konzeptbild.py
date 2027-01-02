#!/usr/bin/env python3
"""Concept pictures for machines and items, drawn by the OpenAI image API.

  python3 tools/konzeptbild.py kiespresse "Hydraulic press that crushes stones to gravel, ..."
  python3 tools/konzeptbild.py kiespresse "Same machine, seen from the back" --vorlage konzepte/kiespresse.png

Every picture costs money on the OpenAI account. The key is never in this file: in the cloud environment the
network proxy adds it to the request, elsewhere it is read from OPENAI_API_KEY.
Pictures go to konzepte/ (not in git). They are references for building the model, not game files.
"""
import argparse, base64, json, mimetypes, os, re, sys, urllib.error, urllib.request
from pathlib import Path

API = 'https://api.openai.com/v1/images/'
ROOT = Path(__file__).resolve().parent.parent
STYLE = ('Concept art of one single machine or item for a 3D mining game. Stylized realism: believable proportions and '
         'materials, sturdy hand-built industrial look, worn yellow-orange paint, dark steel stands, visible bolts and welds. '
         'Three-quarter view from slightly above, the whole object in frame, plain light grey background, soft daylight, '
         'simple shapes that can be rebuilt with few polygons. No people, no text, no logos, no brand names.')


def main():
    a = argparse.ArgumentParser(description='Konzeptbild mit OpenAI erzeugen (kostet Geld)')
    a.add_argument('name', help='Dateiname ohne Endung, z. B. kiespresse')
    a.add_argument('text', help='Beschreibung, am besten auf Englisch')
    a.add_argument('--vorlage', action='append', default=[], metavar='BILD', help='vorhandenes Bild als Grundlage (mehrfach möglich)')
    a.add_argument('--fein', action='store_true', help='genaueres Modell statt des schnellen')
    a.add_argument('--qualitaet', choices=['low', 'medium', 'high'], default='medium')
    a.add_argument('--groesse', default='1536x1024')
    a.add_argument('--ohne-stil', action='store_true', help='Stilvorgabe des Spiels weglassen')
    o = a.parse_args()
    if not re.fullmatch(r'[\w-]+', o.name):
        a.error('Name: nur Buchstaben, Ziffern, - und _')

    body = {'model': 'gpt-image-2.6-sunburst' if o.fein else 'gpt-image-2.6-flare', 'quality': o.qualitaet, 'size': o.groesse,
            'n': 1, 'output_format': 'png', 'prompt': o.text if o.ohne_stil else f'{STYLE}\n\n{o.text}'}
    if o.vorlage:
        body['images'] = [{'image_url': f"data:{mimetypes.guess_type(f)[0] or 'image/png'};base64,{base64.b64encode(Path(f).read_bytes()).decode()}"} for f in o.vorlage]
    req = urllib.request.Request(API + ('edits' if o.vorlage else 'generations'), json.dumps(body).encode(), {
        'Content-Type': 'application/json', 'Authorization': 'Bearer ' + os.environ.get('OPENAI_API_KEY', 'proxy-injected')})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            d = json.load(r)
    except urllib.error.HTTPError as e:
        t = e.read().decode(errors='replace')
        try:
            t = json.loads(t)['error']['message']
        except (ValueError, KeyError, TypeError):
            pass
        sys.exit(f'OpenAI meldet Fehler {e.code}: {t}')
    except urllib.error.URLError as e:
        sys.exit(f'Keine Verbindung zu OpenAI: {e.reason}')

    out = ROOT / 'konzepte'
    out.mkdir(exist_ok=True)
    f, n = out / f'{o.name}.png', 2
    while f.exists():   # never overwrite a picture that was paid for
        f, n = out / f'{o.name}-{n}.png', n + 1
    f.write_bytes(base64.b64decode(d['data'][0]['b64_json']))
    u = d.get('usage') or {}
    print(f"{f}\nModell {d.get('model') or body['model']}, Tokens: {u.get('input_tokens', '?')} Eingabe, {u.get('output_tokens', '?')} Ausgabe")


if __name__ == '__main__':
    main()
