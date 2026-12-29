# shared — общий слой topshina24

Версия: **3** (2026-12-29, цвет наведения). При каждом изменении, которое затрагивает страницы, — новая версия,
запись в `CHANGELOG.md`. Разметка компонентов — `COMPONENTS.md`.

## Подключение

```html
<link rel="stylesheet" href="../shared/tokens.css">
<link rel="stylesheet" href="../shared/base.css">
<link rel="stylesheet" href="../shared/components.css">
<link rel="stylesheet" href="<стр>.css">

<main class="ts-page <префикс страницы>"> … </main>   (или класс на <body>: page_root в .claude/project.json)

<script src="<стр>.js" defer></script>
<!-- модули shared/js — только нужные -->
```

## Токены (`tokens.css`)

Шкалы: `--ts-space-4…96`, `--ts-fs-14…46`, `--ts-radius-s/m/l`, палитра `--ts-gray-*`, `--ts-brand-*`, `--ts-red-500`, `--ts-green-500`, `--ts-yellow-500`.
Роли: `--ts-text-primary/secondary/invert/link`, `--ts-bg`, `--ts-surface`, `--ts-border`, `--ts-accent(-hover, -soft)`, `--ts-danger`, `--ts-success`, `--ts-warning`, `--ts-font(-heading)`.
Раскладка: `--ts-container`, `--ts-gutter`, `--ts-section`. Движение: `--ts-ease-out`, `--ts-dur-press/ui/panel`.
Значения взяты с текущего сайта, черновые до утверждения дизайн-системы.

## База (`base.css`)

| Класс | Что это |
| --- | --- |
| `ts-page` | корень страницы, сброс глобальных стилей внутри |
| `ts-container` | контейнер с полями |
| `ts-section` | секция с вертикальными отступами |
| `ts-h1`, `ts-h2`, `ts-h3` | заголовки |
| `ts-lead`, `ts-muted` | подзаголовок, вторичный текст |
| `ts-visually-hidden` | скрыть, оставив для скринридеров |

## Компоненты (`components.css`)

| Класс | Что это | JS | Где используется |
| --- | --- | --- | --- |
