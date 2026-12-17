//% color=#5B7BD5 icon="♫" block="Dual Melody"
namespace dualMelody {
    interface Track {
        id: number;
        notes: string[];
        volume: number;
        tempo: number;
        active: boolean;
        noteIndex: number;
        noteStarted: number;
        noteDuration: number;
        frequency: number;
    }

    let tracks: Track[] = [];
    let mixerRunning = false;
    let mixerStopRequested = false;

    const noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const semitoneFrequencies = [16.3516, 17.3239, 18.3540, 19.4454, 20.6017, 21.8268,
        23.1247, 24.4997, 25.9565, 27.5, 29.1352, 30.8677];

    function findTrack(id: number): Track {
        for (let i = 0; i < tracks.length; i++) {
            if (tracks[i].id == id) return tracks[i];
        }
        return null;
    }

    function getOrCreateTrack(id: number): Track {
        let t = findTrack(id);
        if (t) return t;
        t = {
            id: id,
            notes: [],
            volume: 50,
            tempo: 120,
            active: false,
            noteIndex: 0,
            noteStarted: 0,
            noteDuration: 0,
            frequency: 0
        };
        tracks.push(t);
        return t;
    }

    function parseFrequency(token: string): number {
        if (token == "R" || token == "r" || token == "-") return 0;
        let name = token.charAt(0).toUpperCase();
        let accidental = "";
        let octaveText = "";
        let pos = 1;
        if (token.charAt(1) == "#" || token.charAt(1) == "b") {
            accidental = token.charAt(1);
            pos = 2;
        }
        octaveText = token.substr(pos);
        let octave = parseInt(octaveText);
        if (isNaN(octave)) octave = 4;
        let note = name + accidental;
        let index = -1;
        for (let i = 0; i < noteNames.length; i++) {
            if (noteNames[i] == note) index = i;
        }
        if (index < 0 && accidental == "b") {
            let flatMap = ["C", "C#", "D", "D#", "E", "E", "F#", "G", "G#", "A", "A#", "B"];
            let flatIndex = -1;
            if (name == "D") flatIndex = 1;
            else if (name == "E") flatIndex = 3;
            else if (name == "G") flatIndex = 6;
            else if (name == "A") flatIndex = 8;
            else if (name == "B") flatIndex = 10;
            if (flatIndex >= 0) index = flatIndex;
        }
        if (index < 0) return 0;
        return semitoneFrequencies[index] * Math.pow(2, octave);
    }

    function parseDuration(token: string, tempo: number): number {
        let slash = token.indexOf("/");
        if (slash < 0) return Math.idiv(240000, tempo);
        let denominator = parseInt(token.substr(slash + 1));
        if (isNaN(denominator) || denominator <= 0) denominator = 4;
        return Math.idiv(240000, tempo * denominator / 4);
    }

    function loadCurrentNote(t: Track, now: number): void {
        if (t.noteIndex >= t.notes.length) {
            t.active = false;
            t.frequency = 0;
            return;
        }
        let token = t.notes[t.noteIndex].trim();
        let slash = token.indexOf("/");
        let notePart = token;
        if (slash >= 0) notePart = token.substr(0, slash);
        t.frequency = parseFrequency(notePart);
        t.noteDuration = parseDuration(token, t.tempo);
        t.noteStarted = now;
    }

    /**
     * Stores a complete melody for a track. Example: C4/4 D4/4 E4/4 G4/2
     */
    //% block="set melody $id to $melody"
    //% id.min=1 id.max=16 id.defl=1
    //% melody.defl="C4/4 D4/4 E4/4 G4/2"
    //% blockId=dual_melody_set
    export function setMelody(id: number, melody: string): void {
        let t = getOrCreateTrack(id);
        t.notes = melody.split(" ");
        t.noteIndex = 0;
        t.active = false;
    }

    /**
     * Sets the tempo of one complete melody.
     */
    //% block="set melody $id tempo to $bpm BPM"
    //% id.min=1 id.max=16 id.defl=1
    //% bpm.min=30 bpm.max=300 bpm.defl=120
    //% blockId=dual_melody_tempo
    export function setTempo(id: number, bpm: number): void {
        getOrCreateTrack(id).tempo = Math.max(30, Math.min(300, bpm));
    }

    /**
     * Sets the volume of one melody from 0 to 100.
     */
    //% block="set melody $id volume to $volume %"
    //% id.min=1 id.max=16 id.defl=1
    //% volume.min=0 volume.max=100 volume.defl=50
    //% blockId=dual_melody_volume
    export function setVolume(id: number, volume: number): void {
        getOrCreateTrack(id).volume = Math.max(0, Math.min(100, volume));
    }

    /**
     * Starts one melody. Use play all to mix all active melodies together.
     */
    //% block="start melody $id"
    //% id.min=1 id.max=16 id.defl=1
    //% blockId=dual_melody_start
    export function startMelody(id: number): void {
        let t = getOrCreateTrack(id);
        t.noteIndex = 0;
        t.active = t.notes.length > 0;
        loadCurrentNote(t, control.millis());
    }

    /**
     * Stops one melody.
     */
    //% block="stop melody $id"
    //% id.min=1 id.max=16 id.defl=1
    //% blockId=dual_melody_stop
    export function stopMelody(id: number): void {
        let t = findTrack(id);
        if (t) {
            t.active = false;
            t.frequency = 0;
        }
    }

    /**
     * Stops all melodies.
     */
    //% block="stop all melodies"
    //% blockId=dual_melody_stop_all
    export function stopAll(): void {
        for (let i = 0; i < tracks.length; i++) {
            tracks[i].active = false;
            tracks[i].frequency = 0;
        }
        mixerStopRequested = true;
        pins.analogWritePin(AnalogPin.P0, 0);
    }

    /**
     * Plays all started melodies together through the single P0 speaker output.
     */
    //% block="play all melodies together"
    //% blockId=dual_melody_play_all
    export function playAll(): void {
        if (mixerRunning) return;
        mixerRunning = true;
        mixerStopRequested = false;
        pins.analogSetPeriod(AnalogPin.P0, 50);

        let sampleRate = 8000;
        let sampleDelay = 125;
        let tau = 6.28318530718;
        let phases: number[] = [];
        for (let i = 0; i < tracks.length; i++) phases.push(0);

        while (!mixerStopRequested) {
            let now = control.millis();
            let mixed = 0;
            let anyActive = false;

            for (let i = 0; i < tracks.length; i++) {
                let t = tracks[i];
                if (t.active) {
                    anyActive = true;
                    if (now - t.noteStarted >= t.noteDuration) {
                        t.noteIndex++;
                        loadCurrentNote(t, now);
                    }
                    if (t.active && t.frequency > 0) {
                        mixed += Math.sin(phases[i]) * (t.volume / 100) * 0.22;
                        phases[i] += tau * t.frequency / sampleRate;
                        if (phases[i] >= tau) phases[i] -= tau;
                    }
                }
            }

            if (!anyActive) break;

            let duty = Math.round(512 + mixed * 511);
            if (duty < 0) duty = 0;
            if (duty > 1023) duty = 1023;
            pins.analogWritePin(AnalogPin.P0, duty);
            control.waitMicros(sampleDelay);
        }

        pins.analogWritePin(AnalogPin.P0, 0);
        mixerRunning = false;
        mixerStopRequested = false;
    }
}
