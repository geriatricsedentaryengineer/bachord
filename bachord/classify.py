"""Maps score parts (by name, lyrics, GM program, range) to orchestral roles."""
import re
from itertools import combinations

from .common import log
from .instruments import ALL_ROLES, CONTINUO_FAMILY, ORCH_ROLES
from .model import PartData


INSTR_RULES = [
    ("keyboard", r"\b(piano|klavier|pianoforte|reduction|reduktion|rid\.|accomp)"),
    ("continuo", r"continuo|\bb\.?\s*c\.?\b|violoncel|\bcello|\bvc\.?\b|violone|contrabass|kontrabass|double ?bass|\bbassi\b"),
    ("organ", r"organ|orgel|organo|cembalo|harpsichord|clavicemb"),
    ("bassoon", r"fagott|bassoon|basson"),
    ("flute", r"fl[aöo]u?t|traverso|travers|\bfl\.?\b"),
    ("oboe", r"oboe|hautbois|\bob\.?\b"),
    ("viola", r"viola|bratsche|\bvla\.?\b|\bva\.?\b"),
    ("violin", r"violin|geige|\bvl\.?n?\b|\bvn\.?\b"),
]


def voice_from(lab):
    if re.search(r"sopr|canto|cantus|discant|^\s*s\.?\s*$", lab):
        return "soprano"
    if re.search(r"\balt(o|us)?\b|contralto|^\s*a\.?\s*$", lab):
        return "alto"
    if re.search(r"tenor|^\s*t\.?\s*$", lab):
        return "tenor"
    if re.search(r"\bbass(o|us|e)?\b|^\s*b\.?\s*$", lab):
        return "bass"
    return None


def program_role(p):
    if p is None:
        return None
    if p in (72, 73, 74, 75):
        return "flute"
    if p in (68, 69):
        return "oboe"
    if p == 40:
        return "violin"
    if p == 41:
        return "viola"
    if p in (42, 43) or 32 <= p <= 39:
        return "continuo"
    if p == 70:
        return "bassoon"
    if 16 <= p <= 23 or p == 6:
        return "organ"
    if p in (52, 53, 54, 85, 91):
        return "VOICE?"
    if 0 <= p <= 5:
        return "keyboard"
    return None


def voice_by_pitch(mp):
    return "soprano" if mp >= 67 else "alto" if mp >= 60 else "tenor" if mp >= 53 else "bass"


def classify(song, assigns):
    parts = song.parts
    for pd in parts:
        lab = pd.label.lower()
        role = None
        for rx, r in assigns:
            if re.search(rx, pd.label, re.I):
                role = r
                break
        if role is None:
            if pd.has_lyrics:
                role = voice_from(lab) or "VOICE?"
            else:
                for r, rx in INSTR_RULES:
                    if re.search(rx, lab):
                        role = r
                        break
                if role is None:
                    role = program_role(pd.program)
                if role is None:
                    role = voice_from(lab)
                if role is None:
                    role = "FALLBACK"
        pd.role = role

    # Unnamed vocal parts (e.g. "MusicXML Part"): rank by mean pitch onto the free S/A/T/B slots
    unknown = sorted([pd for pd in parts if pd.role == "VOICE?"], key=lambda q: -q.mean_pitch)
    free = [v for v in ("soprano", "alto", "tenor", "bass") if v not in {pd.role for pd in parts}]
    if unknown and len(unknown) <= len(free):
        if len(unknown) < len(free):  # keep the slots whose typical range is closest
            centers = {"soprano": 70, "alto": 64, "tenor": 57, "bass": 50}
            best = None
            for combo in combinations(free, len(unknown)):
                cost = sum(abs(pd.mean_pitch - centers[v]) for pd, v in zip(unknown, combo))
                if best is None or cost < best[0]:
                    best = (cost, combo)
            free = list(best[1])
        for pd, v in zip(unknown, free):
            pd.role = v

    n_v1 = 0
    for pd in parts:
        lab = pd.label.lower()
        if pd.role == "VOICE?":
            pd.role = voice_by_pitch(pd.mean_pitch)
        elif pd.role == "FALLBACK":
            mp = pd.mean_pitch
            pd.role = "violin" if mp >= 67 else "viola" if mp >= 55 else "continuo"
            log(f"  [warn] could not identify '{pd.label}', guessed {pd.role} from range")
        if pd.role == "violin":
            if re.search(r"\b(ii|2|2nd|secondo|zweite)\b", lab):
                pd.role = "violin2"
            elif re.search(r"\b(i|1|1st|primo|erste)\b", lab):
                pd.role = "violin1"
                n_v1 += 1
            else:
                pd.role = "violin1" if n_v1 == 0 else "violin2"
                n_v1 += pd.role == "violin1"

    # Keyboard reductions: skipped when the real orchestra is present, else re-orchestrated
    has_orch = any(pd.role in ORCH_ROLES for pd in parts)
    kbs = [pd for pd in parts if pd.role == "keyboard"]
    if kbs:
        if has_orch:
            for pd in kbs:
                pd.role = "skip"
        elif len(kbs) == 1:
            pd = kbs[0]
            lo = [e for e in pd.events if e.pitch < 60]
            pd.events = [e for e in pd.events if e.pitch >= 60]
            pd.role = "upper"
            parts.append(PartData(idx=pd.idx, label=pd.label + " (LH)", events=lo, dyn=pd.dyn,
                                  wedges=pd.wedges, role="continuo", use_midi_vel=pd.use_midi_vel))
        else:
            ranked = sorted(kbs, key=lambda q: -q.mean_pitch)
            for k, pd in enumerate(ranked):
                pd.role = "continuo" if k == len(ranked) - 1 else "upper"

    # Drop exact duplicates inside the continuo group (e.g. separate Vc / Org / Bc parts)
    seen = []
    for pd in parts:
        if pd.role in CONTINUO_FAMILY and pd.events:
            sig = tuple((round(e.start, 3), e.pitch) for e in pd.events)
            if sig in seen:
                pd.role = "skip"
                log(f"  '{pd.label}' duplicates another continuo part -> skipped")
            else:
                seen.append(sig)
    for pd in parts:
        if pd.role not in ALL_ROLES:
            raise ValueError(f"Unknown role '{pd.role}' for part '{pd.label}'")
