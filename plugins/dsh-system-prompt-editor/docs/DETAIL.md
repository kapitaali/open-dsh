# System prompt editor

The shipped DSH Plugins page hides its built-in bundles, so the core
`system-prompt` row is not listed there, and shipped presets override the
deployment persona with their own persona row. This bundle adds a **System
prompt** page under the Plugins page's official plugin settings where the
presets' persona text can be read and edited from the browser.

## What the page shows

- Every agent preset the profile can address, with the default marked.
- The preset's **Persona prefix** and **Persona suffix**, and whether the
  prefix is the **complete system prompt**.
- A preset with no persona row yet, which gains one when saved.

The page renders the persona **prefix** and **suffix** only. Other system prompt
sections (tool guidance, workspace instructions, runtime context) are owned by
plugins and are not shown here. A preset that declares more than one persona row
shows and edits the first one found, descending into group rows only.

## Saving

**Save** writes the edited values into the selected preset row's persona row
through the profile's config editor. The write covers every field of the
preset row's `config`, so a profile override replaces the shipped preset
definition and later DSH updates to that definition do not merge
automatically. Remove the preset override from the profile's
`cordis.patch.yml` to return to the shipped definition.

Changes take effect for sessions started after the save. Agents already running
retain the prompt revision they started with. Template `{{variable}}` groups in
the persona text resolve strictly when a new session assembles its prompt; an
unknown variable rejects that assembly, so keep variables to registered ones
such as `{{model}}`.

## Access

Both page routes require an owner connection to the Web Host. The page applies
only to the profile that has this bundle enabled.
