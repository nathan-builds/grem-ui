# grem-ui

The download site for [grem](../grem), the little pixel-art gremlin that
lives on your desktop. Built with Vite (vanilla TypeScript, no framework).

The animated gremlins on the page are rendered from the same sprite sheet
as the app (`public/gremlin-sheet.png`, chroma-keyed at load time).

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build   # outputs to dist/
```

## Release artifacts

The download buttons link to `/downloads/grem-macos.zip`. Drop the packaged
app into `public/downloads/` before deploying:

```bash
cp path/to/grem-macos.zip public/downloads/
```
