<h1 align="center">Marker System</h1>

<p align="center">Маркеры для карты мира, миникарты и трёхмерного мира CyberMP.</p>

<p align="center"><a href="./README.md">English</a> | <a href="./README.ru.md">Русский</a></p>

В этом репозитории живёт аддон `marker-system`; в npm он публикуется как
[`@cybermp-community/marker-system`](https://www.npmjs.com/package/@cybermp-community/marker-system).
Аддон написан только на REDscript: пакет содержит объявления для
`mp.game.MarkerSystem`, исходники `.reds` и твик TweakXL, но не JavaScript.

Пользователи ставят аддон в свой проект:

```sh
<pm> exec cybermp add @cybermp-community/marker-system
```

`<pm>` — менеджер пакетов проекта: `pnpm exec`, `npm exec`, `yarn`, `bun x`.
В проекте-потребителе ничего не собирается.

## Что где лежит

| Путь                            | Содержимое                                                                                                                                                                    |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addons/marker-system`          | Аддон: `resource.toml`, `assets/reds` (контракт v5), `assets/tweaks`, среда `shared`, которая владеет объявлениями, закоммиченная выдача `types/generated` и тесты контракта. |
| `addons/markers-demo`           | Аддон для разработки: расставляет маркеры через `mp.game.MarkerSystem`, чтобы аддон можно было проверить в игре. Не публикуется.                                              |
| `scripts`                       | Механика релиза (`release.mjs`) и проверка версии вместе с их тестами.                                                                                                        |
| `.github/workflows/release.yml` | Релизный прогон: проверки, сборка пакета, публикация в npm, GitHub release.                                                                                                   |

## Разработка

Нужны Node.js `>=22.13.0 <23 || >=23.5.0` и pnpm.

```sh
pnpm install
pnpm test            # тесты контракта: мост REDscript, объявления, компиляция потребителя
pnpm typecheck
pnpm run check       # манифесты аддонов и порядок в server.toml
pnpm run build       # пишет resources/marker-system и resources/markers-demo
pnpm run types:build # пересобирает types/generated из среды shared
```

`pnpm run pack` собирает пакет в `.cybermp/pack/marker-system` и проверяет
получившийся архив: манифест с экспортами только типов, исходники `.reds`,
твик, объявления и оба README — всё уходит в
`cybermp-community-marker-system-<version>.tgz`. Запускайте именно
`pnpm run pack`: сам по себе `pnpm pack` — это команда pnpm для архива
корневого пакета. `types/generated` закоммичен, поэтому для сборки пакета
компилятор не нужен.

Мост REDscript — это контракт: `tests/bridge-contract.test.ts` сверяет списки
аргументов `MarkerSystem.reds` с объявлениями, а исходники `.reds` — с
описанным поведением. Изменение моста меняет версию контракта и все проверки.

Чтобы проверить аддон в игре, соберите и запустите проект:

```sh
pnpm run download
pnpm run build
pnpm run dev
```

`addons/markers-demo` ставит по маркеру на каждую часть атласа, строку
анимации, пять фиксированных точек и два зонда дальности.

## Лицензия

MIT. См. [LICENSE](./LICENSE).
