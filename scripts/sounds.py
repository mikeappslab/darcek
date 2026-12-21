"""Generate Jurko's local effects. No credentials are required by the game."""
import argparse
import csv
import json
import os
from pathlib import Path
import time
from urllib import request, error

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "audio"
URL = "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128"


def credential():
    key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    if key:
        return key
    raise SystemExit("Set ELEVENLABS_API_KEY locally")


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def generate(row, key, budget):
    body = json.dumps(dict(text=row["prompt"], duration_seconds=float(row["seconds"]),
                           loop=row["loop"] == "1", prompt_influence=.35,
                           model_id="eleven_text_to_sound_v2")).encode()
    opener = request.build_opener(NoRedirect)
    req = request.Request(URL, data=body, headers={"xi-api-key": key, "Content-Type": "application/json"})
    for attempt in range(4):
        if not budget[0]:
            raise SystemExit("Request budget reached, including retries")
        budget[0] -= 1
        try:
            with opener.open(req, timeout=100) as response:
                data = response.read()
                if len(data) < 1024 or not data.startswith((b"ID3", b"\xff")):
                    raise SystemExit("Unexpected audio response")
                target = OUT / (row["name"] + ".mp3")
                temp = target.with_suffix(".part")
                temp.write_bytes(data)
                temp.replace(target)
                print(target.name, len(data), "bytes", flush=True)
                return
        except error.HTTPError as ex:
            reason = "HTTP %d" % ex.code
            if ex.code != 429 and ex.code < 500:
                raise SystemExit(reason)
        except (OSError, error.URLError) as ex:
            reason = type(getattr(ex, 'reason', ex)).__name__
        print(reason, flush=True)
        if attempt < 3:
            time.sleep(2 ** attempt)
    raise SystemExit("Generation failed for " + row["name"])


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--overwrite", action="store_true")
    p.add_argument("--limit", type=int)
    p.add_argument("--only", nargs="+")
    args = p.parse_args()
    with (ROOT / "scripts/sounds.csv").open() as manifest:
        rows = [r for r in csv.DictReader(manifest)
                if (not args.only or r["name"] in args.only)
                and (args.overwrite or not (OUT / (r["name"] + ".mp3")).exists())][:args.limit]
    print(len(rows), "clips", flush=True)
    if args.dry_run:
        for row in rows:
            print(row["name"], row["seconds"], row["prompt"])
    elif rows:
        OUT.mkdir(exist_ok=True)
        if len(rows) > 8 or any(not 0 < float(r["seconds"]) <= 4 for r in rows):
            raise SystemExit("Select at most eight sounds of up to four seconds each")
        budget = [8]
        key = credential()
        for row in rows:
            generate(row, key, budget)
