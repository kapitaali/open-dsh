/**
 * Browser half of the System prompt editor: the Plugins page's System prompt
 * item. It reads the preset roster from the Host routes and edits a preset's
 * persona text. React and the plain DOM are the only modules it loads.
 */

window.__ModuleLoader__.load({
  id: '@local/dsh-system-prompt-editor',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'systemPromptEditor';
    const ROUTE = 'api/system-prompt-editor';

    const en = {
      title: 'System prompt',
      description: 'Edit the persona each agent preset puts into its system prompt.',
      intro: 'Choose a preset and edit the persona text its agents receive. Other prompt sections are composed by plugins. A session keeps the preset revision it was created with, so changes apply only to sessions created after you save.',
      presetsLabel: 'Agent presets',
      loading: 'Loading presets…',
      loadFailed: 'Could not read the presets.',
      retry: 'Retry',
      noPresets: 'No editable agent presets were found.',
      noPersona: 'This preset has no persona row yet; saving adds one.',
      default: 'Default',
      prefix: 'Persona prefix',
      prefixHint: 'Rendered at the start of the system prompt. {{variable}} groups resolve when a new session assembles its prompt; unknown variables are rejected when you save.',
      suffix: 'Persona suffix',
      suffixHint: 'Rendered after the first-party guidance. An empty suffix removes it for this preset.',
      complete: 'Use the prefix as the complete system prompt',
      completeHint: 'When checked, the prefix is the only prompt text for this preset: the suffix and every other section are ignored.',
      discard: 'Discard',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved. Sessions created from now on with this preset use the new persona. Already-open sessions — even blank ones — keep the revision they were created with.',
      unsavedSwitch: 'Save or discard changes before switching presets.',
      overridesShipped: 'Saving overrides this preset’s shipped definition in your profile; later changes to the shipped preset do not merge into it.',
    };

    const zh = {
      title: '系统提示词',
      description: '编辑每个智能体预设写入系统提示词的角色设定。',
      intro: '选择预设，编辑其智能体收到的角色设定文本。其他提示词段落由插件组合。会话会保留创建时绑定的预设版本，因此修改只对保存后新建的会话生效。',
      presetsLabel: '智能体预设',
      loading: '正在读取预设…',
      loadFailed: '无法读取预设。',
      retry: '重试',
      noPresets: '没有找到可编辑的智能体预设。',
      noPersona: '此预设还没有角色设定行；保存时会添加一行。',
      default: '默认',
      prefix: '角色前缀',
      prefixHint: '渲染在系统提示词开头。新会话组装提示词时会解析 {{variable}} 变量；未知变量会在保存时被拒绝。',
      suffix: '角色后缀',
      suffixHint: '渲染在第一方指导之后。留空会在该预设中移除后缀。',
      complete: '仅用前缀作为完整系统提示词',
      completeHint: '勾选后，前缀就是该预设的全部提示词：后缀及所有其他段落都会被忽略。',
      discard: '放弃修改',
      save: '保存',
      saving: '保存中…',
      saved: '已保存。此后使用此预设新建的会话将使用新的角色设定。已经打开的会话（包括空白会话）仍保留创建时绑定的版本。',
      unsavedSwitch: '切换预设前请先保存或放弃修改。',
      overridesShipped: '保存会在配置中覆盖此预设的随附定义；之后随附预设的更新不会合并进来。',
    };

    const CSS = `
.spe-root { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.spe-note { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
.spe-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.6; }
.spe-layout { display: grid; grid-template-columns: minmax(140px, 200px) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 640px) { .spe-layout { grid-template-columns: 1fr; } }
.spe-presets { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.spe-preset { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 6px 10px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; text-align: left; cursor: pointer; }
.spe-preset.is-selected { background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-primary); box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l2); }
.spe-preset:disabled { opacity: 0.45; cursor: not-allowed; }
@media (hover: hover) { .spe-preset:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.spe-preset:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.spe-preset-name { font-size: 13px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
.spe-preset-id { font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-tertiary); }
.spe-editor { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.spe-preset-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.spe-h { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.spe-tag { padding: 1px 6px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
.spe-field { display: flex; flex-direction: column; gap: 4px; }
.spe-label { font-size: 13px; font-weight: 500; line-height: 1.5; color: var(--dsw-alias-label-primary); }
.spe-hint { font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.spe-textarea { box-sizing: border-box; width: 100%; padding: 8px 12px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.6; resize: vertical; }
.spe-textarea:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.spe-check { display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; cursor: pointer; }
.spe-check input { margin: 2px 0 0; }
.spe-check-hint { flex-basis: 100%; padding-left: 22px; }
.spe-footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.spe-button { height: 32px; padding: 0 12px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; }
.spe-button:disabled { opacity: 0.4; cursor: not-allowed; }
@media (hover: hover) { .spe-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.spe-button:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.spe-save { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
@media (hover: hover) { .spe-save:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); } }
.spe-status { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
`;

    function apiUrl(path) {
      return new URL(`${ROUTE}/${path}`, document.baseURI).href;
    }

    async function errorText(response) {
      try {
        const body = await response.json();
        if (body && typeof body.message === 'string' && body.message.length > 0) return body.message;
      } catch (_error) {
        // A non-JSON error page still has a status worth reporting.
      }
      return `Request failed (${response.status})`;
    }

    function personaDraft(preset) {
      const persona = preset && preset.persona && typeof preset.persona === 'object' ? preset.persona : {};
      return {
        prefix: typeof persona.prefix === 'string' ? persona.prefix : '',
        suffix: typeof persona.suffix === 'string' ? persona.suffix : '',
        complete: persona.complete === true,
      };
    }

    function sameDraft(a, b) {
      return a.prefix === b.prefix && a.suffix === b.suffix && a.complete === b.complete;
    }

    function SystemPromptEditor(props) {
      if (props.view === 'summary') return props.t('description');
      return h(SystemPromptPage, props);
    }

    function SystemPromptPage(props) {
      const t = props.t;
      const [state, setState] = React.useState({ status: 'loading', presets: [], defaultPresetId: null });
      const [selectedId, setSelectedId] = React.useState(null);
      const [baseline, setBaseline] = React.useState({ prefix: '', suffix: '', complete: false });
      const [draft, setDraft] = React.useState({ prefix: '', suffix: '', complete: false });
      const [saving, setSaving] = React.useState(false);
      const [error, setError] = React.useState('');
      const [notice, setNotice] = React.useState('');
      const [reload, setReload] = React.useState(0);

      React.useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();
        setError('');
        (async () => {
          try {
            const response = await fetch(apiUrl('state'), {
              credentials: 'same-origin',
              headers: { accept: 'application/json' },
              signal: controller.signal,
            });
            if (!response.ok) throw new Error(await errorText(response));
            const data = await response.json();
            if (cancelled) return;
            const presets = Array.isArray(data.presets) ? data.presets : [];
            const defaultPresetId = typeof data.defaultPresetId === 'string' ? data.defaultPresetId : null;
            setState({ status: 'ready', presets, defaultPresetId });
            setSelectedId((prev) => {
              if (typeof prev === 'string' && presets.some(preset => preset.id === prev)) return prev;
              if (defaultPresetId !== null && presets.some(preset => preset.id === defaultPresetId)) return defaultPresetId;
              return presets.length > 0 ? presets[0].id : null;
            });
          } catch (err) {
            if (cancelled || (err && err.name === 'AbortError')) return;
            setState(prev => ({ ...prev, status: 'failed' }));
            setError(err instanceof Error ? err.message : String(err));
          }
        })();
        return () => {
          cancelled = true;
          controller.abort();
        };
      }, [reload]);

      React.useEffect(() => {
        if (state.status !== 'ready') return;
        const preset = state.presets.find(candidate => candidate.id === selectedId);
        const next = personaDraft(preset);
        setBaseline(next);
        setDraft(next);
      }, [state.status, state.presets, selectedId]);

      if (state.status === 'loading') {
        return h('p', { className: 'spe-note', role: 'status' }, t('loading'));
      }

      if (state.status === 'failed') {
        return h('div', { className: 'spe-root' },
          h('style', null, CSS),
          h('p', { className: 'spe-error', role: 'alert' }, t('loadFailed') + (error ? ` ${error}` : '')),
          h('button', {
            type: 'button',
            className: 'spe-button',
            onClick: () => { setReload(value => value + 1); },
          }, t('retry')),
        );
      }

      const preset = state.presets.find(candidate => candidate.id === selectedId);
      const dirty = !sameDraft(draft, baseline);
      const edit = (patch) => {
        setDraft(prev => ({ ...prev, ...patch }));
        setNotice('');
        setError('');
      };
      const discard = () => {
        setDraft(baseline);
        setNotice('');
        setError('');
      };
      const selectPreset = (nextId) => {
        if (nextId === selectedId || dirty || saving) return;
        setSelectedId(nextId);
        setNotice('');
        setError('');
      };
      const save = async () => {
        if (preset === undefined || !dirty || saving) return;
        setSaving(true);
        setError('');
        setNotice('');
        const next = { prefix: draft.prefix, suffix: draft.suffix, complete: draft.complete };
        try {
          const response = await fetch(apiUrl('save'), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { accept: 'application/json', 'content-type': 'application/json' },
            body: JSON.stringify({ presetId: preset.id, ...next }),
          });
          if (!response.ok) throw new Error(await errorText(response));
          setBaseline(next);
          setState(prev => ({
            ...prev,
            presets: prev.presets.map(candidate => candidate.id === preset.id
              ? { ...candidate, persona: { ...(candidate.persona || {}), ...next } }
              : candidate),
          }));
          setNotice(t('saved'));
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setSaving(false);
        }
      };

      const fields = preset === undefined ? null : h('div', { className: 'spe-editor' },
        h('div', { className: 'spe-preset-head' },
          h('h4', { className: 'spe-h' }, preset.name || preset.id),
          preset.id === state.defaultPresetId ? h('span', { className: 'spe-tag' }, t('default')) : null,
        ),
        typeof preset.description === 'string' && preset.description.length > 0
          ? h('p', { className: 'spe-note' }, preset.description)
          : null,
        preset.persona === null || preset.persona === undefined
          ? h('p', { className: 'spe-note' }, t('noPersona'))
          : null,
        h('label', { className: 'spe-field' },
          h('span', { className: 'spe-label' }, t('prefix')),
          h('span', { className: 'spe-hint' }, t('prefixHint')),
          h('textarea', {
            className: 'spe-textarea',
            rows: 5,
            value: draft.prefix,
            disabled: saving,
            spellCheck: false,
            onChange: (event) => { edit({ prefix: event.target.value }); },
          }),
        ),
        h('label', { className: 'spe-field' },
          h('span', { className: 'spe-label' }, t('suffix')),
          h('span', { className: 'spe-hint' }, t('suffixHint')),
          h('textarea', {
            className: 'spe-textarea',
            rows: 3,
            value: draft.suffix,
            disabled: saving,
            spellCheck: false,
            onChange: (event) => { edit({ suffix: event.target.value }); },
          }),
        ),
        h('label', { className: 'spe-check' },
          h('input', {
            type: 'checkbox',
            checked: draft.complete,
            disabled: saving,
            onChange: (event) => { edit({ complete: event.target.checked }); },
          }),
          h('span', null, t('complete')),
          h('span', { className: 'spe-hint spe-check-hint' }, t('completeHint')),
        ),
      );

      return h('div', { className: 'spe-root' },
        h('style', null, CSS),
        h('p', { className: 'spe-note' }, t('intro')),
        error ? h('p', { className: 'spe-error', role: 'alert' }, error) : null,
        preset === undefined
          ? h('p', { className: 'spe-note' }, t('noPresets'))
          : h(React.Fragment, null,
            h('div', { className: 'spe-layout' },
              h('div', { className: 'spe-presets', role: 'group', 'aria-label': t('presetsLabel') },
                state.presets.map(candidate => {
                  const selected = candidate.id === selectedId;
                  const blocked = (dirty || saving) && !selected;
                  return h('button', {
                    key: candidate.id,
                    type: 'button',
                    'aria-pressed': selected,
                    className: `spe-preset${selected ? ' is-selected' : ''}`,
                    disabled: blocked,
                    title: blocked ? t('unsavedSwitch') : undefined,
                    onClick: () => { selectPreset(candidate.id); },
                  },
                    h('span', { className: 'spe-preset-name' }, candidate.name || candidate.id),
                    h('span', { className: 'spe-preset-id' }, candidate.id),
                  );
                }),
              ),
              fields,
            ),
            h('p', { className: 'spe-note' }, t('overridesShipped')),
            h('div', { className: 'spe-footer' },
              h('button', {
                type: 'button',
                className: 'spe-button',
                disabled: !dirty || saving,
                onClick: discard,
              }, t('discard')),
              h('button', {
                type: 'button',
                className: 'spe-button spe-save',
                disabled: !dirty || saving,
                onClick: save,
              }, saving ? t('saving') : t('save')),
              notice ? h('p', { className: 'spe-status', role: 'status' }, notice) : null,
            ),
          ),
      );
    }

    function apply(ctx) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'system-prompt-editor: dictionaries');
      ctx.effect(() => ctx.slots.inject('plugins.item', () => ctx.slots.register({
        name: 'plugins.item',
        id: 'system-prompt',
        order: 45,
        label: () => t('title'),
        locale: NS,
      }, SystemPromptEditor)), 'system-prompt-editor: page');
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
