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

Plain JS + canvas, sounds are synthesized with WebAudio. Progress is saved in
localStorage. English and Portuguese (switch on the title screen or press L).

## Made with

The code was written with an AI coding assistant (Claude).
Art and sound are drawn and synthesized in code (no image or audio files).
Made for the Hack Club Harvest jam (theme: Bounce Back!). MIT licensed.
