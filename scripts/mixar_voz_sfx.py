# Mixa locução + trilha de SFX (saída do Real SFX: *_sfx_track.wav) com a voz sempre na frente.
# Uso: python mixar_voz_sfx.py LOCUCAO.mp3 SFX_TRACK.wav SAIDA.wav [--lu-abaixo 9] [--duck-db 6] [--lufs -14]
# Regra aprovada: SFX ~9 LU abaixo da voz, baixam mais 6 dB enquanto a voz fala, final -14 LUFS, pico <= -1 dBFS.
import sys, subprocess, argparse, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
from scipy.ndimage import minimum_filter1d

ap = argparse.ArgumentParser()
ap.add_argument('voz'); ap.add_argument('sfx'); ap.add_argument('saida')
ap.add_argument('--lu-abaixo', type=float, default=9); ap.add_argument('--duck-db', type=float, default=6)
ap.add_argument('--lufs', type=float, default=-14); ap.add_argument('--dur', type=float, default=None)
a = ap.parse_args()
SR = 48000
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.voz, '-ar', str(SR), '-ac', '2', '/tmp/_voz48.wav'], check=True)
V, _ = sf.read('/tmp/_voz48.wav'); S, sr = sf.read(a.sfx)
if S.ndim == 1: S = np.stack([S, S], 1)
N = max(len(S), len(V)); A = np.zeros((N, 2)); B = np.zeros((N, 2)); A[:len(V)] = V; B[:len(S)] = S[:, :2]
m = pyln.Meter(SR)
lv = m.integrated_loudness(A[:len(V)]); ls = m.integrated_loudness(B)
B *= 10 ** ((lv - a.lu_abaixo - ls) / 20)
# ducking pela voz (ataque 15 ms, soltura 250 ms)
e = np.sqrt(signal.lfilter([1], [1, -0.999], np.mean(A ** 2, 1)) * 0.001)
on = np.clip(e / np.percentile(e[e > 0], 60), 0, 1)
at, rl = np.exp(-1 / (0.015 * SR)), np.exp(-1 / (0.25 * SR)); g = np.empty(N); c = 0.0
for i in range(N):
    c = at * c + (1 - at) * on[i] if on[i] > c else rl * c + (1 - rl) * on[i]; g[i] = c
B *= (10 ** (-a.duck_db * g / 20))[:, None]
X = A + B
X *= 10 ** ((a.lufs - m.integrated_loudness(X)) / 20)
# limitador (lookahead 5 ms, soltura 80 ms)
lvl = np.max(np.abs(X), 1); gg = minimum_filter1d(np.minimum(1, 0.89 / (lvl + 1e-9)), int(0.005 * SR) * 2 + 1)
gs = np.empty_like(gg); c = 1.0; r = np.exp(-1 / (0.08 * SR))
for i in range(len(gg)): c = gg[i] if gg[i] < c else r * c + (1 - r) * gg[i]; gs[i] = c
X *= gs[:, None]
if a.dur: X = X[:int(a.dur * SR)]
sf.write(a.saida, X, SR)
print('voz', round(lv, 1), 'LUFS | final', round(m.integrated_loudness(X), 1), 'LUFS | pico', round(float(np.abs(X).max()), 3))
