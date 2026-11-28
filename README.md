# TUMBLEWORKS — a physics sandbox game

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Sidiq66/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Sidiq66/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

Build it. Break it. Reach the star.

TUMBLEWORKS is a 2D physics sandbox that runs in a desktop browser from
static files, no network requests, no build step. Pick a tool from the
toolbar and drag to build: wooden beams, crates, bouncy balls, rolling
wheels, ropes, balloons, anchors and bombs. Everything is real Verlet
physics — gravity, collisions, joints that strain red and snap when you
overload them, towers that collapse when you blow their base out.

The goal: stack a tower tall enough to touch the star floating above the
field. Or just build something ridiculous and knock it down.

## Controls

- **Mouse** — drag with the selected tool to build; Grab drags parts around
- **1–0** — pick a tool (Beam, Crate, Ball, Wheel, Rope, Balloon, Anchor, Bomb, Grab, Erase)
- **Space** — pause the simulation
- **D** — build a demo tower
- **C / R** — clear the sandbox and start over

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.

Entry for the [best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) on make.fun.
