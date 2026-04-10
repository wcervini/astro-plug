# astro-plug

An Astro integration for extending your Astro site.

## Installation

### Using `astro add` (Recommended)

```bash
npx astro add astro-plug
```

This will:

1. Install the package
2. Add the integration to your `astro.config.mjs`

### Manual Installation

```bash
npm install astro-plug
```

Then add the integration to your `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import astroPlug from 'astro-plug';

export default defineConfig({
  integrations: [astroPlug()],
});
```

## Configuration

```js
import astroPlug from 'astro-plug';

astroPlug({
  enabled: true, // Enable/disable the integration
});
```

## Options

| Option  | Type      | Default | Description                |
| ------- | --------- | ------- | -------------------------- |
| enabled | `boolean` | `true`  | Enable/disable integration |

## License

ISC
