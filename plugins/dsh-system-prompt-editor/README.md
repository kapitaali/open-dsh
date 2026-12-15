# System prompt editor

Adds a **System prompt** entry to the Web sidebar's Plugins page. It lists the
agent presets this profile can address and edits the persona that each preset
gives its agents.

## Install

This repository is a DeepSeek Harness plugin bundle. Install it into a Web
profile from **Plugins → Add plugin** (give it this directory), or with the
CLI:

```sh
dsh plugin --profile web add /absolute/path/to/dsh-system-prompt-editor
```

The entry appears under **Plugins → System prompt**. It needs a DSH release
that provides the `plugins.item` slot and the `configEditor`, `agentPresets`,
and `systemPrompt` services; the bundle was developed against
`0.2.3-alpha.3`.

The Host entry (`index.js`) is CommonJS so the bundle can also be linked
directly from inside a DSH source checkout, such as
`~/Apps/deepseek-harness/plugins/`, without the source `tsx` loader hitting
Node's `require(esm)` cycle check.

## Use

1. Open **Plugins** in the sidebar.
2. Select **System prompt** under the official plugin settings.
3. Choose a preset, edit **Persona prefix**, **Persona suffix**, and
   **Use the prefix as the complete system prompt**, then **Save**.
4. Start a new session with that preset. A session binds to the preset revision
   it was created with, so sessions already open — including blank ones — keep
   the revision they were created with. After a gateway restart, restored
   sessions use the current definition.

## Behavior and limits

- **Templates are validated before saving.** Prefix and suffix are DSH prompt
  templates: `{{name}}` groups are interpolated strictly. The save handler
  reads the registered prompt variables for the preset's scope and rejects an
  unknown or malformed reference, so a stray `{{variable}}` cannot break every
  new session. Stock profiles register `provider` and `model`; a plugin can
  register more with `ctx.systemPrompt.variable()`. There is no escape syntax
  for literal double-brace groups in the stock persona row.
- **Complete mode.** When **Use the prefix as the complete system prompt** is
  checked, the prefix is the only system prompt section for that preset — the
  harness identity, tool guidance, and runtime-context sections are suppressed.
- **One persona row.** A preset declaring more than one `@deepseek-ai/dsh-persona`
  row shows and edits the first one it finds, descending into group rows only.
- **Saving writes the whole preset row.** The page saves through the profile's
  config editor into the preset row (`preset-standard`, `preset-ptc`, and so
  on) in the profile's `cordis.patch.yml`. It changes the
  `@deepseek-ai/dsh-persona` row's `config` and keeps the rest of the preset
  declaration intact. Because the profile override replaces the shipped
  preset's complete configuration, later shipped changes to that preset do not
  merge into an edited one automatically.

Other parts of the system prompt (tool guidance, workspace instructions,
runtime context) are registered by plugins and are not edited here.

## Files

- `index.js` — Host plugin (CommonJS): reads addressable preset rows, exposes
  `/api/system-prompt-editor/state` and `/save`, validates templates, and
  writes through `configEditor.editRow`.
- `client.js` — Browser plugin registering the Plugins page item; React only,
  styled with `--dsw-*` theme tokens.
- `cordis.patch.yml` — Bundle layer that inserts the Host plugin row.
- `locale/` — Plugins page display metadata (`meta.title`, `description`,
  `detail`) for English and Chinese.
- `docs/DETAIL.md` — Long description shown on the bundle's Plugins page.
- `icon.svg` — Bundle icon.

## Publishing

The package is marked `private` and uses the `@local/dsh-system-prompt-editor`
name for local linking. To publish it to npm, choose a registry package name,
update `package.json` `name` and the row name in `cordis.patch.yml` together,
remove `private`, add a license, and run `npm pack --dry-run` to check the
packed file list.
