"""Orchestra definition: instrument layers (GM programs, balance, pan) and role presets."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Layer:
    name: str
    program: int          # GM program (0-based)
    vel: float = 1.0      # velocity scale
    volume: int = 100     # CC7
    pan: int = 64         # CC10 (0 = left, 127 = right)
    transpose: int = 0
    artic: float = 1.0    # multiplies the role's note-length factor
    swell: bool = False   # messa di voce via CC11 on long, isolated notes
    low_limit: int = 0    # if transposed pitch falls below this, play untransposed


def _v(name, prog, vel, vol, pan):
    return Layer(name, prog, vel, vol, pan, swell=True)


VOICE_PRESETS = {
    # Choir lines -> brass choir, blended with a soft sustained string layer
    "brass": {
        "soprano": [_v("Trumpet (S)", 56, 0.78, 80, 56), _v("Strings (S)", 49, 0.70, 58, 56)],
        "alto": [_v("Horn (A)", 60, 0.90, 90, 62), _v("Strings (A)", 49, 0.70, 54, 62)],
        "tenor": [_v("Horn (T)", 60, 0.90, 90, 68), _v("Strings (T)", 49, 0.70, 54, 68)],
        "bass": [_v("Trombone (B)", 57, 0.85, 84, 74), _v("Strings (B)", 49, 0.70, 54, 74)],
    },
    "woodwinds": {
        "soprano": [_v("Clarinet (S)", 71, 0.90, 92, 56), _v("Strings (S)", 49, 0.65, 50, 56)],
        "alto": [_v("English horn (A)", 69, 0.90, 90, 62), _v("Strings (A)", 49, 0.65, 48, 62)],
        "tenor": [_v("Bassoon (T)", 70, 0.90, 92, 68), _v("Strings (T)", 49, 0.65, 48, 68)],
        "bass": [_v("Bassoon (B)", 70, 0.90, 92, 74), _v("Strings (B)", 49, 0.65, 50, 74)],
    },
    "strings": {
        "soprano": [_v("Strings (S)", 49, 0.95, 92, 54), _v("Strings tutti (S)", 48, 0.70, 60, 54)],
        "alto": [_v("Strings (A)", 49, 0.95, 88, 62), _v("Strings tutti (A)", 48, 0.70, 56, 62)],
        "tenor": [_v("Strings (T)", 49, 0.95, 88, 68), _v("Strings tutti (T)", 48, 0.70, 56, 68)],
        "bass": [_v("Strings (B)", 49, 0.95, 90, 74), _v("Strings tutti (B)", 48, 0.70, 58, 74)],
    },
    "organ": {
        "soprano": [_v("Organ (S)", 19, 0.90, 74, 56)],
        "alto": [_v("Organ (A)", 19, 0.90, 70, 62)],
        "tenor": [_v("Organ (T)", 19, 0.90, 70, 68)],
        "bass": [_v("Organ (B)", 19, 0.90, 72, 74)],
    },
}

# Solo-instrument renderings: EVERY part (orchestra + choir) is played by one instrument.
# name -> (GM program, velocity scale, CC7 volume, swell on long notes)
SOLO_PRESETS = {
    "piano": (0, 0.90, 100, False),   # Acoustic Grand Piano
    "flute": (73, 0.90, 96, True),    # Flute (breath swell on long notes)
}
for _name, (_prog, _vel, _vol, _sw) in SOLO_PRESETS.items():
    VOICE_PRESETS[_name] = {r: [Layer(_name.title(), _prog, _vel, _vol, 64, swell=_sw)]
                            for r in ("soprano", "alto", "tenor", "bass")}

# Base note-length factor per role (baroque detached playing; continuo quavers clearly separated)
ROLE_ARTIC = {
    "flute": 0.93, "oboe": 0.93, "violin1": 0.88, "violin2": 0.88, "viola": 0.88,
    "continuo": 0.78, "cello": 0.80, "bassoon": 0.82, "organ": 0.86, "upper": 0.90,
    "soprano": 0.95, "alto": 0.95, "tenor": 0.95, "bass": 0.95,
}
ORCH_ROLES = {"flute", "oboe", "violin1", "violin2", "viola", "continuo", "cello", "bassoon", "organ"}
CONTINUO_FAMILY = {"continuo", "cello", "bassoon", "organ"}
ALL_ROLES = set(ROLE_ARTIC) | {"skip"}


def build_roles(voice_preset, keyboard):
    kb = {
        "organ": [Layer("Organ (continuo)", 19, 0.85, 52, 64)],
        "harpsichord": [Layer("Harpsichord (continuo)", 6, 0.90, 78, 52)],
        "none": [],
    }[keyboard]
    cello = Layer("Violoncello", 42, 1.00, 104, 58)
    violone = Layer("Violone 16'", 43, 0.85, 86, 68, transpose=-12, low_limit=28)
    roles = {
        "flute": [Layer("Flauto traverso", 73, 0.95, 92, 44, swell=True)],
        "oboe": [Layer("Oboe", 68, 0.90, 88, 84, swell=True)],
        "violin1": [Layer("Violino I", 40, 1.00, 100, 34), Layer("Violino I (tutti)", 48, 0.75, 64, 42)],
        "violin2": [Layer("Violino II", 40, 0.97, 96, 94), Layer("Violino II (tutti)", 48, 0.75, 60, 86)],
        "viola": [Layer("Viola", 41, 0.97, 96, 76), Layer("Viola (tutti)", 48, 0.70, 56, 72)],
        "continuo": [cello, violone, Layer("Bassoon (continuo)", 70, 0.70, 62, 72)] + kb,
        "cello": [cello, violone],
        "bassoon": [Layer("Bassoon", 70, 0.85, 88, 72)],
        "organ": kb if kb else [Layer("Organ", 19, 0.85, 52, 64)],
        "upper": [Layer("Violins (reduction)", 40, 0.95, 96, 40),
                  Layer("Strings tutti (reduction)", 48, 0.80, 76, 84),
                  Layer("Oboe (reduction)", 68, 0.70, 50, 70, swell=True)],
    }
    if voice_preset == "colla-parte":
        # Choir-only source: Bach's own colla-parte practice — instruments double the voices.
        roles["soprano"] = roles["violin1"] + [Layer("Flauto traverso (S)", 73, 0.85, 78, 46, swell=True),
                                               Layer("Oboe (S)", 68, 0.80, 74, 80, swell=True)]
        roles["alto"] = roles["violin2"] + [Layer("Oboe (A)", 68, 0.75, 66, 84, swell=True)]
        roles["tenor"] = list(roles["viola"])
        roles["bass"] = list(roles["continuo"])
    elif voice_preset in SOLO_PRESETS:
        prog, vel, vol, sw = SOLO_PRESETS[voice_preset]
        roles = {r: [Layer(f"{voice_preset.title()} ({r})", prog, vel, vol, 64, swell=sw)]
                 for r in ROLE_ARTIC}
    else:
        roles.update(VOICE_PRESETS[voice_preset])
    return roles
