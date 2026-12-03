import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { analyzeRequest } from '../../backend/src/api/analyze.js';
import { tokenize } from '../../backend/src/lexer/tokenize.js';

const preferenceKey = 'nexia.preferences.v1';
const editorSource = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
const editorHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

class FakeClassList {
  values = new Set();
  toggle(name, force) {
    const enabled = force ?? !this.values.has(name);
    if (enabled) this.values.add(name);
    else this.values.delete(name);
    return enabled;
  }
  add(name) { this.values.add(name); }
  remove(name) { this.values.delete(name); }
  contains(name) { return this.values.has(name); }
}

class FakeElement {
  attributes = new Map();
  children = [];
  listeners = new Map();
  classList = new FakeClassList();
  style = {
    setProperty: (name, value) => this.styles.set(name, String(value)),
    getProperty: (name) => this.styles.get(name) ?? null
  };
  styles = new Map();
  hidden = false;
  value = '';
  textContent = '';
  scrollTop = 0;
  scrollLeft = 0;
  selectionStart = 0;
  files = [];
  clickCount = 0;
  append(...items) { this.children.push(...items.flatMap((item) => item.isFragment ? item.children : [item])); }
  appendChild(item) { this.append(item); return item; }
  removeChild(item) { this.children = this.children.filter((child) => child !== item); }
  replaceChildren(...items) {
    this.children = items.flatMap((item) => item.isFragment ? item.children : [item]);
  }
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  querySelector() { return null; }
  focus() { this.focused = true; }
  click() { this.clickCount += 1; }
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
  setRangeText(text, start, end) {
    this.value = this.value.slice(0, start) + text + this.value.slice(end);
    this.setSelectionRange(start + text.length, start + text.length);
  }
  remove() {}
  scrollIntoView() {}
  getBoundingClientRect() { return { width: 500 }; }
}

function createStorage(initialValue = null) {
  const values = new Map();
  if (initialValue !== null) values.set(preferenceKey, initialValue);
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    getValue(key) { return values.get(key); }
  };
}

function bootEditor(storage, { storageUnavailable = false, response = null, recognition, synthesis, request } = {}) {
  const ids = new Map([
    'code-editor', 'line-numbers', 'run-program', 'stop-program', 'terminal-output', 'listen-result',
    'terminal-panel', 'minimize-terminal', 'open-program', 'open-program-button', 'save-program',
    'decrease-text', 'increase-text', 'screen-notice', 'screen-announcement', 'theme-classic', 'theme-monochrome',
    'error-counter', 'terminal-input', 'terminal-value', 'terminal-input-label', 'listen-result-label',
    'dictate-code', 'dictation-label', 'dictation-icon'
  ].map((id) => [id, new FakeElement()]));
  const selectors = new Map([
    ['.line-gutter', new FakeElement()],
    ['.main-stage', new FakeElement()],
    ['.workspace', new FakeElement()],
    ['.block-cursor', new FakeElement()],
    ['.line-highlight', new FakeElement()],
    ['.error-highlight', new FakeElement()]
  ]);
  const editor = ids.get('code-editor');
  editor.value = 'Inicio\nFin';
  editor.setSelectionRange(0, 0);
  ids.get('terminal-input').hidden = true;
  ids.get('screen-notice').hidden = true;
  ids.get('dictation-label').textContent = 'Dictar código';
  const root = new FakeElement();
  const body = new FakeElement();
  const documentEvents = new FakeElement();
  const document = {
    documentElement: root,
    body,
    addEventListener(type, listener) { documentEvents.addEventListener(type, listener); },
    getElementById(id) { return ids.get(id) ?? null; },
    querySelector(selector) { return selectors.get(selector) ?? null; },
    querySelectorAll(selector) {
      assert.equal(selector, '.line-numbers .is-error');
      return ids.get('line-numbers').children.filter((item) => item.classList.contains('is-error'));
    },
    createElement() { return new FakeElement(); },
    createElementNS() { return new FakeElement(); },
    createDocumentFragment() {
      const fragment = new FakeElement();
      fragment.isFragment = true;
      return fragment;
    }
  };
  const timers = new Map();
  let timerId = 0;
  const window = {
    webkitSpeechRecognition: recognition,
    speechSynthesis: synthesis,
    SpeechSynthesisUtterance: class {
      constructor(text) { this.text = text; }
    },
    addEventListener() {},
    get localStorage() {
      if (storageUnavailable) throw new Error('Storage disabled');
      return storage;
    },
    confirm() { return true; },
    setTimeout(callback, delay) {
      timers.set(++timerId, { callback, delay });
      return timerId;
    },
    clearTimeout(id) { timers.delete(id); }
  };
  const downloads = [];
  const context = {
    document,
    window,
    TextDecoder,
    TextEncoder,
    AbortController,
    Blob,
    URL: {
      createObjectURL(blob) { downloads.push(blob); return 'blob:download'; },
      revokeObjectURL() {}
    },
    setTimeout: (callback, delay) => delay === 30000 ? 0 : setTimeout(callback, delay),
    clearTimeout,
    location: { protocol: 'http:' },
    fetch: async (url, options) => {
      assert.equal(url, '/api/execute');
      assert.equal(options.method, 'POST');
      if (request) return request(options);
      assert.ok(response, 'provide a response when testing execution');
      return { ok: response.status === 'completed', json: async () => response };
    },
    getComputedStyle() {
      const scale = Number(root.style.getProperty('--reading-scale') ?? 1);
      return { font: `${16 * scale}px monospace`, lineHeight: `${24 * scale}px`, paddingTop: '8px', paddingLeft: '12px' };
    },
    cancelAnimationFrame() {}
  };

  runInNewContext(editorSource, context, { filename: 'frontend/assets/js/editor.js' });
  return {
    ids,
    runTimers(delay) {
      for (const [id, task] of [...timers]) {
        if (task.delay === delay && timers.delete(id)) task.callback();
      }
    },
    root,
    selectors,
    downloads,
    keydown: async (key, modifiers = {}) => {
      let prevented = false;
      await documentEvents.listeners.get('keydown')[0]({
        key, ...modifiers, preventDefault() { prevented = true; }
      });
      return prevented;
    },
    emit: async (id, eventName) => {
      const listeners = ids.get(id).listeners.get(eventName) ?? [];
      assert.ok(listeners.length, `expected a ${eventName} handler for ${id}`);
      for (const listener of listeners) await listener({});
    },
    click: async (id) => {
      const element = ids.get(id);
      const listener = element.listeners.get('click')?.[0];
      assert.ok(listener, `expected a click handler for ${id}`);
      await listener({ preventDefault() {} });
    },
    change: async (id) => {
      const element = ids.get(id);
      const listener = element.listeners.get('change')?.[0];
      assert.ok(listener, `expected a change handler for ${id}`);
      await listener({ currentTarget: element });
    }
  };
}

function assertRestored(view, { highContrast, readingScale, terminalVisible }) {
  assert.equal(view.root.getAttribute('data-contrast'), highContrast ? 'high' : null);
  assert.equal(view.ids.get('theme-classic').checked, !highContrast);
  assert.equal(view.ids.get('theme-monochrome').checked, highContrast);
  assert.equal(view.root.style.getProperty('--reading-scale'), String(readingScale));
  assert.equal(view.ids.get('terminal-panel').hidden, !terminalVisible);
  assert.equal(view.ids.get('minimize-terminal').getAttribute('aria-expanded'), String(terminalVisible));
  assert.equal(view.selectors.get('.main-stage').classList.contains('main-stage--terminal-hidden'), !terminalVisible);
  assert.equal(view.selectors.get('.workspace').classList.contains('workspace--terminal-hidden'), !terminalVisible);
}

test('starts with the default theme, text size, and minimized terminal', () => {
  const view = bootEditor(createStorage());
  assertRestored(view, { highContrast: false, readingScale: 1, terminalVisible: false });
});

test('restores the same visible editor state after twelve reloads', async () => {
  const storage = createStorage();
  const first = bootEditor(storage);
  await first.click('increase-text');
  await first.click('increase-text');
  await first.click('increase-text');
  first.ids.get('theme-monochrome').checked = true;
  await first.change('theme-monochrome');
  first.ids.get('code-editor').value = '';
  await first.click('run-program');

  const expected = { highContrast: true, readingScale: 1.75, terminalVisible: true };
  const savedValue = storage.getValue(preferenceKey);
  assertRestored(first, expected);

  for (let reload = 0; reload < 12; reload += 1) {
    const view = bootEditor(storage);
    assertRestored(view, expected);
    assert.equal(storage.getValue(preferenceKey), savedValue, 'a reload must not mutate saved preferences');
  }
});

test('does not resurrect the terminal after twelve reloads while minimized', async () => {
  const storage = createStorage();
  const first = bootEditor(storage);
  first.ids.get('code-editor').value = '';
  await first.click('run-program');
  await first.click('minimize-terminal');

  const expected = { highContrast: false, readingScale: 1, terminalVisible: false };
  for (let reload = 0; reload < 12; reload += 1) {
    assertRestored(bootEditor(storage), expected);
  }
});

test('ignores malformed or out-of-range saved preferences', () => {
  const storage = createStorage('{"highContrast":"yes","readingPercent":135,"terminalMinimized":null}');
  assertRestored(bootEditor(storage), { highContrast: false, readingScale: 1, terminalVisible: false });
  assertRestored(bootEditor(createStorage('{not-json')), { highContrast: false, readingScale: 1, terminalVisible: false });
});

test('still initializes and toggles the interface when storage is unavailable', async () => {
  const view = bootEditor(null, { storageUnavailable: true });
  assertRestored(view, { highContrast: false, readingScale: 1, terminalVisible: false });
  view.ids.get('theme-monochrome').checked = true;
  await view.change('theme-monochrome');
  assertRestored(view, { highContrast: true, readingScale: 1, terminalVisible: false });
});

test('opens the file picker from the visible open button and loads a saved text file', async () => {
  const view = bootEditor(createStorage());
  const openButton = view.ids.get('open-program-button');
  assert.equal(openButton.getAttribute('aria-disabled'), 'false');

  await view.click('open-program-button');
  assert.equal(view.ids.get('open-program').clickCount, 1);

  const contents = 'Inicio\nEscribir "Hola"\nFin';
  const bytes = new TextEncoder().encode(contents);
  view.ids.get('open-program').files = [{
    name: 'saludo.txt',
    size: bytes.length,
    arrayBuffer: async () => bytes.buffer
  }];
  await view.change('open-program');

  assert.equal(view.ids.get('code-editor').value, contents);
  assert.equal(view.ids.get('open-program').value, '');
  assert.equal(view.ids.get('terminal-output').children.at(-1).children[0].textContent,
    'Archivo abierto: saludo.txt. No se ha analizado ni ejecutado. Control + Enter envía el código.');
});

test('opens Nexia files with Ctrl+Alt+O and leaves Ctrl+O available to the browser', async () => {
  const view = bootEditor(createStorage());
  assert.equal(await view.keydown('o', { ctrlKey: true }), false);
  assert.equal(view.ids.get('open-program').clickCount, 0);
  assert.equal(await view.keydown('o', { ctrlKey: true, altKey: true }), true);
  assert.equal(view.ids.get('open-program').clickCount, 1);
});

test('restores legacy theme preferences and persists switching back to classic', async () => {
  const storage = createStorage('{"highContrast":true}');
  const view = bootEditor(storage);
  assertRestored(view, { highContrast: true, readingScale: 1, terminalVisible: false });
  view.ids.get('theme-classic').checked = true;
  await view.change('theme-classic');
  assertRestored(bootEditor(storage), { highContrast: false, readingScale: 1, terminalVisible: false });
  assert.equal((editorHtml.match(/name="nexia-theme"/gu) ?? []).length, 2);
  assert.doesNotMatch(editorHtml, /id="contrast-toggle"/u);
});

test('exposes visible shortcuts in every action group and runs the audio and view shortcuts', async () => {
  const utterances = [];
  let cancellations = 0;
  const view = bootEditor(createStorage(), { synthesis: {
    speak(utterance) { utterances.push(utterance); },
    cancel() { cancellations += 1; }
  } });
  assert.equal(await view.keydown('F2'), true);
  assert.equal(utterances[0].text, 'Aún no hay resultados para escuchar.');
  assert.equal(view.ids.get('listen-result-label').textContent, 'Detener lectura');
  assert.equal(await view.keydown('F2'), true);
  assert.equal(cancellations, 2);
  assert.equal(await view.keydown('+', { altKey: true, shiftKey: true }), true);
  assert.equal(view.root.style.getProperty('--reading-scale'), '1.25');
  assert.equal(await view.keydown('-', { altKey: true }), true);
  assert.equal(view.root.style.getProperty('--reading-scale'), '1');
  assert.equal(await view.keydown('+', { ctrlKey: true }), false);
  assert.equal(await view.keydown('F5'), false);
  const actions = editorHtml.match(/<aside\b[^>]*aria-labelledby="actions-title"[\s\S]*?<\/aside>/u)[0];
  assert.deepEqual([...actions.matchAll(/<h3\b[^>]*>([^<]+)<\/h3>/gu)].map((m) => m[1]),
    ['Ejecución', 'Audio', 'Vista', 'Archivo']);
  assert.equal((actions.match(/<kbd\b/gu) ?? []).length, 8);
});

test('saves the program from the editor and ignores a repeated key or IME composition', async () => {
  const view = bootEditor(createStorage());
  assert.equal(await view.keydown('s', { ctrlKey: true }), true);
  assert.equal(await view.keydown('s', { ctrlKey: true, repeat: true }), true);
  assert.equal(await view.keydown('s', { ctrlKey: true, isComposing: true }), false);
  assert.equal(view.downloads.length, 1);
  assert.equal(await view.downloads[0].text(), view.ids.get('code-editor').value);
});

test('runs and cancels the same request from the editor shortcuts', async () => {
  let signal;
  const view = bootEditor(createStorage(), { request: (options) => {
    signal = options.signal;
    return new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
  } });
  const running = view.keydown('Enter', { ctrlKey: true });
  assert.equal(signal.aborted, false);
  assert.equal(await view.keydown('Escape'), true);
  assert.equal(signal.aborted, true);
  assert.equal(await running, true);
  assert.equal(view.ids.get('stop-program').getAttribute('aria-disabled'), 'true');
});

test('dictates directly at the editor selection and converts spoken punctuation', async () => {
  let session;
  class Recognition {
    constructor() { session = this; }
    start() { this.onstart(); }
    stop() { this.onend(); }
  }
  const view = bootEditor(createStorage(), { recognition: Recognition });
  const editor = view.ids.get('code-editor');
  const icon = view.ids.get('dictation-icon');
  editor.setSelectionRange(0, editor.value.length);
  assert.equal(await view.keydown('d', { ctrlKey: true, altKey: true, getModifierState: () => true }), false);
  assert.equal(await view.keydown('F8'), true);
  assert.equal(session.lang, 'es-MX');
  assert.equal(editor.focused, true);
  assert.equal(icon.getAttribute('href'), '#icon-stop');
  const result = (transcript, isFinal = true) => ({ 0: { transcript }, isFinal });
  const first = result('Inicio nueva línea Escribir Abrir comillas dobles.');
  session.onresult({ resultIndex: 0, results: [first, result('provisional', false)] });
  assert.equal(editor.value, 'Inicio\nEscribir "');
  const last = result('Hola cerrar comillas salto de línea Fin');
  session.onresult({ resultIndex: 0, results: [first, last] });
  session.onresult({ resultIndex: 1, results: [first, last] });
  assert.equal(editor.value, 'Inicio\nEscribir "Hola"\nFin');

  editor.setSelectionRange(7, 7);
  session.onresult({ resultIndex: 2, results: [first, last,
    result('a flecha de asignación abrir paréntesis 2 signo más 3 cerrar paréntesis nueva línea')] });
  assert.equal(editor.value, 'Inicio\na <- (2 + 3)\nEscribir "Hola"\nFin');
  await view.click('dictate-code');
  assert.equal(icon.getAttribute('href'), '#icon-microphone');
});

test('reports unavailable dictation and discards late results after Escape', async () => {
  const unavailable = bootEditor(createStorage());
  await unavailable.click('dictate-code');
  assert.equal(unavailable.ids.get('dictation-label').textContent, 'Dictar código');
  assert.match(unavailable.ids.get('screen-notice').textContent, /no ofrece reconocimiento/);

  let session;
  class Recognition {
    constructor() { session = this; }
    start() {}
    abort() { this.aborted = true; }
  }
  const view = bootEditor(createStorage(), { recognition: Recognition });
  await view.click('dictate-code');
  session.onerror({ error: 'not-allowed' });
  assert.match(view.ids.get('screen-notice').textContent, /Permite el acceso/);
  await view.click('dictate-code');
  assert.equal(await view.keydown('Escape'), true);
  assert.equal(session.aborted, true);
  session.onresult({ resultIndex: 0, results: [{ 0: { transcript: 'Fin' }, isFinal: true }] });
  assert.equal(view.ids.get('code-editor').value, 'Inicio\nFin');
});

test('shares the zoom notice for dictation without shifting focus or leaving an editor status row', async () => {
  let microphone;
  class Recognition {
    constructor() { microphone = this; }
    start() {}
    stop() { this.onend(); }
  }
  const view = bootEditor(createStorage(), { recognition: Recognition });
  const label = view.ids.get('dictation-label');
  const icon = view.ids.get('dictation-icon');
  const notice = view.ids.get('screen-notice');
  const announcement = view.ids.get('screen-announcement');
  const actions = editorHtml.match(/<aside\b[^>]*aria-labelledby="actions-title"[\s\S]*?<\/aside>/u)?.[0] ?? '';
  assert.match(actions, /<button id="dictate-code" class="action-card"/u);
  assert.doesNotMatch(editorHtml, /id="dictation-status"/u);
  assert.match(editorHtml, /id="screen-announcement"[^>]*role="status"/u);

  await view.click('dictate-code');
  assert.equal(label.textContent, 'Detener dictado');
  assert.equal(icon.getAttribute('href'), '#icon-stop');
  assert.equal(notice.hidden, true);
  microphone.onstart();
  assert.equal(notice.hidden, false);
  assert.equal(notice.textContent, 'Dictado iniciado.');
  assert.equal(view.ids.get('code-editor').focused, true);
  view.runTimers(50);
  assert.equal(announcement.textContent, 'Dictado iniciado.');

  await view.click('increase-text');
  assert.match(notice.textContent, /125 %/u);
  view.runTimers(2700);
  assert.equal(notice.classList.contains('screen-notice--leaving'), true);
  await view.click('dictate-code');
  assert.equal(label.textContent, 'Dictar código');
  assert.equal(icon.getAttribute('href'), '#icon-microphone');
  assert.equal(notice.textContent, 'Dictado detenido.');
  assert.equal(notice.classList.contains('screen-notice--leaving'), false);
  view.runTimers(50);
  assert.equal(announcement.textContent, 'Dictado detenido.');
  view.runTimers(300);
  assert.equal(notice.hidden, false);
  view.runTimers(2700);
  view.runTimers(300);
  assert.equal(notice.hidden, true);
});

async function startDictation() {
  let session;
  class Recognition {
    constructor() { session = this; }
    start() { this.onstart(); }
    stop() { this.onend(); }
  }
  const view = bootEditor(createStorage(), { recognition: Recognition });
  await view.click('dictate-code');
  const results = [];
  return {
    editor: view.ids.get('code-editor'),
    speak(transcript) {
      results.push({ 0: { transcript }, isFinal: true });
      session.onresult({ resultIndex: results.length - 1, results });
    },
    async stop() { await view.click('dictate-code'); }
  };
}

async function dictate(...transcripts) {
  const { editor, speak, stop } = await startDictation();
  editor.setSelectionRange(0, editor.value.length);
  for (const transcript of transcripts) speak(transcript);
  await stop();
  return editor.value;
}

test('deletes at the cursor or selection using standalone voice commands', async () => {
  const { editor, speak } = await startDictation();
  editor.value = 'Inicio\nEscribir 😀 error\nFin';
  const endOfLine = editor.value.lastIndexOf('\n');
  editor.setSelectionRange(endOfLine, endOfLine);
  speak('Borrar palabra.');
  assert.equal(editor.value, 'Inicio\nEscribir 😀 \nFin');
  speak('Borrar el último carácter.');
  speak('Borrar.');
  assert.equal(editor.value, 'Inicio\nEscribir \nFin');
  editor.setSelectionRange(7, 16);
  speak('Borrar selección.');
  assert.equal(editor.value, 'Inicio\n\nFin');
  speak('Borrar línea.');
  assert.equal(editor.value, 'Inicio\nFin');
  speak('Borrar selección.');
  assert.equal(editor.value, 'Inicio\nFin');
});

test('keeps deletion phrases as text when part of a dictated quoted string', async () => {
  assert.equal(await dictate('Escribir abrir comillas borrar palabra cerrar comillas.'),
    'Escribir "borrar palabra"');
});

test('completes dictated declarations and removes duplicate commas across speech results', async () => {
  const code = await dictate(
    'Inicio nueva línea Definir a, coma b,',
    'coma c carácter nueva línea Definir letra',
    'carácter nueva línea Definir d e y f como carácter nueva línea',
    'a flecha de asignación abrir comillas simples A cerrar comillas simples nueva línea',
    'letra flecha de asignación abrir comillas simples Z cerrar comillas simples nueva línea',
    'Escribir a, coma letra nueva línea Fin'
  );
  assert.equal(code, [
    'Inicio',
    'Definir a, b, c Como CARACTER',
    'Definir letra Como CARACTER',
    'Definir d, e, f Como CARACTER',
    "a <- 'A'",
    "letra <- 'Z'",
    'Escribir a, letra',
    'Fin'
  ].join('\n'));
  const request = Readable.from([Buffer.from(JSON.stringify({ code }))]);
  request.headers = { 'content-type': 'application/json' };
  const result = await analyzeRequest(request, { run: true });
  assert.equal(result.status, 'completed', JSON.stringify(result.diagnostics));
  assert.deepEqual(result.results, ['AZ']);
  assert.equal(await dictate('Definir letra como texto nueva línea Escribir abrir comillas a,,b cerrar comillas'),
    'Definir letra Como TEXTO\nEscribir "a,,b"');
  assert.equal(await dictate('Definir a, b, de tipo, carácter, nueva línea Fin'),
    'Definir a, b Como CARACTER\nFin');
});

test('keeps spoken line breaks and strips automatic periods outside literals and comments', async () => {
  const code = await dictate(
    'Inicio. Nueva línea. Comentario Esta nota tiene un punto. Siguiente línea.',
    'Escribir 2.5. Salto de línea. Escribir abrir comillas Hola. cerrar comillas.',
    'Punto y aparte. Escribir abrir comillas simples . cerrar comillas simples. Enter. Fin.'
  );
  assert.equal(code, 'Inicio\n// Esta nota tiene un punto.\nEscribir 2.5\nEscribir "Hola."\nEscribir \'.\'\nFin');
  const request = Readable.from([Buffer.from(JSON.stringify({ code }))]);
  request.headers = { 'content-type': 'application/json' };
  const result = await analyzeRequest(request, { run: true });
  assert.equal(result.status, 'completed', JSON.stringify(result.diagnostics));
  assert.deepEqual(result.results, ['2.5', 'Hola.', '.']);
});

test('recognizes line commands split across finalized speech results', async () => {
  const code = await dictate(
    'Inicio. Nueva.', 'Línea. Escribir 1. Salto.', 'De.', 'Linea. Escribir 2. Nueva. Línea.',
    'Nueva línea. Fin.'
  );
  assert.equal(code, 'Inicio\nEscribir 1\nEscribir 2\n\nFin');
  assert.equal(await dictate('Escribir abrir comillas nueva.', 'línea cerrar comillas.'),
    'Escribir "nueva. línea"');
  assert.equal(await dictate('Escribir nueva.'), 'Escribir nueva');
});

test('normalizes all reserved words, types, boolean literals and logical operators', async () => {
  const expected = [
    'Inicio', 'Fin', 'Definir', 'Como', 'Leer', 'Escribir', 'Si', 'Entonces', 'Sino', 'FinSi',
    'Mientras', 'Hacer', 'FinMientras', 'Para', 'Hasta', 'FinPara', 'Repetir', 'Que',
    'ENTERO', 'REAL', 'TEXTO', 'CARACTER', 'BOOLEANO', 'VERDADERO', 'FALSO', 'Y', 'O', 'NO'
  ];
  const variants = {
    Como: 'Cómo', Si: 'SÍ', FinSi: 'fin sí', FinMientras: 'fin mientras',
    FinPara: 'fin para', Que: 'qué', CARACTER: 'Carácter'
  };
  const code = await dictate(expected.map((word) => variants[word] ?? word.toLowerCase()).join(' nueva línea '));
  assert.equal(code, expected.join('\n'));
  const lexical = tokenize(code, { caseSensitive: true });
  assert.deepEqual(lexical.diagnostics, []);
  assert.deepEqual(lexical.tokens.flatMap((token) => token.canonical ?? []), expected);
});

test('dictates every symbolic operator and delimiter accepted by the lexer', async () => {
  const verbal = [
    'flecha de asignación', 'menor o igual que', 'mayor o igual que', 'signo igual', 'distinto de',
    'signo más', 'signo menos', 'multiplicado por', 'dividido entre', 'módulo',
    'menor que', 'mayor que', 'abrir paréntesis', 'cerrar paréntesis', 'signo coma'
  ];
  const expected = ['<-', '<=', '>=', '==', '!=', '+', '-', '*', '/', '%', '<', '>', '(', ')', ','];
  const code = await dictate(verbal.join(' nueva línea '));
  assert.equal(code, expected.join('\n'));
  const lexical = tokenize(code);
  assert.deepEqual(lexical.diagnostics, []);
  assert.deepEqual(lexical.tokens.flatMap((token) => token.canonical ?? []), expected);
  const typographic = await dictate('a←2×3÷4−1 nueva línea a≤2 O a≥3 Y a≠4 nueva línea a=4');
  assert.equal(typographic, 'a <- 2 * 3 / 4 - 1\na <= 2 O a >= 3 Y a != 4\na == 4');
});

test('executes dictated code with types, conditions, loops, literals and comments', async () => {
  const code = await dictate(
    'Inicio nueva línea Definir identificador mayor coma total como entero nueva línea Leer identificador mayor nueva línea',
    'Definir pago guion bajo base como real nueva línea',
    'pago guion bajo base flecha de asignación número uno punto decimal',
    'número cinco nueva línea Definir letra como carácter nueva línea',
    'letra flecha de asignación abrir comillas simples A cerrar comillas simples nueva línea',
    'Definir mensaje como texto nueva línea mensaje flecha de asignación abrir comillas Si no, a-b. cerrar comillas nueva línea',
    'Definir listo como booleano nueva línea listo flecha de asignación verdadero nueva línea',
    'Si listo Y no falso Entonces nueva línea comentario Si o mayor que 5 nueva línea',
    'Para i flecha de asignación 1 Hasta Hacer 2 nueva línea Escribir i nueva línea Fin Para nueva línea',
    'Si no falso Entonces nueva línea Escribir mensaje coma letra nueva línea Fin Si nueva línea',
    'Sino nueva línea Escribir número cero nueva línea Fin Si nueva línea',
    'total flecha de asignación 0 nueva línea Mientras total menor que identificador mayor Hacer nueva línea',
    'total flecha de asignación total más 1 nueva línea Fin Mientras nueva línea',
    'Repetir nueva línea Escribir pago guion bajo base coma total nueva línea Hasta Que total mayor o igual que 2 nueva línea Fin.'
  );
  assert.match(code, /Definir pago_base Como REAL\npago_base <- 1\.5/u);
  assert.match(code, /mensaje <- "Si no, a-b\."/u);
  assert.match(code, /\/\/ Si o mayor que 5/u);
  const request = Readable.from([Buffer.from(JSON.stringify({ code, inputs: ['2'] }))]);
  request.headers = { 'content-type': 'application/json' };
  const result = await analyzeRequest(request, { run: true });
  assert.equal(result.status, 'completed', JSON.stringify(result.diagnostics));
  assert.deepEqual(result.results, ['1', '2', 'Si no, a-b.A', '1.52']);
});

test('keeps the current code when the selected file is not a supported text file', async () => {
  const view = bootEditor(createStorage());
  const original = view.ids.get('code-editor').value;
  view.ids.get('open-program').files = [{ name: 'programa.js', size: 8 }];

  await view.change('open-program');

  assert.equal(view.ids.get('code-editor').value, original);
  assert.equal(view.ids.get('terminal-output').children.at(-1).children[1].textContent,
    'Selecciona un archivo .txt en UTF-8 de hasta 64 KiB. No se modificó el editor.');
});

test('keeps the error layer and cursor together in the integrated editor HTML', () => {
  assert.equal((editorHtml.match(/class="error-highlight"/g) ?? []).length, 1);
  assert.equal((editorHtml.match(/class="block-cursor"/g) ?? []).length, 1);
  assert.match(editorHtml, /class="error-highlight"[^>]*aria-hidden="true"/);
  assert.doesNotMatch(editorHtml, /^(?:<<<<<<<|=======|>>>>>>>)/m);
});

test('keeps error bands aligned when scrolling and zooming, and clears them on edit', async () => {
  const view = bootEditor(createStorage(), { response: {
    status: 'semantic_error', executed: false, results: [],
    diagnostics: [{ code: 'UNDECLARED_VARIABLE', message: 'Variable no declarada.',
      severity: 'error', stage: 'semantic', line: 4, column: 1 }]
  } });
  const editor = view.ids.get('code-editor');
  const code = 'Inicio\nDefinir a Como ENTERO\na <- 1\nEscribir b\nFin';
  editor.value = code;
  await view.click('run-program');

  const layer = view.selectors.get('.error-highlight');
  const numbers = view.ids.get('line-numbers');
  assert.equal(layer.children.length, 1);
  assert.equal(layer.children[0].style.top, '80px');
  assert.equal(layer.children[0].style.height, '24px');
  assert.equal(numbers.children[3].classList.contains('is-error'), true);
  assert.equal(editor.getAttribute('aria-invalid'), 'true');

  editor.scrollTop = 48;
  await view.emit('code-editor', 'scroll');
  assert.equal(numbers.style.transform, 'translateY(-48px)');
  assert.equal(layer.style.transform, 'translateY(-48px)');

  await view.click('increase-text');
  assert.equal(layer.children[0].style.top, '98px');
  assert.equal(layer.children[0].style.height, '30px');
  assert.equal(layer.style.transform, 'translateY(-48px)');
  assert.equal(editor.value, code);

  editor.value = code.replace('Escribir b', 'Escribir a');
  await view.emit('code-editor', 'input');
  assert.equal(layer.children.length, 0);
  assert.equal(numbers.children.some((item) => item.classList.contains('is-error')), false);
  assert.equal(editor.getAttribute('aria-invalid'), null);
  assert.equal(view.ids.get('error-counter').hidden, true);
});

test('stops zoom at 100 and 200 percent without wrapping or changing saved preferences', async () => {
  const storage = createStorage();
  const view = bootEditor(storage);
  await view.click('decrease-text');
  assert.equal(view.root.style.getProperty('--reading-scale'), '1');
  assert.equal(storage.getValue(preferenceKey), undefined);

  for (let step = 0; step < 4; step += 1) await view.click('increase-text');
  assert.equal(view.root.style.getProperty('--reading-scale'), '2');
  const maximum = storage.getValue(preferenceKey);
  await view.click('increase-text');
  assert.equal(view.root.style.getProperty('--reading-scale'), '2');
  assert.equal(storage.getValue(preferenceKey), maximum);

  for (let step = 0; step < 4; step += 1) await view.click('decrease-text');
  const minimum = storage.getValue(preferenceKey);
  await view.click('decrease-text');
  assert.equal(view.root.style.getProperty('--reading-scale'), '1');
  assert.equal(storage.getValue(preferenceKey), minimum);
});
