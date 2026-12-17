# Dual Melody — MakeCode extension

An experimental MakeCode micro:bit extension for storing and mixing multiple complete melodies through one speaker output.

## Blocks

- `set melody [id] to [melody]`
- `set melody [id] tempo to [BPM]`
- `set melody [id] volume to [%]`
- `start melody [id]`
- `stop melody [id]`
- `play all melodies together`
- `stop all melodies`

Track IDs: 1–16. Each melody is a complete sequence of note tokens, separated by spaces.
Example: `C4/4 D4/4 E4/4 G4/2`

Supported note names: C, C#, D, D#, E, F, F#, G, G#, A, A#, B and rests (`R`).
Octaves default to 4 if omitted. The number after `/` is the note length denominator:
`/4` = quarter note, `/2` = half note, `/8` = eighth note.
Example: `C4/4 R/8 G4/2`

## Typical use

1. Set melody 1 to `C4/4 E4/4 G4/2`.
2. Set melody 2 to `G3/4 B3/4 D4/2`.
3. Start melody 1 and start melody 2.
4. Run `play all melodies together`.

## Add to MakeCode

Publish the contents of this folder in a GitHub repository. In MakeCode, open **Extensions** and paste the repository URL.

## Important limitations

- Experimental code; it has not been compiled or validated against every micro:bit firmware/runtime version.
- Uses P0 as a PWM audio output. On micro:bit V2 this is normally the built-in speaker output; on V1 an external speaker is required.
- Do not use P0 for another component while this extension is playing.
- Software mixing is computationally demanding; timing and sound quality may vary. The implementation uses a simple sample loop and may block other program activity during playback.
- The melody text format is intentionally simple; it is not the same as MakeCode's built-in melody editor notation.
