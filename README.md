# Intercom Web

Браузерный **team client** для [Cascade Intercom](https://github.com/AI-Guiders/cascade-ide) — read + compose human channel через reference transport.

**License:** [MIT](LICENSE) · [OSI text](https://opensource.org/license/MIT) · [declaration](https://github.com/AI-Guiders/licensing/blob/main/docs/ethical-use.md)

| Артефакт | Канон (репозиторий cascade-ide) |
|----------|----------------------------------|
| Wire (JSON Schema) | [wire/intercom-wire](https://github.com/AI-Guiders/cascade-ide/tree/develop/wire/intercom-wire) |
| Reference server | [host/intercom-service](https://github.com/AI-Guiders/cascade-ide/tree/develop/host/intercom-service) |
| HTTP profile | [openapi.yaml](https://github.com/AI-Guiders/cascade-ide/blob/develop/wire/intercom-wire/profiles/reference-http-v1/openapi.yaml) |
| ADR | [0145](https://github.com/AI-Guiders/cascade-ide/blob/develop/docs/adr/0145-intercom-web-pwa-team-client.md) |

## Стек (bootstrap)

Vite + React + TypeScript + PWA (`vite-plugin-pwa`). ADR допускает смену на Blazor WASM в этом репо без изменения wire.

## Wire в CI

Submodule или copy `wire/intercom-wire` из cascade-ide — см. ADR 0145. NuGet не используется.

## Dev

```bash
npm install
npm run dev
```

PWA: `http://localhost:5173`. API proxy → `http://127.0.0.1:5080` (запусти reference server в cascade-ide: `host/intercom-service`).

## Build

```bash
npm run build
npm run preview
```
