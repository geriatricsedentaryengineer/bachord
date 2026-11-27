"""Convolution reverb, mastering and WAV output."""
import numpy as np

from .common import SEED


def make_ir(sr, rt60, seed):
    from scipy.signal import butter, sosfilt

    rng = np.random.default_rng(seed)
    length = min(rt60 * 1.4, 6.0)
    n = int(length * sr)
    t = np.arange(n) / sr
    decay = np.exp(-6.907755 * t / rt60)
    ir = rng.standard_normal((n, 2)) * decay[:, None]
    lp = sosfilt(butter(2, 3800, "low", fs=sr, output="sos"), ir, axis=0)
    w = np.clip(t / (rt60 * 0.5), 0.0, 1.0)[:, None]  # air absorption: darker tail
    ir = ir * (1.0 - w) + lp * w * 1.6
    ir *= np.minimum(1.0, t / 0.015)[:, None]
    ir = np.vstack([np.zeros((int(0.024 * sr), 2)), ir])
    return (ir / np.sqrt((ir ** 2).sum(axis=0, keepdims=True))).astype(np.float32)


def add_reverb(x, sr, amount, rt60):
    if amount <= 0:
        return x
    from scipy.signal import butter, oaconvolve, sosfilt

    ir = make_ir(sr, rt60, SEED)
    mid = sosfilt(butter(2, 140, "high", fs=sr, output="sos"), x.mean(axis=1)).astype(np.float32)
    wet = np.stack([oaconvolve(mid, ir[:, 0]), oaconvolve(mid, ir[:, 1])], axis=1)
    dry = np.vstack([x, np.zeros((wet.shape[0] - x.shape[0], 2), dtype=x.dtype)])
    rms = lambda a: float(np.sqrt(np.mean(a.astype(np.float64) ** 2)) + 1e-12)
    return dry + wet * (amount * rms(x) / rms(wet))


def master(x, sr):
    from scipy.signal import butter, sosfilt

    x = sosfilt(butter(2, 25, "high", fs=sr, output="sos"), x, axis=0)
    peak = float(np.abs(x).max()) or 1.0
    x = x * (10 ** (-1.0 / 20) / peak)
    env = np.abs(x).max(axis=1)
    above = np.nonzero(env > 10 ** (-75 / 20))[0]
    end = int(above[-1]) + int(0.3 * sr) if above.size else len(x)
    begin = max(int(above[0]) - int(0.25 * sr), 0) if above.size else 0  # trim leading rests
    x = x[begin: min(end, len(x))]
    fade = min(int(0.3 * sr), len(x))
    x[-fade:] *= np.linspace(1.0, 0.0, fade)[:, None]
    return x.astype(np.float32)


def write_wav(x, sr, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        import soundfile as sf
        sf.write(str(path), x, sr, subtype="PCM_24")
    except ImportError:
        from scipy.io import wavfile
        rng = np.random.default_rng(SEED)
        d = (rng.random(x.shape) - rng.random(x.shape)) / 32768.0  # TPDF dither
        wavfile.write(str(path), sr, np.clip(np.round((x + d) * 32767), -32768, 32767).astype(np.int16))
