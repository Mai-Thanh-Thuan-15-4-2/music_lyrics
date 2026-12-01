# Project tools

Run from the workspace or any other directory:

```powershell
python D:\Coder\music_lyrics\tools\run_python.py check_project.py exports/tet-nay-co-nhau-air-remix/project.json
python D:\Coder\music_lyrics\tools\run_python.py --env audio align_tet_nay_co_nhau.py
python D:\Coder\music_lyrics\tools\run_python.py --env audio build_tet_nay_co_nhau.py
python D:\Coder\music_lyrics\tools\run_python.py --env audio analyze_tet_nay_co_nhau_spectrum.py
python D:\Coder\music_lyrics\tools\safe_utf8.py check --path exports/tet-nay-co-nhau-air-remix/project.json
```

- `run_python.py`: selects default or audio Python, sets UTF-8 and the correct working directory.
- `safe_utf8.py`: calls the mandatory scripts under the user's safe-utf8-write skill. Uses Python 3.14 for their syntax compatibility.
- `check_project.py`: checks JSON, cue overlap, word times, text mapping, local assets and mojibake.
- Song scripts document the reusable fixes from this task instead of long one-off terminal commands.
- Render preview: `python tools/run_python.py render_tet_nay_co_nhau.py`.
- Check animation only: `python tools/run_python.py render_tet_nay_co_nhau.py --check`.
- Verify preview: `python tools/run_python.py verify_tet_nay_co_nhau_preview.py`.
- Full MP4 export when requested: `python tools/run_python.py render_tet_nay_co_nhau.py --full`.
- Fixed failures: expand source windows at the chorus/rap boundary; bound first-word crop-edge times between real neighboring syllables; call safe UTF-8 writers with Python 3.14 instead of the Python 3.11 audio environment.

- The audio environment must already contain the required Whisper, NumPy, SciPy and librosa dependencies.
- Builders archive the previous workspace before activating a song. Alignment timing estimates are recorded with the output project.

## Current AIR Remix confetti

- Preview: `python tools/render_tet_confetti.py` (14 seconds, 1080p60).
- Animation checks: `python tools/render_tet_confetti.py --check`.
- Reapply reference effect: `python tools/configure_reference_confetti.py`.
- Seeded variation changes colors, shapes, trajectories and ring positions between bursts while preserving consistent seeking and exports.
- Older render helpers target earlier effect versions.

- Current word flight revision: `python tools/lift_words_before_confetti.py`; each word launches at its vocal onset, rises independently and bursts at its apex. The whole sentence stays still.

## Current original recording

- Source: XTkFb0ZXpp8, first 3 seconds removed; original audio and per-word timing preserved.
- Singing: one short semantic clause on a single row drops gently, holds through its final vocal word, moves down and disintegrates into TelegramDust particles at the same time; neither phase freezes. The next phrase waits until the previous solid text is erased. Three to four mai blossoms open at fixed positions around each sung word; no travelling or hopping flower. Oswald 96px retained; meaningful phrases and one-beat entry.
- Plain white words stay the same size and brightness throughout singing. Only small flowers bloom around the vocal word. After the final word, the entire phrase drifts down 110px and dissolves over 500ms.
- ALOOO uses the same falling-phrase treatment. Singing has small fixed blooms and no orbiting fireworks.
- Individual word hops are disabled. Rap rows 13-16 retain their approved confetti effect.
- Preview: python tools/render_tet_falling.py --scroll
- Animation checks: python tools/render_tet_falling.py --check
- Project validation: python tools/check_project.py exports/tet-nay-co-nhau-original/project.json
- Activate the prepared project: python tools/build_tet_original.py --activate
- Older mutation helpers describe previous iterations; do not rerun them to regenerate the current design.
- Current cues: 49; words: 434.
