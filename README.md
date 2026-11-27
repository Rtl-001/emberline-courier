# Emberline Courier

A small offline flight game for a desktop browser. Fly a courier plane down a
green valley, thread eight ember rings in order, watch fuel and hull, then line
up on the valley strip and land gently.

## Run

Open `game/index.html` in a desktop browser, or serve the `game/` folder with
any static file server. No network request is needed.

## Controls

- Arrow keys: pitch and roll
- W / S: throttle up and down
- Hold mouse on the game: steer toward the pointer
- P: pause, H: help, R: restart, M: mute

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the kit library in `vendor/makefun-game.ts`.
