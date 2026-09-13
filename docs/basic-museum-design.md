# BASIC Museum — Master Design (Doc 00)

**Working title:** BASIC Museum
**One-liner:** A hands-on, browser-based teaching and study tool for early BASIC dialects. Pick a flavor, read annotated listings, run them on a faithful reimplementation — or flip a switch and run the same listing on the real ROM.
**Stack:** Nuxt 4 · Nuxt UI v4 · TypeScript · pnpm · static generation → Netlify
**Backend:** None. Entire app is client-side. No database.
**Status:** Draft v0.5 — design review applied; ready for Phase 0/1a docs
**Changelog:** v0.5 split Phase 1 into 1a/1b and added Phase 0 (§9); defined `MachineEvent`, added `sendKey`/`reset` and moved `RuntimeOptions` into the `Runtime` contract (§3.0); added `callModel`, `ifForm`, `relationalTrue`, `editing` and five other fields to `DialectProfile` (§3.1); added §3.1a on the profile system's real coverage; corrected Altair 4K (no `DEF FN`, no `ON…GOTO`, optional `SIN`) and replaced two demos built on them (§4, §5.2); promoted GW-BASIC to dialect #15 and disabled QBasic's ROM toggle (§2, §3.7); noted that the Pittman fallback is a different CPU, not a different ROM (§3.7); replaced the Rosetta rule with `parity: strict | annotated` and made Rosetta A's target injected (§5.3); cut the catalogue contract to five per dialect (§5.1); split every theme into Authentic/Accessible palettes (§7); added the block-tier font dependency (§3.6); added quirk provenance `source` (§4, §8); added on-screen keyboards and changed dual-runtime "lockstep" to event-synchronised (§6); added audience (§1) and content licensing (§12).
**Prior:** v0.4 resolved internal contradictions (graphics scope, `/compare` phase, GW-BASIC), added determinism (§3.8), entry-mode/ROM interaction and BREAK delivery (§3.0), moved Dartmouth to 4th edition, corrected licensing notes, added build tooling and e2e/a11y testing.

---

## 1. Purpose

Early BASICs are best understood by *reading* and *using* them — seeing how the same program is written seventeen ways, typing `10 PRINT "HELLO"` and watching Tiny BASIC choke on the quotes, or watching Sinclair BASIC refuse to let you type a syntax error at all. Existing emulators recreate whole machines (ROMs, video chips, tape loading) and treat the language as incidental. This project puts the language first: a **museum engine** reimplements each dialect as a few hundred lines of declarative profile on a shared interpreter, so the whole collection fits on one static site and every listing can be annotated and diffed. Where a ROM is legally available, an **Authentic ROM** runtime runs the same listing on an emulated CPU as ground truth.

Goals:

1. **The code is the exhibit.** The primary artifact a visitor looks at is a program listing, readable in full, with the dialect's differences visible in the source. The running terminal is the proof that the listing is real — not the main event. A dull program is fine; its code still shows how the dialect thinks.
2. A visitor can go hands-on with a dozen-plus dialects in under a minute each.
3. Every dialect ships with ten sample programs, including one that fails in that dialect and works in the next.
4. The interpreter core is one engine; dialects are declarative profiles.
5. The app is fully keyboard-operable and WCAG 2.1 AA accessible despite being a retro terminal.
6. Where a ROM is legally distributable, a visitor can toggle **Authentic ROM** mode and run the same listing on an emulated CPU with the original interpreter. The museum engine is the study tool; the ROM is the ground truth.

**Who this is for.** Primary: **an experienced developer who is curious about where this came from.** Someone who has written plenty of code, does not need programming explained, and has no particular reason to have met a 1976 dialect. What they want is the *specifics* — what this language actually did, why it was built that way, what it was like to live with — and the *history* around it. Write for a reader who will be bored by an introduction to variables and delighted by the fact that Palo Alto Tiny BASIC used `;` as a statement separator and nobody else did. That is the BYTE standard (§6), and BYTE's readers were exactly this person.

Secondary: **students, if the site is ever used for teaching.** A BASIC museum is a natural way to show what the post-Altair years were actually like, and the material should hold up in front of a class — but it is written for the curious professional first, and a classroom is a use it should survive rather than a brief it is built to.

Tertiary: retro hobbyists, whose front door is `/[dialect]` and the ROM toggle.

The one rule all three share: **no page may leave "why does this exist?" unanswered.** A listing without its history is half the exhibit. This ordering is what §9's phasing encodes; if it is ever reversed, §9 must be reversed with it.

**The window this museum covers.** The collection opens at Dartmouth to establish the ancestor, but its centre of gravity is **the post-Altair years, 1975 onward** — the moment a computer became something an individual could own, and BASIC became the language they met first. That is the argument the timeline makes: not that BASIC was the best language of its era, but that it was the one in the room.

**The languages this museum does not implement, and why they still matter here.** COBOL, FORTRAN and Pascal are out of scope as implementations — this is a museum of BASIC dialects, and each of those deserves its own. But BASIC's significance is partly *relative* to them, and the history panels (§6) should say so where it is load-bearing: FORTRAN is what Dartmouth BASIC was a deliberate simplification of; Pascal is the structured-programming argument that BBC BASIC answered and Microsoft's line did not until 1991; COBOL is the reminder that "the language most people wrote in" and "the language most code was written in" were different answers for the whole period. Context, not coverage.

Non-goals: cycle-accurate video/sound, tape/disk I/O, and full machine emulation *in the museum engine*. The ROM runtime does real CPU emulation but only as much machine as the ROM needs to boot and talk to a text screen.

---

## 2. The Collection

Ordered roughly by implementation difficulty. "Core" dialects ship in Phases 1–3; "Extended" and "Exotic" are later phases. The **Axis** column names what each dialect teaches that the previous one didn't.

| # | Dialect | Year | Tier | CPU | ROM mode | Numbers | Strings | Terminal | Axis it demonstrates |
|---|---|---|---|---|---|---|---|---|---|
| 0 | Dartmouth BASIC (4th ed.) | 1968 | Core | GE-635 | No (no micro) | float | yes (`A$`) | 72-col teletype | The origin as everyone copied it; `LET` mandatory; `INPUT`, strings, `DATA`; compiled feel |
| 1 | Palo Alto Tiny BASIC | 1976 | Core | 8080 | **Yes** — PD listing, assemble ourselves | int16 | none | 72-col teletype | Minimalism; A–Z only; `@` array; overflow **errors** (`HOW?`) |
| 2 | Apple Integer BASIC | 1977 | Core | 6502 | No (Apple ROM) | int16 | yes (DIM'd) | 40-col | Strings + arrays on integers only |
| 3 | TRS-80 Level I | 1977 | Core | Z80 | No (Tandy ROM) | float (Wang's) | `A$`,`B$` only | 64-col | Tiny BASIC's mass-market descendant; abbreviations (`P.` for `PRINT`) |
| 4 | Microsoft Altair 4K | 1975 | Core | 8080 | **Yes** — MS-released source | float32 | none (4K) | 72-col teletype | The floating-point line begins; `FOR/NEXT`, functions |
| 5 | Commodore BASIC v2 | 1979–82 | Core | 6502 | Partial — MS 6502 BASIC (MIT) yes; Commodore KERNAL no | float40 | yes | 40-col, `READY.` | The one everyone remembers; `PEEK/POKE` culture |
| 6 | Applesoft | 1978 | Extended | 6502 | Partial — MS 6502 BASIC (MIT) yes; Apple Monitor ROM no | float40 | yes | 40-col | MS BASIC replacing Integer on the same machine (A/B demo) |
| 7 | Atari BASIC | 1979 | Extended | 6502 | No (Atari ROM) | float (BCD) | `DIM`'d, no string arrays | 40-col | Tokenized-on-entry: syntax errors at typing time |
| 8 | Sinclair ZX81 / Spectrum | 1981 | Extended | Z80 | **Yes** — Amstrad permits distribution | float | yes | 32-col | Single-keypress keywords; errors impossible to type |
| 9 | BBC BASIC | 1981 | Extended | 6502 | **Yes** — Acorn-tolerated; also modern BBC BASIC for SDL/JS (zlib) | float/int (`%`) | yes | 40/80-col | Structured: `PROC`, `REPEAT/UNTIL`, `WHILE`; the destination |
| 10 | Locomotive BASIC (CPC) | 1984 | Extended | Z80 | **Yes** — Amstrad permits distribution | float | yes | 40/80-col | `EVERY`/`AFTER` timers; interrupt-driven |
| 11 | MINOL | 1976 | Exotic | 8080 | **Yes** — PD listing | int8 | via memory | 72-col | Absurdly minimal; 8-bit variables |
| 12 | NIBL (SC/MP) | 1976 | Exotic | SC/MP | Likely — PD listing, needs an SC/MP core | int16 | no | 72-col | Industrial Tiny BASIC; `DO/UNTIL`, `@` memory |
| 13 | Sharp PC-1211 pocket BASIC | 1980 | Exotic | Sharp 4-bit | No (Sharp ROM, obscure CPU) | float | yes | **24-col single line** | One-line LCD; `PAUSE`; the constraint is the point |
| 14 | BASIC09 (OS-9) | 1980 | Exotic | 6809 | Maybe — NitrOS-9 is open; BASIC09 itself is Microware-licensed | int/real/byte | yes | 80-col | Typed variables, procedures; Pascal-flavored |
| 15 | GW-BASIC | 1983 | Extended | x86 | **Yes** — MS-released source (MIT, 2020) | float32/64 | yes | 80-col | The last line-numbered BASIC; the PC generation of the MS line |
| 16 | QBasic | 1991 | Late | x86 | No — the QBasic binary is Microsoft-licensed; GW-BASIC (#15) is the nearest runnable relative and is its own dialect | int/single/double | yes | 80-col, editor | No line numbers; `SUB`/`FUNCTION`; the last mainstream one |

**Why Dartmouth 4th edition, not 1964's 2nd:** the 2nd edition has no `INPUT` and no strings, so it can't run the Rosetta programs (§5.3). The 4th edition (1968) is still Dartmouth on the GE time-sharing system, and it is the version whose `INPUT`, strings, and `DATA` every microcomputer BASIC copied — a more honest "origin" for a study tool. The info panel notes what 1964 lacked.

**Why GW-BASIC is a dialect and not a stand-in.** v0.4 excluded GW-BASIC as redundant and then used it as QBasic's ROM oracle. It cannot be that: GW-BASIC has no `SUB`/`FUNCTION`, no `SELECT CASE`, no `DO…LOOP`, and requires line numbers, so it cannot run a single program that uses the features QBasic exists in this collection to demonstrate. That is a different case from MS 6502 BASIC, which really does run nearly the same programs as Commodore v2. Since the MIT-licensed image ships anyway, GW-BASIC gets its own slot — where it earns one, as the end of the line-numbered line and the direct A/B that shows what 1991 removed — and QBasic's ROM toggle is disabled with a stated reason (§3.7). Its Bridge writes itself: the same program with and without line numbers.

**Not included (and why):** Visual Basic (not a terminal language); sprite/sound-chip programming on any machine (a language museum, not a demoscene).

---

## 3. Architecture Overview

```
app/
  components/
    Terminal.vue           ← screen buffer, cursor, themes, input modes
    DialectPicker.vue
    ProgramDrawer.vue
    KeywordBar.vue         ← Sinclair single-key mode only
  pages/
    index.vue
    [dialect].vue          ← /tiny, /c64, /bbc ... shareable per-dialect URLs
  composables/
    useMachine.ts          ← binds the active Runtime to Terminal + code panel
    useRuntimeToggle.ts    ← Museum ⇄ Authentic ROM switch, per dialect
interpreter/               ← framework-free TS, Vitest-tested, zero DOM refs
  core/
    tokenizer.ts
    parser.ts              ← recursive descent → AST per line
    executor.ts            ← generator-based statement runner
    numeric/
      int16.ts  int8.ts  float32.ts  float40.ts  bcd.ts
    strings.ts
    arrays.ts
    errors.ts
  dialects/
    tiny-palo-alto.ts
    integer-basic.ts
    ...                    ← one profile per dialect
  runtime.ts               ← Runtime interface (both engines implement it)
  entry/
    line-editor.ts         ← classic "type a line, store it" model
    tokenizing-entry.ts    ← Atari: parse on entry, reject bad lines
    keyword-entry.ts       ← Sinclair: keys emit keywords
    full-screen-editor.ts  ← QBasic: no line numbers, editor pane
rom-runtime/               ← lazy-loaded; never in the main bundle
  cpu/
    i8080.ts  z80.ts  m6502.ts  scmp.ts
  machines/
    tiny-8080.ts           ← 8080 + serial console, PD Tiny BASIC assembled
    altair.ts              ← 8080 + serial console, MS 4K/8K BASIC
    zx81.ts  spectrum.ts   ← Z80 + minimal ULA (display file, keyboard)
    cpc.ts                 ← Z80 + text-mode CRTC/Gate Array subset
    bbc.ts                 ← 6502 + Mode 7 text, or embed a JS BBC core
    msbasic-6502.ts        ← 6502 + serial console for the MIT BASIC source
  roms/                    ← only freely-licensed images; LICENSES.md alongside
  screen-bridge.ts         ← maps machine video RAM → Terminal text buffer
public/
  programs/<dialect>/*.bas + manifest.json
```

### 3.0 Two runtimes, one interface

```ts
type MachineEvent =
  | { type: 'output'; text: string }                    // batched PRINT
  | { type: 'screen'; delta: ScreenDelta }              // ROM worker posts these
  | { type: 'input';  prompt: string }                  // resumed with a line
  | { type: 'line';   line: number }                    // live line tracking
  | { type: 'halt';   reason: 'end' | 'error' | 'break'; error?: BasicError };

interface RuntimeOptions {                              // see §3.8; lives here because it is contract
  seed?: number;                                        // fixes RND
  clock?: 'wall' | 'deterministic';                     // frame/timer counter source
  inputScript?: Array<{ line: string; afterMs?: number }>;
}

interface Runtime {
  id: 'museum' | 'rom';
  boot(opts?: RuntimeOptions): AsyncGenerator<MachineEvent>;   // sign-on, prompt
  reset(): void;                                  // back to sign-on, program cleared
  currentLine?(): number | null;                  // for live line tracking; null if unknown
  sendKey(key: KeyEvent): void;                   // the primitive input path
  typeLine(line: string): void;                   // convenience; wraps sendKey
  loadProgram(src: string): Promise<void>;        // "paste" through the entry mode
  run(opts?: RuntimeOptions): AsyncGenerator<MachineEvent>;
  break(): void;
  screen(): ScreenBuffer;                         // snapshot; incremental updates arrive as 'screen' events
  capabilities(): {
    graphics: Tier[]; sound: boolean; speedControl: boolean;
    entryState: boolean;                          // can the KeywordBar read the real mode?
    lineTracking: boolean;                        // does currentLine() work in this runtime?
  };
}
```

**Why `sendKey` is the primitive.** Two of the three showpiece entry modes (§3.4) are defined by what happens *between* keystrokes: Sinclair emits a whole keyword on one keypress, and Atari rejects a line the moment Enter is pressed, with the fault position marked. Neither is expressible as `typeLine`. `typeLine` exists only as sugar for scripted input and program loading and is implemented on top of `sendKey` in both runtimes. A line-granularity input path would have to be torn out in Phase 2, so it is not one.

The Terminal, code panel, drawer, and share-by-URL all bind to `Runtime`, never to an engine. `useRuntimeToggle` swaps implementations for the current dialect and re-loads the current listing, so a visitor can type a program, watch it run in the museum engine, flip the toggle, and watch the *real interpreter* run the identical text. Dialects without a legal ROM simply report `rom: unavailable` and the toggle is disabled with an explanation.

The ROM runtime's `screen()` is produced by `screen-bridge.ts`, which reads the machine's video RAM (or serial output for the teletype machines) and writes it into the same `ScreenBuffer` the museum engine uses. That keeps the accessibility layer (§7) intact in both modes — the ROM's output is text in the DOM, not a framebuffer.

**Sync inside, async outside.** The museum executor (§3.2) is a plain synchronous generator so it stays trivially testable; `MuseumRuntime` wraps it and exposes the `AsyncGenerator` interface above. `RomRuntime` is async because the CPU runs in a Web Worker.

**Entry modes in ROM mode.** The museum `EntryMode` layer (§3.4) is bypassed when the ROM runtime is active: the ROM owns line entry, and keystrokes are delivered to the machine's keyboard (serial input for teletype machines, keyboard matrix for home computers). `loadProgram()` in ROM mode "types" the listing into the machine, character by character for teletype ROMs, or by injecting keyword tokens through the keyboard matrix for the ZX81/Spectrum. Any overlay that reflects entry state (the Sinclair `KeywordBar`) reads the ROM's own mode from its system variable (`MODE` on the ZX81/Spectrum) rather than from the museum state machine, so the overlay stays truthful in both runtimes. If a ROM's entry state can't be read, the overlay hides itself.

**BREAK delivery.** Museum: `break()` sets a flag checked at every yield. ROM: `break()` is machine-specific — Ctrl-C on the serial console for Tiny/Altair/MS 6502, the BREAK key (Shift+Space on Sinclair, Escape on BBC/CPC) through the keyboard matrix. Each machine definition declares its break sequence; the Terminal's Esc key and on-screen button map to it.

### 3.1 Core principle: one engine, many profiles

Early BASICs share ~80% of their semantics. Writing 15 interpreters is the trap. Instead, one tokenizer/parser/executor consults a **DialectProfile** for every decision that varies.

```ts
interface DialectProfile {
  id: string;                 // 'tiny-palo-alto'
  name: string; year: number;
  numeric: NumericModel;      // int8 | int16 | float32 | float40 | bcd | typed
  strings: 'none' | 'fixed-vars' | 'dim-required' | 'dynamic';
  arrays: 'none' | 'single-@' | 'dim' | 'auto-dim-10';
  keywords: KeywordTable;     // which statements/functions exist + abbreviations
  entryMode: 'line' | 'tokenizing' | 'keyword' | 'editor';
  screen: { cols: number; rows: number; theme: ThemeId; singleLine?: boolean };
  prompt: string;             // 'OK' | 'READY.' | '>' | ']' ...
  errors: ErrorTable;         // exact text: '?SYNTAX ERROR' vs 'WHAT?' vs '*** SYNTAX ERR'
  printZones: { width: number; commaZones: boolean };

  // control flow, syntax shape and call model — without these the executor
  // hard-codes exactly what this section says it never hard-codes
  callModel: 'gosub' | 'procedures' | 'typed-procedures';
  ifForm: 'then-line' | 'then-statement' | 'then-else' | 'block';
  statementSeparator: ':' | null;   // null for Tiny, Dartmouth, MINOL
  lineNumbers: 'required' | 'optional' | 'none';
  maxLineLength: number;            // 72 | 64 | 40 | 24
  logicalOps: string[];             // [] for Tiny; ['AND','OR','NOT'] for MS; +['EOR'] for BBC
  relationalTrue: -1 | 1;           // MS BASICs: -1. Integer BASIC: 1.
  editing: { list: boolean; renum: boolean; cont: boolean; auto: boolean; del: boolean };

  quirks: QuirkFlags;         // documented deviations, each with a test and a source (§8)
  extensions?: StatementHandler[];  // dialect-only statements (PROC, EVERY, PAUSE)
}
```

The executor asks the profile "does `FOR` exist?", "how do I add two numbers?", "what's the error text for a bad line?" — it never hard-codes a dialect.

`relationalTrue` earns its own quirk test: `PRINT (1=1)` gives `-1` on a Commodore and `1` on an Apple II. It is one line of code and two different philosophies about what a comparison *is*. `editing` covers the commands v0.4 omitted entirely — `LIST`, `RENUM`, `AUTO`, `DEL`, and especially `CONT` after BREAK, which is a real dialect marker and is miserable to retrofit into a generator-based executor once several profiles assume it cannot happen.

### 3.1a Where the profile system stops

"One engine, many profiles" is true for two-thirds of the collection and not the other third. Saying so here is cheaper than discovering it in Phase 5.

**Dialects 0–8 (Dartmouth through Sinclair) are fully described by `DialectProfile`.** They differ in numerics, keywords, error text, entry mode and screen shape, and they share one execution model: a flat program, a GOSUB return stack, and global variables. These are the dialects the profile system makes nearly free, and it does.

**Dialects 9–16 are profile + extension module.** BBC's `PROC`/`FN` with parameters, `LOCAL`, and recursion need a real frame stack, not a return-address stack. Locomotive's `EVERY`/`AFTER` need a scheduler in the executor loop. BASIC09 needs typed variables, a procedure workspace, and named-procedure invocation. QBasic needs `SUB`/`FUNCTION` with `SHARED`. Each ships as a `DialectProfile` plus a TypeScript module registered through `extensions[]`, which installs statement handlers and — wherever `callModel !== 'gosub'` — an alternate call/scope implementation the executor delegates to.

This is not the abstraction failing. The profile system was scoped to make the first nine dialects cheap; the last eight are where the language actually changed, which is the reason for including them at all. Phase docs for 5 and 7 budget an extension module per dialect, not a profile.

### 3.2 Execution model

The executor is a **generator function** (`function* run(program, profile)`). It yields:

- every N statements (default 200) so the UI stays responsive and infinite loops can't freeze the tab;
- an `{ type: 'input', prompt }` request on `INPUT`, resuming with the user's line;
- an `{ type: 'output', text }` for `PRINT` (batched);
- an `{ type: 'halt', reason }` on `END`, error, or BREAK.

`useMachine.ts` drives the generator with `requestAnimationFrame` or a short `setTimeout`, feeds output to the Terminal buffer, and handles BREAK (Ctrl-C / Esc / on-screen button).

Optional **speed throttle**: emulate the ~300-baud teletype feel for Dartmouth/Tiny/Altair (character-by-character output) versus instant screen for C64/BBC. A toggle, default on for teletype dialects.

### 3.3 Numeric models

This is the single largest source of "does it feel real?" fidelity.

| Model | Used by | Implementation |
|---|---|---|
| `int8` | MINOL | `(x & 0xFF)`, wrap silently |
| `int16` | Tiny, Integer BASIC, NIBL | `(x << 16) >> 16`. **Neither Tiny nor Integer BASIC wraps** — both raise an error, and the quirk is the wording: Tiny says `HOW?`, Integer BASIC says `*** >32767 ERR`. Silent wrapping belongs to MINOL's `int8`, not here. |
| `float32` | Altair 4K | `Math.fround()` everywhere; 6-digit `PRINT` formatting |
| `float40` | Commodore, Applesoft, MS 8K | Emulate MS 5-byte float: 32-bit mantissa + 8-bit exponent. Simplest faithful route: do math in JS doubles, round mantissa to 32 bits after each op, format with MS's 9-digit rules. Reproduces classic `0.1+0.2` display artifacts. |
| `bcd` | Atari | 6-byte BCD with 10 decimal digits; implement as decimal-string math or a small BCD class. Atari's slowness is not emulated. |
| `typed` | BBC (`%` suffix), BASIC09, QBasic | Variable name suffix or declaration selects int32/float64. |

`PRINT` number formatting is per-model and per-dialect (leading space for positives, trailing space, `1E+10` thresholds). Each gets fixture tests taken from real machine output.

### 3.4 Entry modes (where the *terminal* differs, not just the interpreter)

Most dialects use the classic line-editor model: type a line, if it starts with a number store it, else execute it immediately. Three dialects need something else, and these are the museum's showpieces.

**Decision (locked):** the `EntryMode` abstraction ships in Phase 1a, with line-editor as its only implementation, and `Runtime.sendKey` (§3.0) is what it consumes. The Terminal routes every keystroke through the active entry mode from day one. This is cheap now and nearly impossible to retrofit once several dialects are written against a naive keystroke model. ZX81 (keyword entry) is pulled forward to Phase 2 for the same reason: it is the single most shareable feature in the museum, and building it early proves the terminal architecture before six more dialects depend on it.

```ts
interface EntryMode {
  onKey(key: KeyEvent, buf: ScreenBuffer, state: MachineState): EntryAction;
  onEnter(line: string, program: Program, profile: DialectProfile): EnterResult;
  cursor(): CursorStyle;         // block | underline | sinclair-K/L/C/E/G
  overlay?(): Component | null;  // Sinclair KeywordBar, QBasic editor pane
}
```

**Tokenizing entry (Atari).** On Enter, the line is parsed immediately. A syntax error is displayed *now*, with the line echoed and an inverse-video cursor at the fault position. The line is stored anyway (Atari stored `ERROR-` lines). Implementation: `parser.parseLine()` runs at entry; result is cached so `RUN` never re-parses.

**Keyword entry (Sinclair).** The cursor has modes: `K` (keyword), `L` (letter), `C` (caps), `E`/`G` (extended). In `K` mode, pressing `P` emits `PRINT`. The Terminal shows a `KeywordBar` overlay mapping keys to keywords, and the cursor glyph changes. Because keywords are atomic tokens, most syntax errors become impossible; the remaining ones show as the Spectrum's `?` marker inserted at the fault. Implementation: `keyword-entry.ts` intercepts keystrokes before the buffer and maintains the mode state machine.

**Full-screen editor (QBasic).** No line numbers, no immediate mode. A simple textarea-based editor pane with an Immediate window below. Program is parsed as a whole on `RUN`. This dialect deliberately looks like an IDE, not a terminal, to make the point.

**Single-line display (Sharp PC-1211).** Screen is 1×24. Output scrolls horizontally; `PRINT` pauses until Enter; `PAUSE` shows briefly. The Terminal component supports `singleLine: true` and renders an LCD theme.

### 3.5 Terminal component

- Monospace grid renderer (a `<pre>`-based buffer, not `<canvas>`, so it's screen-reader-readable and selectable).
- Per-dialect theme: phosphor green (Tiny, Altair), paper white (Dartmouth teletype), Apple II green, TRS-80 white-on-black, C64 blue/light-blue with border, Spectrum white with `©` splash, BBC Mode 7 white, CPC yellow-on-blue, LCD grey-on-green.
- Optional CRT effects (scanlines, slight bloom) as a toggle, off by default for accessibility and `prefers-reduced-motion`.
- Cursor styles per dialect (block, underline, Sinclair's inverse letter).
- Themes are CSS variables; the buffer is dialect-agnostic.

### 3.6 Graphics layer

Every dialect gets at least one graphical demo, so graphics is in scope after all — but in three tiers, each cheap, and each dialect enables only the tier it historically had.

| Tier | Mechanism | Dialects | Implementation |
|---|---|---|---|
| **Character** | Plain `PRINT` art: plots, histograms, patterns | All | Nothing extra; it's the text buffer. Teletype dialects get the throttle for the "chart recorder" feel. |
| **Block / semi-graphics** | Low-res cells addressed by statement (`SET x,y`, `PLOT`, `GR`, PETSCII/ZX81 block chars, Mode 7 sixels) | Integer BASIC (40×40 `GR`), TRS-80 (128×48), C64 (PETSCII), ZX81/Spectrum (block chars), BBC Mode 7, Sharp (24×7 LCD dots) | Rendered as Unicode block/sextant characters *in the text grid* (`▀ ▄ █ ▘▝▖▗` and the U+1FB00 sextant block). Stays selectable and screen-reader-describable via an `aria-label` summary. Colour cells via per-character CSS. |
| **Pixel** | Vector/pixel statements (`HPLOT`, `PLOT/DRAWTO`, `DRAW`, `MOVE`, `CIRCLE`, `PSET`, `LINE`) | Applesoft `HGR`, Atari `GRAPHICS 3/7/8`, Spectrum, BBC `MODE 0–5`, Locomotive `MODE 0–2`, QBasic `SCREEN 12/13` | A `<canvas>` overlay positioned over (or beside) the text grid, sized to the dialect's native resolution and scaled with nearest-neighbour. Palette per dialect (Apple 6-colour hi-res artifacts approximated, Atari 128-colour, Spectrum 8+bright, BBC/CPC hardware palettes, VGA 256). Canvas gets `role="img"` with a generated description of what the program drew (shape counts, colours). |

**Font requirement (a Phase 2 deliverable, not a detail).** The block tier depends on glyph coverage that default system fonts do not have:

| Machine | Cell division | Unicode | Coverage |
|---|---|---|---|
| ZX81, Spectrum | 2×2 | U+2596–259F quadrants | Good — most monospace fonts |
| TRS-80 (128×48) | **2×3** | U+1FB00– sextants (Symbols for Legacy Computing, Unicode 13) | **Poor** — absent from the default fonts on macOS, iOS and Windows |
| BBC Mode 7 | 2×3 teletext sixels | U+1FB00– as above | **Poor** |
| Commodore | PETSCII | custom/private use | Requires a PETSCII font |

Without a bundled webfont the TRS-80 and BBC Mode 7 block demos render as tofu for most visitors — i.e. two of the collection's graphics tiers silently fail on the majority of machines. Budget a subsetted webfont (Iosevka and Unscii both cover the legacy-computing block and are openly licensed), verify the licence, subset aggressively, and add the CI check in §8 asserting that every codepoint the block renderer can emit is present in the shipped subset. The PETSCII font is a separate licence question — several of the good free ones are non-commercial only.

Graphics statements are `extensions[]` on the profile and dispatch to a `GraphicsDevice` interface (`plot`, `line`, `fill`, `clear`, `setPalette`). Text and graphics coexist as on the originals: Apple's split-screen `GR` with four text lines, Atari's text window, BBC's `VDU 5` overlay. Sound (`BEEP`, C64 SID pokes, CPC `SOUND`) is a small Web Audio stub — square wave only, off by default, because half the charm of `10 PRINT` on a C64 is silent.

### 3.7 Authentic ROM runtime

**Purpose.** Three things, in priority order: (1) *teaching* — the visitor sees that the museum listing is real, and can probe the actual interpreter's quirks (whatever `?SYNTAX ERROR` spacing the ROM actually emits comes from the ROM, not from us — see the provenance rule in §8); (2) *ground truth* — the ROM is the oracle for the golden-transcript tests in §8; (3) *honesty* — where the museum engine deviates, the info panel can say "the ROM does X; we do Y because Z."

**Scope of machine emulation.** Only what the ROM needs to boot to a prompt and talk to a text screen and keyboard. For the teletype-era dialects (Tiny, MINOL, Altair, MS 6502 BASIC) that is a CPU core plus a serial console — a few hundred lines. For the home computers it means the display file and keyboard matrix (ZX81/Spectrum ULA subset, CPC text mode, BBC Mode 7) but no sprites, no sound chip, no tape. Graphics-tier demos in ROM mode are supported only where the screen bridge can map the video RAM (Mode 7 sixels, ZX81 blocks, CPC text) — pixel modes show a "museum engine only" note.

**CPU cores.** Write or vendor small, well-tested TypeScript cores: 8080, Z80, 6502, SC/MP. Alternatively embed an existing JS machine emulator for one or two machines (JSBeeb for BBC, a ZX81 core) behind the same `Runtime` interface. Decision per machine, in the phase doc.

**Licensing rule (hard).** A ROM image is bundled only if its distribution is clearly permitted, and every image ships with a `LICENSES.md` entry citing the permission. Status by source, to be re-verified in each phase doc before bundling:

| Source | Status | Note |
|---|---|---|
| Palo Alto Tiny BASIC (Wang) | Permissive by long convention | Wang's "@COPYLEFT ALL WRONGS RESERVED" is a joke notice, not a formal grant; treated as freely usable for 50 years, and it is the only public-domain-by-convention BASIC written for the 8080. **There is no drop-in fallback.** Pittman's Tiny BASIC — the one formally placed in the public domain — is 6800 (later 6502, 1802), so falling back to it means building a *different CPU core*, not swapping a ROM image. If a stricter reading of Wang's notice is ever wanted the realistic options are (a) ship Tiny BASIC museum-only with the toggle disabled and a stated reason, or (b) move the Phase 1b ROM to Pittman-on-6800 and defer the 8080 core to Phase 3, where Altair needs it anyway. Decide before writing the assembler, not after. |
| MINOL, NIBL listings | Published in DDJ / by National Semi as type-ins | Treat as Tiny BASIC above; NIBL's status is the least clear — confirm before Phase 6. |
| Microsoft 6502 BASIC source | **MIT (2025)** | Unambiguous. Builds the "ancestor" ROM for Commodore/Applesoft. |
| Microsoft Altair 8080 BASIC source | **Verify before Phase 3** | Published as a PDF for the 50th anniversary; whether a rebuilt binary may be redistributed is not stated. If unclear, ship the Altair profile museum-only and leave the toggle disabled with the reason. |
| GW-BASIC source | **MIT (2020)** | Unambiguous. Builds dialect #15 in its own right (§2) — a genuine, unqualified ROM oracle, not a stand-in for QBasic. |
| Sinclair ZX81 / Spectrum ROMs | Amstrad permits distribution for emulation | Long-standing written permission; cite it. |
| Amstrad CPC ROMs | Amstrad permits distribution for emulation | Same permission. |
| Acorn BBC MOS / BASIC ROMs | Tolerated, not formally licensed | Widely distributed with Acorn's knowledge; **prefer the zlib-licensed modern BBC BASIC (SDL/JS) build** as the primary BBC ROM and note that it is a modern descendant, not the 1981 image. |
| Apple, Tandy, Atari, Sharp, Microware | **Never bundled** | Toggle disabled with reason. |

An advanced setting (Phase 8) may let a visitor load their own ROM file locally — never uploaded — which keeps the door open for the never-bundled machines without us distributing anything.

**Build tooling.** The public-domain ROMs are *listings*, not binaries. The build needs an 8080 assembler step (a JS 8080/Z80 assembler run at build time, or a checked-in binary with the assembler run once and the output hashed and committed alongside the source). This is a Phase 1b deliverable, not an afterthought: without it there is no Tiny BASIC ROM. Same for the MS 6502 source in Phase 3 (a 6502 assembler; the MIT repo builds with `ca65`-style tooling, so vendoring a JS 6502 assembler or committing the built image with its build script both work).

**And the listing is not machine-readable source.** Expect to transcribe it, adapt its pseudo-ops to whatever assembler is used, and fix typos introduced in the original typesetting — then debug the result against a CPU core that is itself unproven. That combination, not the assembler, is the risk. Mitigations, in order: (1) get the 8080 core passing an existing exerciser suite *before* pointing it at Tiny BASIC, so that a failure is unambiguously the ROM and not the CPU; (2) commit the assembled binary with its hash and its build script so the assembler runs once rather than on every CI build; (3) treat "PATB reaches its `OK` prompt" as a distinct tracked milestone, because it is the moment the whole ROM strategy is proven and everything downstream assumes it.

**A generic MS 6502 profile.** Parity-testing Commodore v2 against the MS 6502 "ancestor" ROM is not parity. So the museum engine gets a small extra profile, `ms-6502-basic`, that describes the generic build exactly (its prompt, error text, and sign-on), and *that* pair is parity-tested. Commodore v2 and Applesoft remain museum-only for parity purposes with manual oracles, plus a documented "ancestor diff" that lists what Commodore and Apple changed. The generic profile is also shown in the museum as a dialect in its own right — it's a real, historically important thing.

**ZX81 caveat (Phase 2 budget).** The ZX81 is a bigger jump than Tiny BASIC even though it's the second ROM. On the 8080 machines the ROM just writes characters to a serial port; the ZX81 ROM *generates the video signal itself* — the Z80 spends most of its time executing the display file, with the ULA supplying timing and the `NOP` trick for character fetches, and in SLOW mode the ROM relies on NMI/interrupt timing to interleave BASIC with display generation. A faithful screen bridge therefore has to emulate enough of the ULA (interrupt timing, `R` register refresh behaviour, the display-file walk) for the ROM not to hang. Mitigations: run the ROM in FAST mode (no display interleave; screen is rebuilt from the display file at `D_FILE` after each `PRINT`), crib the display-file logic from an existing small JS ZX81 emulator rather than deriving it from the schematic, and treat pixel-accurate video as out of scope. The Phase 2 doc should budget the ZX81 ROM as roughly the same effort as the Z80 core itself, and must not block the museum-engine ZX81 (keyword entry) on it.

**"Partial" ROM cases.** Microsoft's MIT-licensed 6502 BASIC source builds a generic BASIC that is the *ancestor* of Commodore v2 and Applesoft but not identical to either shipped ROM. For those dialects the toggle is labelled "MS 6502 BASIC (ancestor)" rather than "Commodore ROM," and the info panel explains the gap. Honesty over marketing.

**QBasic is not a partial ROM case — it is a disabled one.** v0.4 had GW-BASIC standing in for QBasic. It cannot: GW-BASIC has no `SUB`/`FUNCTION`, no `SELECT CASE`, no `DO…LOOP`, and requires line numbers, so it cannot run any program that exercises what QBasic is here to show. MS 6502 BASIC really is Commodore v2's ancestor and runs nearly the same programs; GW-BASIC and QBasic are a generation apart. GW-BASIC is therefore dialect #15 in its own right with a genuine, fully oracle-tested ROM (§2), and QBasic's toggle is disabled with the reason "the QBasic binary is Microsoft-licensed; GW-BASIC (#15) is the nearest runnable relative and is a dialect of its own."

**Bundle discipline.** The ROM runtime and every core are lazy-loaded chunks; a visitor who never flips the toggle downloads none of it. CPU emulation runs in a Web Worker so a runaway program can't freeze the page; the worker posts screen deltas to the bridge.

### 3.8 Determinism (required for the test strategy)

The Rosetta rule (§5.3), the golden transcripts, and the parity tests (§8) all assume that running the same listing twice yields the same transcript. Three things make that false unless handled:

- **`RND`.** The museum engine's `RND` is a seedable PRNG per profile (a small LCG or xorshift; the *algorithm* need not match the ROM's, only the seedability). Under test the seed is fixed; interactively it is seeded from time. Where a dialect's `RND` semantics matter for the demo (`RND(1)` fraction vs. `RND(N)` integer), that's a profile setting; the underlying generator is shared.
- **Clock.** Every `Runtime` exposes a `clock` source. The museum engine uses it for `TIME`/`TI$`/`EVERY`; the ROM machines use it for their frame/timer interrupts *and* for whatever the ROM seeds `RND` from (the frame counter on Commodore, the `FRAMES` system variable on Sinclair, `R` and refresh on the ZX81). Under test the clock is a deterministic counter; interactively it's wall-clock.
- **Scripted input.** `Runtime.run()` accepts an optional input script (an array of lines with optional delays). `INPUT`/`INKEY$`/`GET` consume from the script under test and from the keyboard interactively. The same script drives both runtimes in parity tests.

`RuntimeOptions` is defined in §3.0 rather than here, because it is part of the `Runtime` contract that `boot()` and `run()` accept — not a testing convenience layered on top of one. Anything that can only be made deterministic from outside the interface will not be deterministic in the ROM runtime, where "outside" is a different thread.

Transcripts are normalised before comparison only for the dialect's prompt string and `PRINT` numeric spacing; nothing else. If a ROM's `RND` cannot be made deterministic (a hardware noise source), that dialect's Rosetta A is tested with a fixed target injected via `POKE`/scripted `LET` and the deviation is documented.

---

## 4. Per-Dialect Emulation Notes

What each profile needs beyond the shared engine. "Δ" = delta from the previous tier.

**0 · Dartmouth (4th ed., 1968).** Float math, `LET` required, `PRINT` with 15-char zones, `INPUT`, string variables (`A$`, no functions on them beyond comparison and `CHANGE`), `DATA/READ/RESTORE`, `DEF FN`, `GOSUB`, `DIM`, `MAT` statements (subset: `MAT PRINT`, `MAT READ`), `END` mandatory as the last line. Errors are terse compiler-style messages reported before the run (`ILLEGAL FORMULA IN 40`). Teletype throttle on. Info panel notes what the 1964 2nd edition lacked (`INPUT`, strings).

**1 · Palo Alto Tiny BASIC.** int16, 26 variables, `@(n)` single array using free memory, `RND(n)`, `ABS`, `SIZE`, `INPUT` with optional prompt string, `PRINT` with `#n` width format. **`FOR`/`NEXT` with optional `STEP`** — Wang added it, and it is one of PATB's most notable departures from Allison's design note. **No `THEN`**: the form is `IF <expr> <statement>`, the condition followed directly by the command it guards. `LET` is **optional** ("Implied = LET" in the manual's own abbreviation table), though period listings printed it anyway. Several statements may share a line, separated by **`;`** rather than the `:` everyone else settled on. Error text: `WHAT?` (syntax), `HOW?` (runtime — including **numeric overflow**, which errors rather than wrapping), `SORRY` (out of memory). Abbreviations by `.` (`PR.`). Line length 72. This is the reference implementation for the engine; everything else is a superset or sibling.

**2 · Apple Integer BASIC.** Δ: strings (must `DIM A$(n)`, substring by `A$(3,5)`), arrays via `DIM`, `MOD`, `#` as not-equal, `TAB`, `VTAB`, `CALL`/`PEEK`/`POKE` stubbed, `AUTO`, `DEL`, and lo-res `GR`/`COLOR=`/`PLOT`/`HLIN`/`VLIN` on the block tier (§3.6). Overflow is an error (`*** >32767 ERR`), not a wrap. Prompt is `>`. Screen 40 columns; `PRINT` zones are 8 wide.

**3 · TRS-80 Level I.** Δ from Tiny: float math (Wang added it), exactly two strings `A$` and `B$`, `PRINT AT`, `POINT/SET/RESET` for 128×48 block graphics (render as a small block-graphics layer in the terminal — cheap and charming), heavy abbreviations (`P.`, `G.`, `IN.`). Errors: `WHAT?`, `HOW?`, `SORRY`. Screen 64 columns. Prompt `READY` then `>`.

**4 · Microsoft Altair 4K.** Δ: float32, `FOR/NEXT/STEP`, `GOSUB`, `DATA/READ/RESTORE`, `DIM`, and a deliberately thin function set — `ABS`, `INT`, `RND`, `SGN`, `SQR`, `TAB`, `USR`. **No `DEF FN`, no `ON…GOTO`, no strings** — all three arrived in 8K, and their absence is the exhibit, not an omission to paper over. The sign-on asks `MEMORY SIZE?`, `TERMINAL WIDTH?`, and then whether `SIN` is wanted at all: in 4K, trigonometry is bought at boot with program space. Errors are two-letter codes: `SN ERROR`, `OV ERROR`, `US ERROR`. Teletype throttle on. Offer 8K as a sub-profile toggle so the A/B is one click.

**5 · Commodore BASIC v2.** Δ: float40, dynamic strings, `LEFT$/MID$/RIGHT$/CHR$/ASC/STR$/VAL`, `GET`, `PEEK/POKE/SYS` (POKE 53280/53281 change border/background colour — worth emulating; everything else no-op), PETSCII: map a subset for the `{CLR}`, `{HOME}`, colour codes and the classic `CHR$(205.5+RND(1))` maze. `READY.` prompt. The often-repeated `?SYNTAX  ERROR` double space is `source: 'pending'` (§8) until a ROM run settles it — the MS error routine prints `?` + message + ` ERROR`, which yields one space, and no quirk ships from folklore. Cursor keys and screen editing (typing over an existing line to edit it) — implement as the Terminal's "screen-edit" input mode.

**6 · Applesoft.** Mostly a Commodore-v2 sibling with different formatting and `]` prompt; `HOME`, `HTAB/VTAB`, `INVERSE/NORMAL/FLASH`, `ONERR GOTO`. Ships as a variant profile with a side-by-side page: "same program, Integer vs Applesoft".

**7 · Atari BASIC.** Δ: tokenizing entry, BCD numerics, `DIM` required for strings, no string arrays (substring via `A$(3,5)`), `TRAP`, `GRAPHICS 0/3/7` with `PLOT/DRAWTO/SETCOLOR/COLOR` on the pixel tier (§3.6; `GRAPHICS 8` optional), `POSITION`, error numbers (`ERROR-   8`). Screen 38 columns visible (margins).

**8 · Sinclair.** Δ: keyword entry mode with `K/L/C/E/G` cursor; `LET` mandatory; `DIM` fixed-length strings; slicing `A$(2 TO 4)`; `PRINT AT`; `INKEY$`. Error reports differ by machine and are quirk-table entries: ZX81 prints a terse report code `2/10` (error 2 at line 10); Spectrum prints `2 Variable not found, 10:1` at the bottom of the screen. ZX81 (1K, no lowercase, 32 col, `K/L/F/G` cursor) and Spectrum (48K, lowercase, colour attributes, `K/L/C/E/G` cursor, pixel `PLOT/DRAW/CIRCLE`) as two profiles sharing the entry mode.

**9 · BBC BASIC.** Δ: `PROC`/`FN` with parameters and `LOCAL`, `REPEAT/UNTIL`, `WHILE/ENDWHILE` (V), `IF…THEN…ELSE`, integer variables `A%`, indirection operators `?` and `!` (stubbed to a sandbox memory), `MODE`, `VDU` (subset), `*` OS commands (`*FX` no-op). Errors are named and abortable (`No such variable at line 20`). This profile has the most `extensions[]`.

**10 · Locomotive BASIC.** Δ: `EVERY n,t GOSUB` and `AFTER n,t GOSUB` timer interrupts — implement in the executor as a scheduler checked at each yield point; `WHILE/WEND`; `ON BREAK GOSUB`; `INK/PAPER/PEN` colour (map to theme vars); `WINDOW`.

**11 · MINOL.** int8 everything; strings are byte sequences in memory; `$` operator; `!` for indirection. Tiny profile with `numeric: 'int8'` and a 256-byte sandbox. Include mostly as a curiosity with one program showing 8-bit wrap.

**12 · NIBL.** Tiny profile plus `DO/UNTIL`, `@` memory access, `LINK` (stub), `PAGE`. Sample program: a simulated "control the pump" loop reading a fake sensor.

**13 · Sharp PC-1211.** Single-line terminal; `PAUSE`; `BEEP`; `USING`; `AREAD`; `DEF` key mode; 26 variables + `A(n)` array aliasing. Programs are short by necessity; samples emphasise calculator-style use.

**14 · BASIC09.** Typed variables (`DIM x:INTEGER`), `PROCEDURE` files, `LOOP/ENDLOOP`, `EXITIF`, `PARAM`. No line numbers required. Uses the editor entry mode with a "workspace" of named procedures.

**15 · GW-BASIC.** Δ from Commodore/Applesoft: the same MS line grown up on the PC — line numbers still required, `WHILE/WEND`, `DEF FN`, `PRINT USING`, `LINE INPUT`, double precision (`#` suffix), `SCREEN`/`PSET`/`LINE`/`CIRCLE`/`PAINT` on the pixel tier (§3.6), `KEY` function-key line, `ON ERROR GOTO`. **No `SUB`/`FUNCTION`, no `SELECT CASE`, no `DO…LOOP`** — which is exactly the point of putting it next to QBasic. Because the source is MIT (§3.7) this is one of the few dialects with a true, unqualified ROM oracle, so it carries more golden fixtures than its size suggests.

**16 · QBasic.** Editor mode; `SUB/FUNCTION`, `DO…LOOP`, `SELECT CASE`, typed suffixes, `PRINT USING`, `SCREEN 12/13` with `PSET/LINE/CIRCLE/PAINT` on the pixel tier (§3.6), `COLOR`, `LOCATE`. This is the largest profile and the only one where line numbers are optional labels. ROM toggle disabled (§3.7); its A/B partner is #15, one dialect back.

---

## 5. Sample Programs

Directory: `public/programs/<dialect>/`, each with `manifest.json`:

```json
{
  "programs": [
    { "file": "hello.bas", "title": "Hello (dialect quirks tour)", "year": 1976,
      "source": "original", "kind": "tour", "note": "Shows PRINT zones, RND, and INPUT prompt style." },
    { "file": "breaks-here.bas", "title": "Why this fails here", "kind": "bridge",
      "source": "original", "breaksIn": "tiny-palo-alto", "worksIn": "integer-basic",
      "note": "Uses a string variable. Tiny BASIC has no strings; Integer BASIC does." },
    { "file": "ball.bas", "title": "Bouncing Ball", "kind": "graphics",
      "graphics": "block", "source": "original" }
  ]
}
```

### 5.1 Demo design rules

- **Five required, ten aspirational.** The shipping contract per dialect is five programs: **Tour** (signature quirks in 15 lines), **Rosetta A**, **Rosetta B** (§5.3), **Bridge** (breaks here, works in the next tier), and **Graphics ×1**. That is what `manifest.json` validation enforces and what makes a phase done. The other five archetypes — **Game** (a period-style text game), **Math** (something that exposes the numeric model), **Data** (strings/arrays or their absence), **Classic** (a public-domain listing adapted), and a second **Graphics** — are backfill, and a dialect may ship with none of them. The §5.2 catalogue is the target list for that backfill, not a gate. *Rationale: the interpreter is roughly 30% of this build and the content is 70%. Seventeen dialects × ten programs is ~170 period-accurate, individually debugged listings, and no phase in §9 budgets an hour for writing them. Treating ten as a contract means every phase slips on program-writing rather than on architecture.*
- **Graphics on every dialect**, even the ones with no graphics statements: for those, "graphical" means teletype plots and character art, which is historically honest — that *was* the graphics.
- **Sources:** public domain (PCC, DDJ Tiny BASIC listings, *101 BASIC Computer Games* originals by Ahl are PD-adjacent but re-implement from the game description, not the listing), machine manuals' own type-in examples, or original code. Nothing lifted from copyrighted magazine listings.
- **Length:** 10–60 lines. A visitor should be able to read the whole thing in the drawer.
- **Annotated listings.** Each demo may carry a `notes` map of line number → one-sentence annotation ("there is no `THEN` here — the condition is followed directly by the command it guards"; "`LET` is optional in this dialect, but every listing of the period printed it"; "`A$(3,5)` is a substring, not an array element"). Annotations render as gutter markers in the code panel. The interesting-code test: if a line has nothing to annotate in *this* dialect, ask what it would look like in the neighbours.
- **Boring is allowed.** The demo's job is to make the dialect's syntax visible, not to entertain. A loan calculator in Tiny, Integer BASIC, and BBC BASIC is three different arguments about how to structure a loop.
- Every demo carries `kind`, and graphics demos carry `graphics: character | block | pixel`.
- The Bridge program's "Try it in [next dialect]" button is the museum's core interaction.

### 5.2 The catalogue

**0 · Dartmouth BASIC (4th ed., 1968)**
1. Tour — `LET` everywhere, 15-char `PRINT` zones, mandatory `END`, whole-program error report before the run
2. Compound interest table (Math — float formatting)
3. Prime finder to 100 (Math)
4. `DATA/READ` grade averager (Data)
5. `DEF FN` function tabulator (Classic — from the Dartmouth manual style)
6. Dice histogram with `RND` (Game-ish)
7. Amortization schedule (Classic)
8. **Graphics (character):** teletype sine wave plotted with `TAB` — the original computer graphic
9. **Graphics (character):** bar chart of a `DATA` list
10. Bridge → Tiny: `PRINT 1/3` gives `.333333` here and `0` in Tiny; then `LET X=40000` stops Tiny with `HOW?`. The bridge is the numeric model, not the loop — Tiny does have `FOR/NEXT`.

**1 · Palo Alto Tiny BASIC (1976)**
1. Tour — `WHAT?/HOW?/SORRY`, `PR.` abbreviations, `#` width format
2. Number Guess with `RND` (Game)
3. Fibonacci until overflow — the run stops with `HOW?` (Math — int16 range is an error here, not a wraparound)
4. `@()` array bubble sort (Data)
5. Hammurabi-lite, 20 lines (Classic)
6. Hi-Lo with `INPUT "PROMPT"` (Game)
7. Multiplication table with `#` alignment (Math)
8. **Graphics (character):** diamond/pyramid pattern loop
9. **Graphics (character):** sine wave with the `#` width trick (compare to Dartmouth's `TAB`)
10. Bridge → Integer BASIC: string variable `A$` — Tiny answers `WHAT?`

**2 · Apple Integer BASIC (1977)**
1. Tour — `>` prompt, `DIM A$(20)`, `A$(3,5)` substrings, `#` as not-equal
2. Word reverser (Data — substring style)
3. Factorial until `*** >32767 ERR` (Math — overflow as error, not wrap)
4. `MOD`-based calendar day finder (Math)
5. Tic-Tac-Toe vs. dumb computer (Game)
6. Craps (Classic)
7. Mad Libs with three `INPUT`s (Data)
8. **Graphics (block):** `GR` random colour mosaic — `COLOR=`, `PLOT`, `HLIN/VLIN`
9. **Graphics (block):** lo-res bouncing ball with edge bounce
10. Bridge → Level I: prints `1/3` — Integer BASIC gives `0`; Level I gives `.333333`

**3 · TRS-80 Level I (1977)**
1. Tour — `READY`/`>`, `P.` `G.` `IN.` abbreviations, only `A$` and `B$`
2. Two-string "Guess my name" — the whole string budget (Data)
3. Temperature conversion with float (Math)
4. Rock Paper Scissors (Game)
5. Blackjack scoring (Game)
6. Loan calculator (Classic)
7. Countdown timer via `FOR` delay loop (Tour-ish)
8. **Graphics (block):** bouncing ball with `SET/RESET` on the 128×48 grid
9. **Graphics (block):** kaleidoscope — mirrored random `SET` in four quadrants
10. Bridge → Altair 4K: uses `C$` — Level I says `WHAT?`

**4 · Microsoft Altair 4K (1975)**
1. Tour — `MEMORY SIZE?` sign-on, `SN ERROR` codes, `FOR/NEXT/STEP`
2. Lunar Lander, text (Classic — re-implemented from description)
3. Sine table, run once after answering `Y` to the `SIN` prompt and once after answering `N` (Math + Tour — trigonometry as a boot-time purchase, and float32's six-digit display)
4. Bisection square root vs. `SQR` (Math)
5. `DATA/READ` stock ticker averager (Data — numbers only, no strings in 4K)
6. Bagels-style number logic game (Game)
7. Menu built from an `IF…THEN <line>` ladder — the pattern every 4K program used because `ON…GOTO` did not exist yet (Tour)
8. **Graphics (character):** teletype-plotted damped oscillation
9. **Graphics (character):** Christmas tree of `*` with a random-ornament pass
10. Bridge → Commodore: `PRINT "HI"` — fine — then `A$="HI"` — `SN ERROR` in 4K, works in 8K/Commodore (offers 8K sub-profile too)

**5 · Commodore BASIC v2 (1977–82)**
1. Tour — `READY.`, `?SYNTAX  ERROR`, screen editing, `{CLR}`
2. Hunt the Wumpus (Classic)
3. `LEFT$/MID$/RIGHT$` palindrome checker (Data)
4. `0.1+0.2` and `1/3` display — the float40 gallery (Math)
5. String array sort with `SWAP`-less bubble (Data)
6. Eliza-lite, ten patterns (Game)
7. Life on a 20×20 grid (Classic)
8. **Graphics (block):** `10 PRINT CHR$(205.5+RND(1)); : GOTO 10` — the maze
9. **Graphics (block):** PETSCII ball with `POKE 53280/53281` border-colour flash
10. Bridge → Applesoft: `POKE 53280,0` — no effect on Apple; shows the machine-specific culture

**6 · Applesoft (1978)**
1. Tour — `]` prompt, `HOME`, `HTAB/VTAB`, `INVERSE/FLASH`
2. Same program as Integer BASIC #2 (word reverser) rewritten with `MID$` — the A/B page
3. `ONERR GOTO` demo — trap an error, keep going (Tour)
4. Hangman (Game)
5. Sieve of Eratosthenes to 1000 (Math)
6. Checkbook register (Classic)
7. Text-mode Snake (Game)
8. **Graphics (pixel):** `HGR` sine wave and axes with `HPLOT`
9. **Graphics (block):** `GR` colour bars cycling through the 16 lo-res colours
10. Bridge → Atari: `PRINT "HI"` with a deliberate typo — Applesoft accepts the line and errors at run; Atari refuses it at entry

**7 · Atari BASIC (1979)**
1. Tour — tokenizing entry, `ERROR-   8`, `DIM` for strings, `TRAP`
2. `DIM A$(100)` string builder with `A$(LEN(A$)+1)=` idiom (Data)
3. BCD precision showcase: `0.1*3`, `1/3*3` (Math — compare to C64)
4. Guess the Word (Game)
5. `TRAP`-protected number input (Tour)
6. Acey Ducey (Classic)
7. Towers of Hanoi iterative (Math)
8. **Graphics (pixel):** `GRAPHICS 7` spirograph with `PLOT/DRAWTO`
9. **Graphics (pixel):** `GRAPHICS 3` colour-cell random walk with `SETCOLOR`
10. Bridge → Sinclair: a line with a syntax error — Atari flags it; Sinclair won't let you type it

**8 · Sinclair ZX81 / Spectrum (1981)**
1. Tour — `K/L` cursor, keyword entry, `LET` mandatory, `2 Variable not found, 10:1`
2. Slicing: `A$(2 TO 4)` string tricks (Data)
3. `INKEY$` reaction timer (Game)
4. 3D Noughts-and-Crosses board display (Classic, ZX81 block chars)
5. Number Guess in 1K — fits the ZX81's RAM (Game)
6. `DIM A$(5,10)` fixed-width string array phone book (Data)
7. Loan repayment table with `PRINT AT` (Math)
8. **Graphics (block):** ZX81 bouncing ball in block characters, `PRINT AT`
9. **Graphics (pixel, Spectrum):** `CIRCLE`/`DRAW` rainbow rings with `INK` cycling
10. Bridge → BBC: `GOSUB` spaghetti that BBC rewrites as `PROC` — runs both ways, but see the difference

**9 · BBC BASIC (1981)**
1. Tour — `PROC`/`FN`, `REPEAT/UNTIL`, `A%` integers, `No such variable at line 20`
2. Recursive factorial with `FN` (Math — real recursion)
3. Procedural Hangman with `PROCdraw` (Game)
4. `DEF PROCsort(N%)` with `LOCAL` (Data)
5. Mandelbrot in Mode 7 characters (Math + character graphics)
6. `?` and `!` indirection sandbox demo (Tour)
7. Text adventure skeleton in 60 lines with `PROC`s (Classic)
8. **Graphics (block):** Mode 7 teletext sixel bar chart with colour codes
9. **Graphics (pixel):** `MODE 1` `MOVE/DRAW` string-art — the classic envelope curve
10. Bridge → Locomotive: `REPEAT/UNTIL` — BBC has it; CPC uses `WHILE/WEND`

**10 · Locomotive BASIC (1984)**
1. Tour — `INK/PAPER/PEN`, `WHILE/WEND`, `WINDOW`, `ON BREAK GOSUB`
2. `EVERY 50,1 GOSUB` real-time clock in the corner while you type (Tour — the scheduler)
3. `AFTER` countdown bomb game (Game)
4. Two-`WINDOW` chat simulation (Data)
5. Simon (memory) with `SOUND` stub (Game)
6. `STR$`/`VAL` formatter with `PRINT USING` (Data)
7. Simple spreadsheet, 5×5 (Classic)
8. **Graphics (pixel):** `MODE 1` rotating `DRAW` polygon animated by `EVERY`
9. **Graphics (pixel):** `INK` cycling plasma bars — colour-cycle animation without redrawing
10. Bridge → MINOL: `LET A=300` — fine here; MINOL wraps to 44

**11 · MINOL (1976)**
1. Tour — 8-bit everything, `$` strings in memory, `!` indirection
2. Add 200+100 and watch it wrap (Math)
3. Byte counter to 255 and over (Math)
4. Single-letter Hangman in 8 bits (Game)
5. Memory "string" echo (Data)
6. Coin flip streak counter (Game)
7. Tiny times-table (Math)
8. **Graphics (character):** right triangle of `*` — 15 lines max
9. **Graphics (character):** 8-bit "waveform" printed as `#` bar lengths mod 256
10. Bridge → NIBL: `DO … UNTIL` — MINOL has only `GOTO`

**12 · NIBL (1976)**
1. Tour — `DO/UNTIL`, `@` memory access, `PAGE`, industrial vibe
2. Simulated pump controller: read fake sensor at `@n`, act (Tour)
3. Traffic-light sequencer with delay loop (Classic-industrial)
4. Thermostat hysteresis loop (Math)
5. Debounced "button" counter (Data)
6. Alarm threshold monitor (Tour)
7. Number Guess, for parity (Game)
8. **Graphics (character):** chart-recorder strip — a sensor value plotted as a moving `*` down the page
9. **Graphics (character):** 8-LED "status panel" drawn as `[*][ ][*]` each cycle
10. Bridge → Sharp: prints 72 columns — the PC-1211 shows 24

**13 · Sharp PC-1211 (1980)**
1. Tour — one-line LCD, `PAUSE`, `BEEP`, `DEF` keys
2. Loan calculator, calculator-style (Math)
3. Unit converter with `USING` (Math)
4. Reaction timer (Game)
5. Number Guess on 24 characters (Game)
6. Phone list in `A(n)` aliased variables (Data)
7. Tip splitter (Classic)
8. **Graphics (character):** walking stick figure scrolling across the LCD with `PAUSE`
9. **Graphics (block):** 24-column bar graph that "scrolls" one frame per `PAUSE`
10. Bridge → BASIC09: no line numbers — the PC-1211 requires them

**14 · BASIC09 (1980)**
1. Tour — `PROCEDURE`, `DIM x:INTEGER`, `LOOP/ENDLOOP`, `EXITIF`
2. Typed-variable overflow: `INTEGER` vs `REAL` vs `BYTE` (Math)
3. Multi-procedure Hangman with `PARAM` (Game)
4. Record-style inventory with typed arrays (Data)
5. Recursive Fibonacci with `RUN` of a named procedure (Math)
6. String library procedures (Data)
7. Bank account simulator (Classic)
8. **Graphics (character):** ASCII Mandelbrot at 80 columns
9. **Graphics (character):** procedure-drawn boxes and tables with line-drawing characters
10. Bridge → QBasic: `PROCEDURE` — QBasic wants `SUB`

**15 · GW-BASIC (1983)**
1. Tour — line numbers still mandatory, `WHILE/WEND`, `KEY` line, `ON ERROR GOTO`, double precision
2. `PRINT USING` invoice — the same program QBasic #2 runs, one generation earlier (Data)
3. Double-precision vs. single: `PRINT 1/3` and `PRINT 1/3#` (Math — the numeric gallery's last stop)
4. Text adventure with parallel arrays — no `TYPE` records yet (Classic)
5. `WHILE/WEND` menu loop (Game)
6. `DEF FN` compound-interest table (Math)
7. `LINE INPUT` full-line reader vs. `INPUT`'s comma splitting (Data)
8. **Graphics (pixel):** `SCREEN 1` `CIRCLE`/`PAINT` colour rings
9. **Graphics (pixel):** `SCREEN 2` high-res `LINE` string art — the BBC envelope curve on a PC
10. Bridge → QBasic: the identical program with the line numbers deleted — GW-BASIC refuses it, QBasic requires it that way

**16 · QBasic (1991)**
1. Tour — no line numbers, `SUB/FUNCTION`, `DO…LOOP`, `SELECT CASE`, the editor
2. `PRINT USING` invoice (Data)
3. Recursive quicksort (Math)
4. Text adventure with `TYPE` records (Classic)
5. Nibbles-style Snake in text mode (Game — re-implemented, not the shipped listing)
6. `SELECT CASE` menu-driven calculator (Tour)
7. Number-theory playground: `LONG` vs `SINGLE` vs `DOUBLE` (Math)
8. **Graphics (pixel):** `SCREEN 13` plasma/sine-sum demo, 256-colour palette
9. **Graphics (pixel):** `SCREEN 12` projectile parabola — the Gorillas idea, original code
10. Bridge (backward) → Dartmouth: the same program in 1964 syntax — the timeline closes

### 5.3 Rosetta programs and cross-cutting tracks

A **Rosetta program** is one program, in every dialect, with the output held constant so that every difference in the listing is pure dialect. Rosettas are the museum's core teaching device and the backbone of `/compare` and `/code/[track]`.

**Rosetta A — Number Guess.** Input, loop, comparison, `RND`, integer math. Every dialect from 1964 to 1991 can do all five, so the transcript is identical everywhere. What varies: `GOTO` vs `FOR` vs `REPEAT/UNTIL` vs `DO LOOP`, `RND` conventions (`RND(100)`, `INT(RND(1)*100)+1`, `RND(1)`), `INPUT` prompt syntax, whether `LET` is mandatory, line numbers vs. none.

**Rosetta B — Word Score.** Input a word, print each letter's alphabet position and the sum. Needs strings and character access, so it lands on the biggest fault lines. Where a dialect can't do it natively, the listing still exists and shows the honest workaround — Tiny reads letters one at a time as numbers, Level I spends both of its strings, Integer BASIC slices with `A$(N,N)`, Applesoft uses `MID$`, MINOL pokes memory, Sinclair slices `A$(N TO N)`. Output is identical where possible; where it can't be, the gutter annotation says exactly why.

**Rosetta rule (tested).** Every Rosetta listing carries `parity: 'strict' | 'annotated'` in its manifest entry.

`strict` means the transcript, run in its own dialect against the same scripted input, must match the reference exactly, normalised only for the dialect's prompt string and `PRINT` number spacing (both dialect facts). This is a CI test in the cross-dialect matrix (§8), so "same program" never drifts into "similar program".

`annotated` means the transcript legitimately cannot match, the manifest states why in one sentence, and CI asserts *that stated difference and no other* — the program still runs, still terminates, and still differs only where declared. An `annotated` Rosetta that drifts in a second way is a failing test, not a looser one.

**Rosetta A ships with its target injected, not generated.** `RND` conventions differ too much to unify (`RND(100)` returns 1–100 in Palo Alto Tiny, `RND(1)` returns a fraction in MS BASIC, Sinclair's `RND` takes no argument), and no seeding scheme makes a museum PRNG agree with a ROM's own algorithm — so a generated secret number would make every ROM parity test `annotated` by default. The canonical Rosetta A therefore takes its secret from the scripted input or a `LET`, which makes it `strict` in all seventeen dialects and in both runtimes. Each dialect's *native* `RND` conventions get a separate short non-parity demo, where they can actually be compared side by side, which is where they belong anyway.

**Rosetta B is `annotated` wherever there is no string input.** Palo Alto Tiny has no string `INPUT` at all, so the visitor types letter positions as numbers and the *input echo* differs, not merely the output. The listing is still the honest answer to "how would you do this here" — which is the entire point of Rosetta B — but it cannot be `strict`, and pretending otherwise would mean either weakening the rule for everyone or quietly deleting the interesting cases.

**Other cross-cutting tracks** (same idea, output allowed to differ by tier):

- **Sine wave** — character plot (Dartmouth, Tiny, Altair, MINOL, NIBL, PC-1211), block (Apple `GR`, TRS-80, ZX81, BBC Mode 7), pixel (Applesoft, Atari, Spectrum, BBC, CPC, QBasic). One idea, three graphics tiers, thirty years.
- **`1/3`** — the numeric-model gallery: `0`, `.333333`, `.333333333`, BCD, `REAL`, `DOUBLE`.

**Bookkeeping.** Every dialect's required five (§5.1) includes both Rosettas. In the §5.2 lists, Rosetta A takes the Number Guess slot where one is listed and otherwise the Game slot; Rosetta B takes the Data slot. The `manifest.json` is authoritative and is validated in CI to contain exactly one `kind: "rosetta-a"`, one `kind: "rosetta-b"`, one `kind: "bridge"`, and at least one `kind: "graphics"` per dialect, each Rosetta carrying a `parity` field and — where `annotated` — the one-sentence reason. The §5.2 catalogue is a target list, not a contract; phase docs may swap individual demos.

## 6. UI / Pages

- `/` — landing: timeline strip of dialects (1964→1991), each a card with year, machine, one-line "what it teaches", and a Try button.
- `/[dialect]` — the machine page: **Code panel and Terminal side by side** (stacked or tabbed on mobile), the code panel showing the current listing with gutter annotations and syntax highlighting driven by the dialect's own keyword table. **Live line tracking:** as a program runs, the listing highlights the executing line and the gutter shows a small execution count per line; a speed slider (from single-step to full speed) lets a visitor watch control flow. The museum executor reports its line at every yield; the ROM bridge reads the interpreter's current-line variable where the ROM keeps one at a known address (Tiny BASIC, MS BASIC's `CURLIN`) and otherwise degrades to output-only. **Dual-runtime layout:** when a ROM is available, a third pane can be opened so listing, museum terminal, and ROM terminal sit together, fed the same listing and the same scripted input. The two runtimes are synchronised at **transcript events, not in real time** — the museum executor yields every 200 statements while the ROM runs at emulated CPU speed in a worker, so they will never stay in step and should not try. Each pane runs at its own pace, the comparison is made on emitted `MachineEvent`s, and a divergence marker appears at the first event where they differ; clicking it jumps to the relevant `quirks` note. Watching two terminals race tells a visitor nothing the diff does not tell them better. **On narrow screens** (≤ 768px) the panes become a segmented tab bar — Listing · Museum · ROM — with the terminal input always reachable from the bottom of the viewport and the executing line shown as a one-line strip above the terminal; the three-pane comparison view is desktop/tablet only. Program Drawer (slide-over), dialect info panel (keyword list, quirks, "cheat sheet"), Share button (encodes current program into URL hash), Speed and CRT toggles, and the **Museum / Authentic ROM** runtime toggle (disabled with a reason for dialects without a permitted ROM). Editing in either pane updates the other; flipping the runtime re-loads the current listing into the new runtime so the visitor can compare the two directly.
- `/compare` — the heart of the museum: the same demo in two dialects, **listings side by side with a line-aligned diff** (matching lines paired, dialect-specific lines highlighted), two terminals below. Any cross-cutting track (§5.3) or bridge pair opens here. A "walk the timeline" control steps the right-hand pane through every dialect in year order while the left stays fixed.
- `/code/[track]` — a single track (e.g. Number Guess) shown as all seventeen listings in a scrolling column, annotated, no terminals. For reading, not running. **This page is the museum's thesis in one screen and needs no runtime at all**, which is why a subset of it ships as Phase 0 (§9).
- **Dialect history panel** — a slide-out, reachable from any dialect's header on `/[dialect]`, `/compare` and `/code/[track]`. This is the answer to "where did all this come from, and when was it used?", and it is a first-class exhibit rather than a tooltip. Per dialect: **genesis** (who wrote it, for what machine, under what constraint, and what it was derived from); **dates** (first release, the machines it shipped on, when it stopped being current); **description** (what it was actually like to use, and what it was competing with); **what made it useful** (the question a student actually has — not what the dialect *was* but why anyone chose it: what it made possible that the alternatives did not, what problem its design solved, and what it cost you in exchange); **lineage** (what it descends from and what descends from it); **further reading** (primary manuals, archived listings, oral histories, emulator projects) with working links out.

**Evolution is a cross-dialect story and cannot live only in per-dialect panels.** "How did these dialects evolve?" is not answerable by reading seventeen isolated histories — the answer is in the connections: what Wang took from Allison and changed, what Microsoft's 6502 BASIC became in two different companies' hands, why structured programming reached BBC BASIC in 1981 and Microsoft's line only in 1991. Each panel's **lineage** section states its own edges, and those edges must compose into one coherent family tree; the timeline strip on `/` and the walk control on `/compare` (§6) are where that tree is traversed. A panel that describes its dialect accurately while contradicting its neighbour's account of the same relationship is a defect, and the phase doc must include a pass that reads the lineage sections **against each other**, not just against sources. Every factual claim carries a citation under the same `verified: manual | emulator | pending` discipline as the programs (§8) — a museum that is rigorous about a dialect's `PRINT` semantics and vague about its history has its priorities inverted. **Register: BYTE magazine, not an encyclopaedia stub.** The model is a long-form BYTE feature of the period — prose that assumes a technical reader and does not flinch from depth, carrying hard numbers in tables (RAM, clock speed, ROM size, launch price in period and adjusted dollars, units shipped where known), the commercial and competitive context (what it cost, who bought it, what it was up against, why it won or died), and a point of view. Not bullet fragments, not a specification sheet, not a neutral gloss. A reader should be able to sit with one dialect's panel for ten minutes and come away understanding why that language exists and what it was like to live with — the same way a 1981 BYTE feature on a machine left you genuinely informed rather than merely briefed.

**Scope note:** this is research-heavy content, which §5's experience shows is the most expensive and most error-prone work in the project — Phase 0 corrected five separate factual claims about a single dialect, all of which had survived earlier review. Seventeen long-form histories at that standard is not a bolt-on to a listings page. It gets its own spec, its own phase, and the same per-claim provenance the programs carry.

- `/about` — sources, attributions, what's emulated and what isn't, and the ROM licensing table.
- **Deviation notes.** Wherever the museum engine knowingly differs from the ROM, the info panel shows a "Museum vs ROM" note. These are generated from the `quirks` table so they can't drift from the tests.

- **On-screen keyboards — an exhibit, not a fallback.** Below the terminal on touch devices, and optionally on desktop, each dialect renders its own keyboard as an HTML grid: the ZX81's forty keys with all four legends printed on each (keyword, function, graphic, letter), the Spectrum's rubber keys, and a plain QWERTY plus a BASIC keyword strip for everything else. On Sinclair this *is* the `KeywordBar` — the historical artifact and the mobile input solution turn out to be the same object, and pressing `P` to get `PRINT` finally makes visual sense to a visitor who has never seen the machine. Without this, the single most shareable feature in the collection does not work on the device most people will open the link on. Keys are real buttons with accessible names, so the keyboard doubles as a complete pointer-free path through the terminal for switch and voice users. Scoped in Phase 2 alongside keyword entry, not in Phase 8 polish.

Keyboard: everything works without a mouse. `Esc` = BREAK. `F1` = cheat sheet. Focus always returns to the terminal after drawer actions.

---

## 7. Accessibility

Retro terminals are hostile to screen readers by default; this app must not be.

- Terminal buffer is a live region (`aria-live="polite"`) with output announced in chunks, not per character, even when the teletype throttle is on visually.
- Screen-edit mode (Commodore) exposes the current line as the editable element.
- Sinclair keyword bar has full text labels; keyword-mode state is announced.
- **Two palettes per dialect.** Each theme ships as **Authentic** (the machine's real colours — the Commodore's light-blue-on-blue is roughly 2.5:1 and the Spectrum's brights are worse, and neither can be made to pass AA without ceasing to be the exhibit) and **Accessible** (the same hues, luminance-adjusted to ≥4.5:1 for body text and ≥3:1 for UI). Accessible is the default; one clearly-labelled control switches to Authentic, the choice persists, and the info panel states the authentic palette's real contrast ratio as a fact about the machine. CI runs axe against every theme's Accessible palette; Authentic palettes sit on an explicit allowlist with their measured ratios recorded — a stated, audited exception rather than a silent failure. All non-theme chrome meets AA in both modes. *v0.4 claimed every theme met 4.5:1; that was not true of at least two signature palettes, and the realistic outcome of shipping it was that the rule got weakened rather than the themes fixed.*
- CRT effects are off under `prefers-reduced-motion`.
- Sample programs and cheat sheets are plain HTML, not images.
- Colour is never the only signal (errors also get a text prefix).

---

## 8. Testing Strategy

- **Golden-output tests** per dialect: `.bas` fixture + expected transcript. For dialects with a ROM runtime, the expected transcript is *generated by running the fixture on the ROM in CI* — the ROM is the oracle. For the others, transcripts are captured from external emulators or documentation and marked `oracle: manual`.
- **Runtime parity tests:** every Rosetta and Bridge program is run on both runtimes where available and the transcripts diffed; any difference must be an entry in the `quirks` table with a documented reason.
- **Quirk tests**: every `QuirkFlags` entry has a named test that documents the behaviour.
- **Quirk provenance — no quirk ships from folklore.** Every `QuirkFlags` entry carries `source: 'rom' | 'manual' | 'pending'`: `rom` means confirmed by a CI ROM run, `manual` means a cited page in a primary manual, `pending` means neither yet. A `pending` quirk may exist in the profile but **must not have a passing assertion**, and the info panel labels it unverified. This costs nothing today and is unaffordable at two hundred quirks of unremembered origin. It exists because v0.4 already had at least one widely-repeated claim (`?SYNTAX  ERROR` with two spaces) locked in as an example test in two places — for a museum, being right *is* the product.
- **Numeric fixtures**: known float40 display cases (`PRINT 0.1+0.2`, `PRINT 1/3`), int16 overflow, BCD rounding.
- **Entry-mode tests**: Atari rejects `10 PRNT` at entry; Sinclair `K`-mode `P` emits `PRINT`.
- **Cross-dialect matrix**: each "breaks-here" program is asserted to fail in its dialect and pass in its target; each Rosetta listing is asserted to produce the reference transcript in its own dialect (§5.3).
- **Determinism**: every golden and parity test runs with a fixed seed, deterministic clock, and scripted input (§3.8); a test that passes only with wall-clock time is a bug.
- **Manifest validation**: each dialect's `manifest.json` has the required `kind`s (§5.3), every file exists, and every Bridge's `worksIn` target loads it without error.
- **End-to-end (Playwright)**: the runtime toggle round-trips a typed program; the Sinclair keyword cursor emits `PRINT` on `P`; Atari flags a bad line on Enter; BREAK stops a `10 GOTO 10` in both runtimes; share-by-URL restores a listing. Unit tests cannot see the Terminal, so these are the only tests that prove the entry modes.
- **Accessibility (axe in CI)**: every page and every theme's **Accessible** palette (§7) passes axe with no serious violations; the Authentic-palette allowlist is asserted to match the documented exceptions exactly, so a new theme cannot slip in unaudited; the live region announces a `PRINT` in both runtimes; keyboard-only navigation of drawer → terminal → code panel is scripted, as is the on-screen keyboard (§6).
- **Font coverage**: every codepoint the block renderer can emit is present in the shipped webfont subset (§3.6). A missing glyph is a build failure, not a visual surprise discovered on someone else's laptop.

---

## 9. Phases

| Phase | Deliverable | Ships |
|---|---|---|
| **0** | `/code/[track]`: Rosetta A written and annotated in **five dialects spanning the range** — Tiny, Commodore v2, Sinclair, BBC, QBasic — as a static page. No interpreter, no terminal, no runtime. Plus the `manifest.json` schema and its validator. | **A publishable site, and a thesis test.** Whether a column of the same program in five dialects is actually interesting to look at is this project's central assumption and has never been checked. Five listings is a weekend; if it is boring, that is the cheapest important thing anyone could learn here. It also front-loads the per-dialect research (keywords, errors, prompts, idiom) that every later profile needs anyway. |
| **0.5** | **Dialect history panels** (§6) for the same five dialects Phase 0 covers: genesis, dates, description, lineage, further reading — BYTE-feature length, every claim cited under the `verified` discipline. Slide-out, reachable from any dialect header. | The museum answers "where did this come from?" as well as "what did the code look like?". Deliberately the same five dialects, so panels attach to listings that already exist and the pairing can be judged before it is scaled to seventeen. |
| **1a** | `Runtime` interface + `MachineEvent` + determinism options (§3.0) + museum engine + `EntryMode` (line editor) + Tiny BASIC profile + Terminal + code panel with live line tracking + character tier + the required five Tiny demos (§5.1) + Vitest, Playwright, axe wired into CI | One dialect, running, tested end to end. The ROM toggle exists and is disabled with a reason — which is the same state a dozen dialects ship in permanently, so the disabled path gets exercised from day one. |
| **1b** | 8080 core passing an existing exerciser suite → serial console machine → build-time assembler → PATB assembled and reaching its `OK` prompt → parity test green | The ROM strategy proven. Each arrow is a separately tracked milestone; a stall at any one of them does not block Phase 2. |
| 2 | Profile system + ZX81 (keyword entry) + Integer BASIC (block tier) + Level I + **ROM: Z80 core + ZX81 (FAST-mode display bridge; see §3.7 caveat — budget it like a second core, and don't let it block the museum-engine ZX81)** | The showpiece on both runtimes; "breaks-here" mechanic; block graphics |
| 3 | Dartmouth + float32/float40 + Altair 4K + `ms-6502-basic` generic profile + Commodore v2 + Applesoft (pixel tier) + basic `/compare` (two listings, two terminals, no diff alignment yet) + **ROM: 6502 core + MS 6502 BASIC; Altair 8080 BASIC only if licensing is confirmed** | Core collection (9 dialects); float40 fixtures oracle-driven via the generic profile; Bridges open in `/compare` |
| 4 | Atari (tokenizing entry, BCD) + Spectrum + **ROM: Spectrum** | Entry modes complete |
| 5 | BBC + Locomotive + **ROM: BBC (Mode 7) + CPC** | Structured/interrupt tier, fully oracle-tested |
| 6 | Exotics: MINOL, NIBL, PC-1211 + **ROM: MINOL; NIBL if an SC/MP core is cheap** | Curiosities |
| 7 | Editor mode: BASIC09 + QBasic | The end of the timeline |
| 8 | `/compare` line-aligned diff + timeline walk, `/code/[track]`, share-by-URL, user-supplied ROM loader, full accessibility audit, CRT polish, sound stub | Museum-grade |

Each phase gets its own Doc 0N with a testing checklist.

Phase 0 is a weekend and produces something worth linking to. Phase 1a is a couple of weeks of evenings. **Phase 1b is genuinely open-ended** — an 8080 core, plus an assembler, plus bringing up a fifty-year-old listing with no debugger, is the least predictable work in the project, which is exactly why nothing downstream may depend on its completion date. The architectural point of doing 1a first still stands: Phases 2–8 then only ever *add profiles and machines* to something that already works end to end.

**Why the ROM moved out of the critical path.** v0.4 put the 8080 core, the assembler and the PATB bring-up in Phase 1, ahead of anything visible. Its payoff there is validating Tiny BASIC — the simplest dialect in the collection, with the least to get wrong — while the ROM's actual oracle value lands in Phase 3 (float40 `PRINT` formatting) and Phases 2–4 (the Sinclair and Atari quirks), which is where the ROM is also hardest. That is the worst effort-to-value ratio in the plan, sitting between the project and its first visible output. v0.4 already made this argument for the ZX81 — *"must not block the museum-engine ZX81"* — and simply did not apply it one level up.

**Alternative phasing (recorded, not chosen).** If the real motivation is the machine rather than the language — writing an 8080 core and bringing up Palo Alto Tiny BASIC from the listing, with the museum as the frame — then this ordering is wrong and should be reverted to v0.4's: one Phase 1 containing the ROM work, with `/code/[track]` as a byproduct in Phase 8. That is a legitimate project and a good reason to build something. What does not work is arguing for one in §1 and scheduling the other here, because the schedule always wins. Choosing that alternative means editing §1's "Who this is for" and goal 1 to match; the two sections rise and fall together.

---

## 10. Decisions

### 10.1 Locked

**Float40: approximate first, and probably forever.** Do arithmetic in JS doubles and round the mantissa to 32 bits after every operation (a small helper in `numeric/float40.ts`). Put the real effort into the *formatter*: MS's 9-significant-digit `PRINT` rules, leading space for positives, trailing space, `E+` thresholds. That reproduces `PRINT 0.1+0.2` → `.3` and `PRINT 1/3` → `.333333333`, which is what visitors see. Full 5-byte emulation only matters in the last digit of `SQR`/`SIN`, and matching that would mean transcribing the ROMs' approximating series. Golden-output fixtures gate this: promote to full emulation only if a fixture fails. Expectation: it never does.

**Sinclair keyword entry: pull it forward, via the abstraction, not the dialect.** The `EntryMode` interface ships in Phase 1a with only the line editor behind it, so every keystroke is routed through a pluggable layer from day one. ZX81 — a tiny language whose entire point in the museum is the `K/L` cursor — lands in Phase 2. The full Spectrum profile (attributes, `INKEY$`, pixel `DRAW`) waits until Phase 4 and shares the entry mode. Rationale: the keyword cursor is the most screenshot-able thing in the collection, so it tests whether the project has legs early, and it forces the terminal architecture to be right before six dialects are written against a too-simple keystroke model.

**Graphics: three tiers, in scope.** Character (free), block (Unicode sextants in the text grid, accessible), pixel (canvas overlay, per-dialect palette). Every dialect gets 1–2 graphical demos at its historical tier. See §3.6.

**Level I is float only.** The shipped TRS-80 interpreter (Wang's Tiny BASIC as extended for Tandy) had floating point; an "as Tiny lineage" integer toggle is more confusing than instructive.

**Dartmouth is the 4th edition (1968).** The 2nd edition can't run the Rosetta programs (no `INPUT`, no strings); the 4th is what the microcomputer BASICs actually copied. Compile-then-run is emulated only as "errors are reported for the whole program before execution starts" — a stricter parser pass, not a real compiler — and the info panel says so.

**Determinism is a Phase 1a requirement**, not a testing nicety: seeded `RND`, deterministic clock, and scripted input are part of the `Runtime` contract (§3.0, §3.8) because the Rosetta rule and the ROM-as-oracle strategy are meaningless without them.

**`/compare` ships early in a basic form** (Phase 3, two listings + two terminals) because the Bridge mechanic depends on it; the diff alignment and timeline walk are Phase 8 polish.

**Authentic ROM mode: the interface from Phase 1a, the ROM from Phase 1b.** Two runtimes behind one `Runtime` interface; the museum engine is the study tool, the ROM is the ground truth and the test oracle. The *interface* and the disabled-toggle path ship in 1a — they cost almost nothing and a dozen dialects live in that state permanently. The first actual ROM ships in 1b, off the critical path (§9). ROMs are bundled only under clear permission (§3.7); the toggle is disabled, with a stated reason, for everything else. Tiny BASIC is the first ROM because the listing is public domain and an 8080-plus-serial-console machine is the smallest possible proof of the architecture — with the caveat in §3.7 that there is no drop-in fallback if that licence reading is ever questioned.

### 10.2 Still open

1. **Persistence** — visitor programs live in memory + URL hash only. "Save to browser" via IndexedDB is deferred to Phase 8; decide then whether it's worth the settings UI.
2. ~~**Apple hi-res colour artifacts.**~~ **Closed — approximate them** (odd/even pixel rule). §5.1's own rule settles it: *do not add features a dialect never had.* Clean hi-res colour is a feature Applesoft did not have, and the `HGR` demos are wrong without the artifacting.
3. **Sound** — Web Audio stub for `BEEP`/`SOUND`/SID pokes is planned as off-by-default. Decide in Phase 8 whether it's worth shipping at all.
4. ~~**Own cores vs. embedded emulators.**~~ **Closed — write our own.** The choice is forced by two things already in the contract: the screen bridge must feed the same `ScreenBuffer` the museum engine uses (§3.0), and `currentLine()` must be readable from the interpreter's own variables for live line tracking (§6). An emulator we do not control gives us neither cleanly. Embedding stays available as a per-machine escape hatch in a phase doc if a home-computer core turns out to cost more than the rest of its phase — but it is an escape hatch, not an open design question.
5. **User-supplied ROMs** — allow a local-only "load your own ROM" for Apple/Tandy/Atari so those toggles can light up without us distributing anything? Leaning: yes, as an advanced setting, Phase 8.
6. **Altair BASIC redistribution** — confirm whether a binary built from Microsoft's published source may be shipped. Decide before Phase 3; museum-only fallback is already planned.
7. **Font licensing and weight** — which webfont covers the U+1FB00 legacy-computing block at an acceptable subset size, and is there a PETSCII font whose licence permits unrestricted use? Blocks the block tier for TRS-80 and BBC Mode 7 (§3.6). Decide in Phase 2.
8. **Where the 8080 fallback goes** if Wang's notice is ever read strictly. §3.7 now records that there is no drop-in replacement — the fallback is a different CPU. Decide before writing the assembler in Phase 1b, not after.

---

## 11. Sources to consult during build

Primary listings and manuals for each dialect (DDJ 1976 issues for Tiny/MINOL/NIBL, PCC newsletters, machine reference manuals for Apple/TRS-80/C64/Atari/Sinclair/BBC/CPC/Sharp, the BASIC09 and QBasic manuals). Every profile's `keywords`, `errors`, and `prompt` fields must cite where they came from in a comment. Do not add features a dialect never had.

---

## 12. Licensing of this project's own work

Stated here because a museum that is careful about other people's licences (§3.7) and silent about its own is not actually being careful.

- **Code** — the interpreter, the dialect profiles, the CPU cores, the build tooling, and the site: **MIT** (decided 2026-09-13). See `LICENSE` at the repo root.
- **Content** — the ~85 original sample programs, the gutter annotations, the cheat sheets, and the Rosetta listings: **CC BY 4.0**. These should be liftable into someone's teaching material without asking, which is most of the point of writing them; attribution is the one condition, and it matches the provenance discipline §3.7 and §8 already demand of everything else. *Assumed rather than stated — only the code licence was decided explicitly. Collapsing content into MIT as well is a one-line change here and in `README.md`.*
- **Adapted public-domain listings** carry their provenance in a header comment naming the original source and what was changed.
- **Bundled ROM images** are governed solely by §3.7. They are neither covered by nor relicensed under any of the above, and `LICENSES.md` quotes each permission verbatim rather than paraphrasing it.
