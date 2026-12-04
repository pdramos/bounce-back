# Bounce Back!

In this town everybody goes out partying. Except you. You're a basketball,
and you're training. Huss huss huss.

When a wall is too tall, pop yourself (X). The flat ball that's left stays put
and works as a trampoline for the next try. Thumbtacks get covered, party
buttons get pressed, spilled punch swallows you and turns you into a
springboard. Every fall leaves something to bounce off.

Each level is a different spot in town: the driveway, the street, the court,
main street (everything closed, everyone's out), outside the club, the club
door, the dance floor, the empty gym, the rooftops, the party itself, and then
a second round: the valley, the burger stand, and back through town.
Inspired by the "huss huss huss" meme.

20 levels. Each one has a par (how many pops a clean run needs) and you get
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

Plain JS + canvas. Sound effects are synthesized with WebAudio, plus the voice clips and music in `sounds/`. Progress is saved in
localStorage. English and Portuguese (switch on the title screen or press L).

`tools/solve.py` plays every level with the real game code and searches for a solution
(needs Playwright), so you can check a level is beatable after editing `levels.js`.

## Made with

The code was written with an AI coding assistant (Claude).
Art and sound effects are drawn and synthesized in code. The "huss" and "almost"
voice clips in `sounds/` come from TikTok memes; credit to their original creators
(they are not covered by the MIT license). The background music
(`sounds/music.mp3`) is the background music of the original "in this town" video by
@larpniverse on TikTok: the voice was removed with Demucs (an open-source tool that
separates vocals from music), then it was cut into a loop and the volume was raised.
All rights belong to its creator; it is not covered by the MIT license.
Made for the Hack Club Harvest jam (theme: Bounce Back!). MIT licensed.
