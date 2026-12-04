# Bounce Back!

You're a rubber ball. You never stop bouncing.

When a wall is too tall, pop yourself (X). What's left of you stays put and
works as a trampoline for the next try. Spikes get covered, plates get pressed,
mud swallows you and turns you into a springboard. Every fall leaves something
to bounce off.

10 levels. Each one has a par (how many pops a clean run needs) and you get
up to 3 stars depending on how close you get.

## Controls

| key | |
| --- | --- |
| ← → / A D | move |
| ↑ / W / Space (hold) | bounce higher |
| ↓ / S (hold) | bounce lower |
| X | pop |
| R | restart level |
| Esc / P | pause |
| M | mute |

Touch controls show up on phones.

## Running it

No build step. Open `index.html` in a browser, or serve the folder:

    python -m http.server

Plain JS + canvas, sound effects are synthesized with WebAudio. Progress is saved in
localStorage. English and Portuguese (switch on the title screen or press L).

## Made with

The code was written with an AI coding assistant (Claude).
Art and sound effects are drawn and synthesized in code. The "huss" and "almost"
voice clips in `sounds/` come from TikTok memes; credit to their original creators
(they are not covered by the MIT license). The background music
(`sounds/music.mp3`) is a re-creation of a friend's track: the notes were transcribed
from a TikTok clip and re-synthesized with an AI coding assistant. It is not covered
by the MIT license.
Made for the Hack Club Harvest jam (theme: Bounce Back!). MIT licensed.
