#!/usr/bin/env python3
"""Genera els àudios de l'audioguia amb una veu neuronal catalana (Piper, codi obert).

Ús:
    pip install piper-tts
    node tools/exporta_guions.mjs          # si heu canviat textos a web/index.html
    python3 tools/genera_audios.py         # veu per defecte: Ona (dona)
    python3 tools/genera_audios.py --veu ca_ES-upc_pau-x_low   # Pau (home)
    python3 tools/genera_audios.py --tots  # torna a fer-los tots

Llegeix guions/*.txt i escriu web/audio/<codi>.mp3 i web/audio/index.json.
Només regenera els guions que han canviat (desa una empremta de cada text).
Cal ffmpeg per passar a MP3.
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ARREL = Path(__file__).resolve().parent.parent
GUIONS = ARREL / "guions"
SORTIDA = ARREL / "web" / "audio"
VEUS = ARREL / "tools" / "veus"


def _te(mod: str) -> bool:
    import importlib.util
    return importlib.util.find_spec(mod) is not None


def baixa_veu(nom: str) -> Path:
    model = VEUS / f"{nom}.onnx"
    if not model.exists():
        VEUS.mkdir(parents=True, exist_ok=True)
        print(f"Baixant la veu {nom}…")
        mod = "piper_tts.download_voices" if _te("piper_tts") else "piper.download_voices"
        r = subprocess.run([sys.executable, "-m", mod, "--download-dir", str(VEUS), nom])
        if r.returncode or not model.exists():
            sys.exit("No s'ha pogut baixar la veu des de huggingface.co. Comproveu la connexió a internet.")
    return model


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--veu", default="ca_ES-upc_ona-medium", help="veu de Piper (per defecte ca_ES-upc_ona-medium)")
    ap.add_argument("--velocitat", type=float, default=1.0, help="1.0 normal; 1.1 = 10%% més lent")
    ap.add_argument("--tots", action="store_true", help="regenera tots els àudios")
    ap.add_argument("--nomes", nargs="*", help="només aquests codis, p. ex. 1 7-3")
    a = ap.parse_args()

    if not shutil.which("ffmpeg"):
        sys.exit("Cal instal·lar ffmpeg (https://ffmpeg.org).")
    try:
        if _te("piper_tts"):
            from piper_tts import PiperVoice, SynthesisConfig
        else:
            from piper import PiperVoice, SynthesisConfig
    except ImportError:
        sys.exit("Cal instal·lar Piper: pip install piper-tts")

    guions = sorted(GUIONS.glob("*.txt"))
    if not guions:
        sys.exit("No hi ha guions. Executeu primer: node tools/exporta_guions.mjs")

    SORTIDA.mkdir(parents=True, exist_ok=True)
    idx_path = SORTIDA / "index.json"
    idx = json.loads(idx_path.read_text("utf-8")) if idx_path.exists() else {}

    veu = PiperVoice.load(str(baixa_veu(a.veu)))
    cfg = SynthesisConfig(length_scale=a.velocitat, sentence_silence=0.35)

    fets = 0
    for g in guions:
        codi = g.stem.replace("-", ".")
        if a.nomes and g.stem not in a.nomes and codi not in a.nomes:
            continue
        text = g.read_text("utf-8").strip()
        empremta = hashlib.sha1(f"{a.veu}|{a.velocitat}|{text}".encode()).hexdigest()[:12]
        mp3 = SORTIDA / f"{g.stem}.mp3"
        if not a.tots and mp3.exists() and idx.get(codi, {}).get("hash") == empremta:
            continue

        print(f"  {codi:>6}  {text.splitlines()[0][:60]}")
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / "a.wav"
            with wave.open(str(wav), "wb") as w:
                primer = True
                for par in [p.strip() for p in text.split("\n\n") if p.strip()]:
                    if not primer:  # pausa entre paràgrafs
                        w.writeframes(b"\x00\x00" * int(w.getframerate() * 0.6))
                    veu.synthesize_wav(par, w, syn_config=cfg, set_wav_format=primer)
                    primer = False
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                 "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ac", "1", "-ar", "24000",
                 "-codec:a", "libmp3lame", "-b:a", "64k", str(mp3)],
                check=True,
            )
        dur = float(subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
            capture_output=True, text=True, check=True).stdout.strip())
        idx[codi] = {"file": mp3.name, "dur": round(dur, 1), "hash": empremta, "veu": a.veu}
        fets += 1

    idx_path.write_text(json.dumps(dict(sorted(idx.items())), ensure_ascii=False, indent=1), "utf-8")
    total = sum(v["dur"] for v in idx.values())
    print(f"Fet: {fets} àudios nous. Total {len(idx)} àudios, {total / 60:.0f} minuts. → {SORTIDA}")


if __name__ == "__main__":
    main()
