<h1 align="center">Marker System</h1>

<p align="center">Custom markers for the CyberMP world map, minimap, and 3D world.</p>

<p align="center"><a href="./README.md">English</a> | <a href="./README.ru.md">Русский</a></p>

This repository holds the `marker-system` addon and publishes it to npm as
[`@cybermp-community/marker-system`](https://www.npmjs.com/package/@cybermp-community/marker-system).
The addon is REDscript only: the package ships the declarations for
`mp.game.MarkerSystem`, the `.reds` sources and the TweakXL tweak, and no
JavaScript.

Users install it into their project:

```sh
<pm> exec cybermp add @cybermp-community/marker-system
```

`<pm>` is the project's package manager: `pnpm exec`, `npm exec`, `yarn`,
`bun x`. Nothing is built inside the consumer project.

## What is here

| Path                            | Contents                                                                                                                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addons/marker-system`          | The addon: `resource.toml`, `assets/reds` (contract v5), `assets/tweaks`, the `shared` realm that owns the declarations, the committed `types/generated` emit, and the contract tests. |
| `addons/markers-demo`           | A development addon that places markers through `mp.game.MarkerSystem` so the addon can be checked in game. Not published.                                                             |
| `scripts`                       | The release mechanics (`release.mjs`), the version gate and their tests.                                                                                                               |
| `.github/workflows/release.yml` | The release run: gates, pack, npm publish, GitHub release.                                                                                                                             |

## Development

Requires Node.js `>=22.13.0 <23 || >=23.5.0` and pnpm.

```sh
pnpm install
pnpm test            # contract tests: REDscript bridge, shipped declarations, consumer compile
pnpm typecheck
pnpm run check       # addon manifests and the server.toml order
pnpm run build       # writes resources/marker-system and resources/markers-demo
pnpm run types:build # regenerates types/generated from the shared realm
```

`pnpm run pack` stages the package in `.cybermp/pack/marker-system` and verifies
the archive it builds: the manifest with `types`-only exports, the `.reds`
sources, the tweak, the declarations and the READMEs, uploaded as
`cybermp-community-marker-system-<version>.tgz`. Use `pnpm run pack` — `pnpm pack`
on its own is pnpm's archive command for the root package. `types/generated` is
committed, so packing needs no compiler.

The REDscript bridge is the contract: `tests/bridge-contract.test.ts` mirrors the
argument lists of `MarkerSystem.reds` against the declarations, and the
`.reds` sources against the documented behaviour. A change to the bridge is a
change to the contract version and to every assertion.

To check the addon in game, build and run the project:

```sh
pnpm run download
pnpm run build
pnpm run dev
```

`addons/markers-demo` registers one marker per atlas part, an animation row, the
Heywood capture points and two range probes.

## License

MIT. See [LICENSE](./LICENSE).
