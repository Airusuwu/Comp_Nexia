(() => {
  const editor = document.getElementById('code-editor');
  const numbers = document.getElementById('line-numbers');
  const runButton = document.getElementById('run-program');
  const stopButton = document.getElementById('stop-program');
  const output = document.getElementById('terminal-output');
  const listenResultButton = document.getElementById('listen-result');
  const listenResultLabel = document.getElementById('listen-result-label');
  const speechSynthesis = window.speechSynthesis;
  const SpeechUtterance = window.SpeechSynthesisUtterance;
  const speechSupported = typeof speechSynthesis?.speak === 'function'
    && typeof SpeechUtterance === 'function';
  let latestResultText = '';
  let activeUtterance = null;
  const terminal = document.getElementById('terminal-panel');
  const terminalToggle = document.getElementById('minimize-terminal');
  const mainStage = document.querySelector('.main-stage');
  const workspace = document.querySelector('.workspace');
  const fileInput = document.getElementById('open-program');
  const openButton = document.getElementById('open-program-button');
  const saveButton = document.getElementById('save-program');
  const dictateButton = document.getElementById('dictate-code');
  const dictationLabel = document.getElementById('dictation-label');
  const dictationIcon = document.getElementById('dictation-icon');
  const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const dictationSupported = typeof SpeechRecognition === 'function';
  const reservedWords = [
    'Inicio', 'Fin', 'Definir', 'Como', 'Leer', 'Escribir', 'Si', 'Entonces', 'Sino', 'FinSi',
    'Mientras', 'Hacer', 'FinMientras', 'Para', 'Hasta', 'FinPara', 'Repetir', 'Que',
    'ENTERO', 'REAL', 'TEXTO', 'CARACTER', 'BOOLEANO', 'VERDADERO', 'FALSO', 'Y', 'O', 'NO'
  ];
  const spokenWord = {
    Si: 's[ií]',
    Sino: 'sino|en caso contrario',
    FinSi: 'fin(?: de)?[\\x20\\t]*s[ií]',
    FinMientras: 'fin(?: de)?[\\x20\\t]*mientras',
    FinPara: 'fin(?: de)?[\\x20\\t]*para',
    CARACTER: 'car[aá]cter',
    Que: 'qu[eé]',
    Como: 'c[oó]mo(?: tipo)?|de tipo'
  };
  const lineBreakPhrase = '(?:nueva|siguiente) l[ií]nea|salto (?:de )?l[ií]nea|'
    + 'cambio de l[ií]nea|nuevo rengl[oó]n|punto y aparte|(?:tecla )?enter';
  const spokenGap = '(?:[\\x20\\t]+|[\\x20\\t]*[.!?]+[\\x20\\t]*)';
  const pendingLineBreak = '(?:nueva|siguiente|salto(?: de)?|cambio de|nuevo|punto y)'
    .replaceAll(' ', spokenGap);
  // El orden da prioridad a las frases compuestas sobre sus primeras palabras.
  const dictationCommands = [
    [lineBreakPhrase.replaceAll(' ', spokenGap), '\n', 'line'],
    ['(?:inicio de |abrir |abre )?comentario|doble (?:diagonal|barra)', '//', 'comment'],
    ['flecha de asignaci[oó]n|operador de asignaci[oó]n|asignar', '<-'],
    ['menor (?:o igual(?: que)?|igual)', '<='],
    ['mayor (?:o igual(?: que)?|igual)', '>='],
    ['distinto de|diferente de|no es igual a|no igual|signo (?:distinto|diferente)', '!='],
    ['es igual a|igual a|igual igual|signo (?:de )?igual(?:dad)?|igual', '=='],
    ['menor que|signo (?:de )?menor|menor', '<'],
    ['mayor que|signo (?:de )?mayor|mayor', '>'],
    ['signo (?:de )?m[aá]s|signo (?:de )?suma|m[aá]s', '+'],
    ['signo (?:de )?menos|signo (?:de )?resta|menos', '-'],
    ['asterisco|multiplicado por|signo (?:de )?multiplicaci[oó]n|signo por|por', '*'],
    ['diagonal|barra inclinada|dividido (?:entre|por)|signo (?:de )?divisi[oó]n|entre', '/'],
    ['m[oó]dulo|residuo|por ciento|signo (?:de )?porcentaje', '%'],
    ['(?:abre|abrir) par[eé]ntesis', '(', 'open'],
    ['(?:cierra|cerrar) par[eé]ntesis', ')', 'close'],
    ['(?:abre|abrir) comillas? simples?|(?:abre|abrir) ap[oó]strofo', "'", 'openQuote'],
    ['(?:cierra|cerrar) comillas? simples?|(?:cierra|cerrar) ap[oó]strofo', "'", 'closeQuote'],
    ['(?:abre|abrir) comillas?(?: dobles?)?', '"', 'openQuote'],
    ['(?:cierra|cerrar) comillas?(?: dobles?)?', '"', 'closeQuote'],
    ['comillas simples?|ap[oó]strofo', "'", 'quote'],
    ['comillas?(?: dobles?)?', '"', 'quote'],
    ['signo (?:de )?coma|coma', ',', 'comma'],
    ['punto decimal', '.', 'attached'],
    ['punto', '', 'discard'],
    ['gui[oó]n bajo|subrayado', '_', 'attached'],
    ['tabulador|tabulaci[oó]n', '\t', 'attached'],
    ['insertar espacio', ' ', 'attached'],
    ...['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve']
      .map((word, digit) => ['(?:n[uú]mero|d[ií]gito) ' + word, String(digit)]),
    ...reservedWords.slice().sort((a, b) => b.length - a.length)
      .map((word) => [spokenWord[word] ?? word, word])
  ].map(([phrase, text, kind]) => [phrase.replaceAll(' ', '[ \\t]+'), text, kind]);
  const rawSigns = new Map([
    ['←', '<-'], ['≤', '<='], ['≥', '>='], ['≠', '!='], ['=', '=='],
    ['−', '-'], ['×', '*'], ['÷', '/']
  ]);
  const dictationCommandPattern = new RegExp(
    '(?<![\\p{L}\\p{M}\\p{N}_])(?:identificador[ \\t]+([\\p{L}_][\\p{L}\\p{M}\\p{N}_]*)|('
      + dictationCommands.map(([phrase]) => phrase).join('|')
      + ')|(' + pendingLineBreak + ')(?=[\\x20\\t.!?]*$))'
      + '(?![\\p{L}\\p{M}\\p{N}_])(?:[.!?](?=[ \\t]*$))?'
      + '|(\\r\\n|\\/\\/|<-|<=|>=|==|!=|[+*/%<>=−×÷←≤≥≠()“”‘’"\\x27,.\\r\\n-])',
    'giu'
  );
  const spokenCommands = dictationCommands.map(([phrase, text, kind]) =>
    [new RegExp('^(?:' + phrase + ')$', 'iu'), text, kind]);
  const reservedIdentifiers = new Set(reservedWords.map((word) => word.toUpperCase()));
  const voiceDelete = /^[¡¿]?(?:borra|borrar)(?:\s+(?:(?:el|la|[uú]ltim[oa])\s+)*(car[aá]cter|palabra|selecci[oó]n|l[ií]nea))?[.!?]*$/iu;
  let dictation = null;
  const decreaseButton = document.getElementById('decrease-text');
  const increaseButton = document.getElementById('increase-text');
  const screenNotice = document.getElementById('screen-notice');
  const screenAnnouncement = document.getElementById('screen-announcement');
  let screenNoticeTimer = null;
  let announcementTimer = null;
  const classicTheme = document.getElementById('theme-classic');
  const monochromeTheme = document.getElementById('theme-monochrome');
  const preferenceKey = 'nexia.preferences.v1';
  const validReadingPercents = [100, 125, 150, 175, 200];
  let preferenceStorage = null;
  try {
    preferenceStorage = window.localStorage;
  } catch {
    // La aplicación puede iniciar con valores predeterminados si el almacenamiento no está disponible.
  }
  function loadPreferences(storage) {
    try {
      const value = JSON.parse(storage?.getItem(preferenceKey) ?? '{}');
      const stored = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
      return {
        highContrast: stored.highContrast === true,
        readingPercent: validReadingPercents.includes(stored.readingPercent) ? stored.readingPercent : 100,
        terminalMinimized: typeof stored.terminalMinimized === 'boolean' ? stored.terminalMinimized : true
      };
    } catch {
      return { highContrast: false, readingPercent: 100, terminalMinimized: true };
    }
  }
  function savePreferences(storage, current, update) {
    const next = { ...current, ...update };
    try {
      storage?.setItem(preferenceKey, JSON.stringify(next));
    } catch {
      // Las preferencias siguen vigentes en memoria aunque no puedan persistirse.
    }
    return next;
  }
  let preferences = loadPreferences(preferenceStorage);
  let readingPercent = preferences.readingPercent;
  const blockCursor = document.querySelector('.block-cursor');
  const lineHighlight = document.querySelector('.line-highlight');
  const errorHighlight = document.querySelector('.error-highlight');
  let charWidth = 0;
  let overlayMetricsFrame = 0;
  const errorCounter = document.getElementById('error-counter');
  const inputForm = document.getElementById('terminal-input');
  const inputField = document.getElementById('terminal-value');
  const inputLabel = document.getElementById('terminal-input-label');
  const maxCodeBytes = 64 * 1024;
  const stages = {
    request: 'Solicitud', service: 'Servicio', lexer: 'Léxico',
    parser: 'Sintáctico', semantic: 'Semántico', runtime: 'Ejecución'
  };
  let revision = 0;
  let pending = null;
  const errorLines = new Set();

  function updateListenResultButton(active) {
    const label = active ? 'Detener lectura' : 'Escuchar resultado';
    listenResultLabel.textContent = label;
    listenResultButton.title = label + ' (F2)';
  }

  function stopResultSpeech() {
    if (!activeUtterance) return;
    activeUtterance = null;
    try {
      speechSynthesis.cancel();
    } finally {
      updateListenResultButton(false);
    }
  }

  listenResultButton.setAttribute('aria-disabled', String(!speechSupported));
  listenResultButton.disabled = !speechSupported;
  listenResultButton.title = speechSupported
    ? 'Escuchar resultado (F2)'
    : 'La lectura por voz no está disponible en este navegador';
  function toggleResultSpeech() {
    if (!speechSupported) return;
    if (activeUtterance) {
      stopResultSpeech();
      return;
    }

    cancelDictation();
    const utterance = new SpeechUtterance(latestResultText || 'Aún no hay resultados para escuchar.');
    utterance.lang = document.documentElement.lang || 'es-MX';
    utterance.rate = 0.9;
    let spanishVoice;
    try {
      spanishVoice = speechSynthesis.getVoices?.().find((voice) => /^es(?:-|_)/i.test(voice.lang));
    } catch {
      // Si no se puede consultar la lista, el navegador usará su voz predeterminada.
    }
    if (spanishVoice) utterance.voice = spanishVoice;
    const finish = () => {
      if (activeUtterance !== utterance) return;
      activeUtterance = null;
      updateListenResultButton(false);
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    activeUtterance = utterance;
    updateListenResultButton(true);
    try {
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } catch {
      activeUtterance = null;
      updateListenResultButton(false);
      listenResultButton.title = 'No se pudo iniciar la lectura por voz';
    }
  }
  listenResultButton.addEventListener('click', toggleResultSpeech);

  const preferenceElements = {
    root: document.documentElement,
    terminal,
    mainStage,
    workspace,
    terminalToggle
  };

  function persistPreferences(update) {
    preferences = savePreferences(preferenceStorage, preferences, update);
  }

  function applyContrast(root, enabled) {
    if (enabled) root.setAttribute('data-contrast', 'high');
    else root.removeAttribute('data-contrast');
    classicTheme.checked = !enabled;
    monochromeTheme.checked = enabled;
  }

  function setTerminalVisibility(elements, visible) {
    elements.terminal.hidden = !visible;
    elements.mainStage.classList.toggle('main-stage--terminal-hidden', !visible);
    elements.workspace.classList.toggle('workspace--terminal-hidden', !visible);
    elements.terminalToggle.setAttribute('aria-expanded', String(visible));
  }

  function updateZoomControls() {
    const atMinimum = readingPercent === validReadingPercents[0];
    const atMaximum = readingPercent === validReadingPercents[validReadingPercents.length - 1];
    decreaseButton.setAttribute('aria-disabled', String(atMinimum));
    increaseButton.setAttribute('aria-disabled', String(atMaximum));
    decreaseButton.title = atMinimum ? 'Tamaño mínimo: 100 %' : 'Reducir el texto en 25 % (Alt + −)';
    increaseButton.title = atMaximum ? 'Tamaño máximo: 200 %' : 'Aumentar el texto en 25 % (Alt + +)';
  }

  function announceStatus(message) {
    if (announcementTimer !== null) window.clearTimeout(announcementTimer);
    screenAnnouncement.textContent = '';
    announcementTimer = window.setTimeout(() => {
      screenAnnouncement.textContent = message;
      announcementTimer = null;
    }, 50);
  }

  function showScreenNotice(message) {
    screenNotice.textContent = message;
    screenNotice.hidden = false;
    announceStatus(message);
    if (screenNoticeTimer !== null) window.clearTimeout(screenNoticeTimer);
    screenNotice.classList.remove('screen-notice--leaving');
    screenNoticeTimer = window.setTimeout(() => {
      screenNotice.classList.add('screen-notice--leaving');
      screenNoticeTimer = window.setTimeout(() => {
        screenNotice.hidden = true;
        screenNotice.classList.remove('screen-notice--leaving');
        screenNotice.textContent = '';
        screenNoticeTimer = null;
      }, 300);
    }, 2700);
  }

  function applyPreferences(saved, elements) {
    applyContrast(elements.root, saved.highContrast);
    elements.root.style.setProperty('--reading-scale', saved.readingPercent / 100);
    updateZoomControls();
    setTerminalVisibility(elements, !saved.terminalMinimized);
  }

  applyPreferences(preferences, preferenceElements);

  document.addEventListener('nexia:tutorial-terminal', (event) => {
    setTerminalVisibility(preferenceElements, event.detail);
  });

  function revealTerminal() {
    if (terminal.hidden) {
      setTerminalVisibility(preferenceElements, true);
      persistPreferences({ terminalMinimized: false });
    }
  }

  terminalToggle.addEventListener('click', () => {
    if (!inputForm.hidden) return;
    setTerminalVisibility(preferenceElements, false);
    persistPreferences({ terminalMinimized: true });
    runButton.focus();
  });

  function selectTheme(event) {
    if (!event.currentTarget.checked) return;
    const highContrast = event.currentTarget === monochromeTheme;
    applyContrast(preferenceElements.root, highContrast);
    persistPreferences({ highContrast });
  }
  classicTheme.addEventListener('change', selectTheme);
  monochromeTheme.addEventListener('change', selectTheme);

  function addMessage(message, error = false) {
  if (error) {
    const row = document.createElement('div');
    row.className = 'result-row result-row--error';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'result-row__icon error-icon');
    icon.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#icon-error');
    icon.append(use);
    const text = document.createElement('p');
    text.textContent = message;
    row.append(icon, text);
    output.append(row);
    return;
  }
  let block = output.querySelector('.result-row--success');
  if (!block) {
    block = document.createElement('div');
    block.className = 'result-row result-row--success';
    output.append(block);
  }
  const text = document.createElement('p');
    text.textContent = message;
    block.append(text);
  }

  function showMessage(message, error = false) {
    if (output.textContent === message) return;
    output.replaceChildren();
    addMessage(message, error);
  }
  function updateErrorCounter(count) {
    if (count > 0) {
      errorCounter.textContent = count === 1 ? '1 error' : `${count} errores`;
      errorCounter.hidden = false;
    } else {
      errorCounter.textContent = '';
      errorCounter.hidden = true;
    }
  }

  function measureCharWidth() {
  const test = document.createElement('span');
  test.style.font = getComputedStyle(editor).font;
  test.style.position = 'absolute';
  test.style.visibility = 'hidden';
  test.style.whiteSpace = 'pre';
  test.textContent = 'X'.repeat(50);
  document.body.appendChild(test);
  const width = test.getBoundingClientRect().width / 50;
  document.body.removeChild(test);
  return width;
  }

  function updateOverlays() {
  if (!charWidth) charWidth = measureCharWidth();

  const textBefore = editor.value.slice(0, editor.selectionStart);
  const lines = textBefore.split('\n');
  const lineIndex = lines.length - 1;
  const column = lines[lineIndex].length;

  const style = getComputedStyle(editor);
  const lineHeight = parseFloat(style.lineHeight);
  const paddingTop = parseFloat(style.paddingTop);
  const paddingLeft = parseFloat(style.paddingLeft);

  const x = paddingLeft + column * charWidth - editor.scrollLeft;
  const y = paddingTop + lineIndex * lineHeight - editor.scrollTop;

  blockCursor.style.transform = `translate(${x}px, ${y}px)`;
  blockCursor.style.width = `${charWidth}px`;
  blockCursor.style.height = `${lineHeight}px`;

  lineHighlight.style.transform = `translateY(${y}px)`;
  lineHighlight.style.height = `${lineHeight}px`;
  }

    function renderErrorHighlight() {
    errorHighlight.replaceChildren();
    if (errorLines.size === 0) {
      errorHighlight.style.transform = 'translateY(0)';
      return;
    }

    const style = getComputedStyle(editor);
    const lineHeight = parseFloat(style.lineHeight);
    const paddingTop = parseFloat(style.paddingTop);

    const fragment = document.createDocumentFragment();
    errorLines.forEach((lineNumber) => {
      const band = document.createElement('div');
      band.className = 'error-highlight__line';
      band.style.top = `${paddingTop + (lineNumber - 1) * lineHeight}px`;
      band.style.height = `${lineHeight}px`;
      fragment.append(band);
    });
    errorHighlight.append(fragment);
    errorHighlight.style.transform = `translateY(-${editor.scrollTop}px)`;
  }
  function refreshOverlayMetrics() {
    if (overlayMetricsFrame) cancelAnimationFrame(overlayMetricsFrame);
    overlayMetricsFrame = requestAnimationFrame(() => {
      overlayMetricsFrame = 0;
      charWidth = 0;
      updateOverlays();
      renderErrorHighlight();
    });
  }

  window.addEventListener('resize', refreshOverlayMetrics, { passive: true });
  if (document.fonts) {
    document.fonts.ready.then(refreshOverlayMetrics);
    document.fonts.addEventListener?.('loadingdone', refreshOverlayMetrics);
  }

  function highlightPosition() {
  const activeLine = editor.value.slice(0, editor.selectionStart).split('\n').length;
  numbers.querySelector('.is-active')?.classList.remove('is-active');
  numbers.children[activeLine - 1]?.classList.add('is-active');
  updateOverlays();
  }

  function updateNumbers() {
    const count = editor.value.split('\n').length;
    if (numbers.children.length !== count) {
      const fragment = document.createDocumentFragment();
      for (let lineNumber = 1; lineNumber <= count; lineNumber += 1) {
        const item = document.createElement('li');
        item.textContent = lineNumber;
        fragment.append(item);
      }
      numbers.replaceChildren(fragment);
    }
    Array.from(numbers.children).forEach((item, index) => {
      item.classList.toggle('is-error', errorLines.has(index + 1));
    });
    numbers.style.transform = `translateY(-${editor.scrollTop}px)`;
    highlightPosition();
  }


  function setBusy(busy) {
    runButton.setAttribute('aria-disabled', String(busy));
    runButton.title = busy ? 'Ejecutando código' : 'Analizar y ejecutar código (Ctrl + Enter)';
    stopButton.setAttribute('aria-disabled', String(!busy));
    stopButton.title = busy ? 'Detener ejecución (Esc)' : 'No hay ejecución activa';
  }

  function codeChanged() {
    revision += 1;
    pending?.abort();
    pending = null;
    latestResultText = '';
    stopResultSpeech();
    setBusy(false);
    errorLines.clear();
    updateErrorCounter(0);
    document.querySelectorAll('.line-numbers .is-error').forEach((el) => el.classList.remove('is-error'));
    renderErrorHighlight();
    editor.removeAttribute('aria-invalid');
    editor.removeAttribute('aria-errormessage');
    updateNumbers();
    showMessage('Código modificado. Ejecutar o Control + Enter analiza y ejecuta el programa.');
  }

  function validResponse(data) {
    const positionsValid = (value) => value === null || (Number.isInteger(value) && value > 0);
    return data && ['unavailable', 'invalid_request', 'error', 'analyzed', 'completed', 'partial', 'lexical_error', 'syntactic_error', 'semantic_error', 'runtime_error', 'waiting_input', 'stopped'].includes(data.status)
      && typeof data.executed === 'boolean'
      && Array.isArray(data.results) && data.results.every((result) => typeof result === 'string')
      && (data.executed || data.results.length === 0)
      && Array.isArray(data.diagnostics) && data.diagnostics.every((diagnostic) => diagnostic
        && typeof diagnostic.message === 'string' && typeof diagnostic.code === 'string'
        && Object.hasOwn(stages, diagnostic.stage)
        && ['info', 'error'].includes(diagnostic.severity)
        && positionsValid(diagnostic.line) && positionsValid(diagnostic.column));
  }

  function consoleLine(text) {
    let block = output.querySelector('.result-row--success');
    if (!block) {
      block = document.createElement('div');
      block.className = 'result-row result-row--success';
      output.append(block);
    }
    const line = document.createElement('p');
    line.textContent = text;
    block.append(line);
  }

  function requestConsoleInput(input, signal) {
    return new Promise((resolve) => {
      if (signal.aborted) { resolve(null); return; }
      inputLabel.textContent = `Leer ${input.name} (${input.type})`;
      inputField.value = '';
      inputForm.hidden = false;
      terminalToggle.disabled = true;
      terminalToggle.title = 'Completa o cancela la entrada antes de minimizar la terminal';
      function finish(value) {
        inputForm.removeEventListener('submit', submit);
        inputField.removeEventListener('keydown', keydown);
        signal.removeEventListener('abort', cancel);
        inputForm.hidden = true;
        terminalToggle.disabled = false;
        terminalToggle.title = 'Minimizar terminal';
        inputField.value = '';
        resolve(value);
      }
      function submit(event) {
        event.preventDefault();
        if (inputField.value.length > maxCodeBytes) return;
        finish(inputField.value);
        editor.focus({ preventScroll: true });
      }
      function cancel() { finish(null); }
      function keydown(event) {
        if (event.isComposing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          stopButton.click();
          stopButton.focus();
        }
        if (event.key === 'Enter' && event.repeat) event.preventDefault();
      }
      inputForm.addEventListener('submit', submit);
      inputField.addEventListener('keydown', keydown);
      signal.addEventListener('abort', cancel, { once: true });
      inputField.focus();
      inputForm.scrollIntoView({ block: 'nearest' });
    });
  }

  function displayResponse(data, entries) {
    stopResultSpeech();
    const spokenParts = [];
    errorLines.clear();
    editor.removeAttribute('aria-invalid');
    editor.removeAttribute('aria-errormessage');
    output.replaceChildren();
      let errorCount = 0;
    for (const diagnostic of data.diagnostics) {
      const location = diagnostic.line === null ? ''
        : `, línea ${diagnostic.line}${diagnostic.column === null ? '' : `, columna ${diagnostic.column}`}`;
      const diagnosticText = `${stages[diagnostic.stage]}${location}: ${diagnostic.message}`;
      addMessage(diagnosticText, diagnostic.severity === 'error');
      spokenParts.push(diagnosticText);
      if (diagnostic.severity === 'error' && ['lexer', 'parser', 'semantic', 'runtime'].includes(diagnostic.stage)) {
        editor.setAttribute('aria-invalid', 'true');
        editor.setAttribute('aria-errormessage', 'terminal-output');
        if (diagnostic.line !== null) errorLines.add(diagnostic.line);
        errorCount += 1;
      }
    }
    updateErrorCounter(errorCount);
    renderErrorHighlight();
    for (let index = 0; index <= data.results.length; index += 1) {
      for (const entry of entries) {
        if (entry.after === index) {
          consoleLine(`> ${entry.value}`);
          spokenParts.push(`Dato ingresado: ${entry.value}`);
        }
      }
      if (index < data.results.length) {
        consoleLine(data.results[index]);
        spokenParts.push(data.results[index]);
      }
    }
    if (data.status === 'completed') {
      addMessage('Ejecución finalizada.');
      spokenParts.push('Ejecución finalizada.');
    }
    if (!output.children.length && data.status !== 'waiting_input') {
      const summary = data.executed ? 'Ejecución finalizada sin salidas.' : 'El programa no se ha ejecutado.';
      showMessage(summary);
      spokenParts.push(summary);
    }
    latestResultText = spokenParts.join('. ');
    updateNumbers();
  }

  async function sendCode() {
    if (pending) return;
    cancelDictation();
    latestResultText = '';
    stopResultSpeech();
    revealTerminal();
    const code = editor.value;
    if (!code.trim()) {
      showMessage('El editor está vacío. Escribe código antes de enviarlo.', true);
      editor.focus();
      return;
    }
    if (new TextEncoder().encode(code).length > maxCodeBytes) {
      showMessage('El código supera el límite de 64 KiB en UTF-8. Reduce su tamaño para enviarlo; no se ha borrado nada.', true);
      return;
    }
    if (!['http:', 'https:'].includes(location.protocol)) {
      showMessage('Abre http://127.0.0.1:3000 después de iniciar el backend para enviar código. Tu contenido permanece en el editor.', true);
      return;
    }
    const controller = new AbortController();
    pending = controller;
    const submittedRevision = revision;
    let timedOut = false;
    let timeout;
    const inputs = [];
    const entries = [];
    setBusy(true);
    showMessage('Analizando y ejecutando el programa…');

    try {
      while (true) {
        timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 8000);
        const response = await fetch('/api/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, inputs }),
          signal: controller.signal
        });
        const data = await response.json();
        clearTimeout(timeout);
        if (revision !== submittedRevision || pending !== controller) return;
        if (!validResponse(data) || (!response.ok && !data.diagnostics.length)) {
          throw new Error('Invalid response');
        }
        displayResponse(data, entries);
        if (data.status !== 'waiting_input') break;
        if (!data.input || data.input.index !== inputs.length || typeof data.input.name !== 'string'
          || !['ENTERO', 'REAL', 'TEXTO', 'CARACTER', 'BOOLEANO'].includes(data.input.type)) throw new Error('Invalid input request');
        const value = await requestConsoleInput(data.input, controller.signal);
        if (revision !== submittedRevision || pending !== controller || value === null) return;
        if (value.length > 65536) {
          addMessage('Entrada demasiado larga. Ejecución detenida; el código se conserva.', true);
          break;
        }
        inputs.push(value);
        entries.push({ after: data.results.length, value });
        consoleLine(`> ${value}`);
      }
    } catch {
      if (revision !== submittedRevision || pending !== controller) return;
      addMessage(timedOut
        ? 'El servidor no respondió en 8 segundos. Puedes volver a enviar; el código se conserva.'
        : 'No se pudo obtener una respuesta válida del backend. Comprueba el servidor local y vuelve a enviar; el código se conserva.', true);
    } finally {
      clearTimeout(timeout);
      if (pending === controller) {
        pending = null;
        setBusy(false);
      }
    }
  }

  function saveProgram() {
    let downloadUrl;
    const link = document.createElement('a');
    try {
      downloadUrl = URL.createObjectURL(new Blob([editor.value], { type: 'text/plain;charset=utf-8' }));
      link.href = downloadUrl;
      link.download = 'programa-nexia.txt';
      link.hidden = true;
      document.body.append(link);
      link.click();
    } catch {
      addMessage('No se pudo preparar la descarga. El código se conserva.', true);
    } finally {
      link.remove();
      if (downloadUrl) setTimeout(() => URL.revokeObjectURL(downloadUrl), 30000);
    }
  }
  saveButton.addEventListener('click', saveProgram);

  function updateDictationButton() {
    const active = Boolean(dictation);
    const label = active ? 'Detener dictado' : 'Dictar código';
    dictationLabel.textContent = label;
    dictationIcon.setAttribute('href', active ? '#icon-stop' : '#icon-microphone');
    dictateButton.title = label + ' (F8)';
  }

  function updateDictationStatus(message) {
    updateDictationButton();
    showScreenNotice(message);
  }

  function cancelDictation(message = 'Dictado detenido.') {
    if (!dictation) return;
    const { recognition } = dictation;
    dictation = null;
    recognition.abort();
    updateDictationStatus(message);
  }

  function dictationContext(codeBeforeCursor) {
    const line = codeBeforeCursor.slice(codeBeforeCursor.lastIndexOf('\n') + 1);
    let quote = '';
    for (const [sign] of line.matchAll(/\\.|\/\/|["']/gu)) {
      if (quote) {
        if (sign === quote) quote = '';
      } else if (sign === '//') {
        return { quote: '', comment: true };
      } else if (sign === '"' || sign === "'") {
        quote = sign;
      }
    }
    return { quote, comment: false };
  }

  function formatDictation(transcript, before, joinPrevious, holdLineBreak) {
    const context = dictationContext(before);
    let joinNext = joinPrevious
      || (!context.quote && !context.comment && /[(_.]$/u.test(before))
      || (context.quote && before.endsWith(context.quote));
    let text = '';
    let offset = 0;

    function append(part, joinLeft = false, joinRight = false) {
      if (!part) return;
      const previous = text || before;
      if (!joinLeft && !joinNext && previous && !/\s$/u.test(previous) && !/^[,.)]/u.test(part)) {
        text += ' ';
      }
      text += part;
      joinNext = joinRight;
    }

    for (const match of transcript.matchAll(dictationCommandPattern)) {
      const [, identifier, phrase, pending, sign] = match;
      if (pending) {
        if (!holdLineBreak || context.quote) continue;
        append(transcript.slice(offset, match.index).trim());
        return { text, joinNext, pending };
      }
      let token = identifier ?? (rawSigns.get(sign) ?? sign);
      let kind;
      if (phrase) {
        [, token, kind] = spokenCommands.find(([pattern]) => pattern.test(phrase));
      } else if (sign === '\r' || sign === '\n' || sign === '\r\n') {
        kind = 'line';
      } else if (sign === '//') {
        kind = 'comment';
      } else if (sign === '.') {
        const betweenDigits = /\d$/u.test(transcript.slice(0, match.index))
          && /^\d/u.test(transcript.slice(match.index + 1));
        kind = betweenDigits ? 'attached' : 'discard';
      } else if (sign === '(' || sign === ')' || sign === ',') {
        kind = sign === ',' ? 'comma' : sign === '(' ? 'open' : 'close';
      } else if (/^["'“”‘’]$/u.test(sign)) {
        token = /["“”]/u.test(sign) ? '"' : "'";
        kind = 'quote';
      }

      const closingQuote = token === context.quote && (kind === 'quote' || kind === 'closeQuote');
      if ((context.quote && !closingQuote) || (context.comment && kind !== 'line')) continue;
      append(transcript.slice(offset, match.index).trim());
      offset = match.index + match[0].length;

      if (closingQuote) {
        append(token, true);
        context.quote = '';
      } else if (kind === 'line') {
        append('\n', true, true);
        context.comment = false;
      } else if (kind === 'quote' || kind === 'openQuote' || kind === 'closeQuote') {
        append(token, kind === 'closeQuote', kind !== 'closeQuote');
        context.quote = token;
      } else if (kind !== 'discard' && (kind !== 'comma' || !/,[ \t]*$/u.test(text || before))) {
        append(token, ['close', 'attached', 'comma'].includes(kind), kind === 'open' || kind === 'attached');
        context.comment = kind === 'comment';
      }
    }

    let remainder = transcript.slice(offset).trim();
    if (!context.quote && !context.comment) remainder = remainder.replace(/[.!?]+$/u, '').trimEnd();
    append(remainder);
    return { text, joinNext };
  }

  function completeDictatedDeclarations(code) {
    return code.replace(
      /^([ \t]*Definir[ \t]+)([^\r\n]+?)[ \t,]+(?:Como[ \t,]+)?(ENTERO|REAL|TEXTO|CARACTER|BOOLEANO)(?:[ \t]*,+)?([ \t]*(?:\/\/[^\r\n]*)?)$/gimu,
      (line, opening, targets, type, suffix) => {
        const names = targets.trim().split(/[, \t]+/u).filter(Boolean);
        if (names.length >= 3 && /^y$/iu.test(names.at(-2))) names.splice(-2, 1);
        if (!names.length || names.some((name) => !/^[\p{L}_][\p{L}\p{M}\p{N}_]*$/u.test(name)
          || reservedIdentifiers.has(name.toUpperCase()))) return line;
        return opening + names.join(', ') + ' Como ' + type.toUpperCase() + suffix;
      }
    );
  }

  function replaceDictatedRange(start, end, text) {
    // La edición nativa conserva el historial de deshacer.
    if (document.activeElement === editor && typeof document.execCommand === 'function') {
      editor.setSelectionRange(start, end);
      if (document.execCommand(text ? 'insertText' : 'delete', false, text)) return;
    }
    editor.setRangeText(text, start, end, 'end');
    codeChanged();
  }

  function deleteByVoice(kind) {
    const { value, selectionStart, selectionEnd } = editor;
    let start = selectionStart;
    let end = selectionEnd;
    if (start === end) {
      const before = value.slice(0, start);
      if (kind === 'seleccion') {
        showScreenNotice('Selecciona texto para borrarlo.');
        return;
      }
      if (kind === 'linea') {
        start = before.lastIndexOf('\n') + 1;
        const nextLine = value.indexOf('\n', end);
        end = nextLine < 0 ? value.length : nextLine + 1;
        if (nextLine < 0 && start > 0) start -= 1;
      } else if (kind === 'palabra') {
        const word = before.match(/[\p{L}\p{M}\p{N}_]+[ \t]*$|[^\s][ \t]*$|[ \t]+$/u);
        start -= word?.[0].length ?? 0;
      } else {
        start -= before.match(/(?:\P{M}\p{M}*|\p{M}+)$/u)?.[0].length ?? 0;
      }
    }
    if (start === end) {
      showScreenNotice('No hay texto para borrar en esta posición.');
      return;
    }
    replaceDictatedRange(start, end, '');
    announceStatus('Texto borrado.');
  }

  function insertDictatedText(transcript, session, holdLineBreak = true) {
    const deletion = voiceDelete.exec(transcript.trim());
    if (deletion) {
      session.pending = undefined;
      session.joinNext = false;
      const kind = (deletion[1] ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      deleteByVoice(kind);
      return;
    }
    const { value, selectionStart: start, selectionEnd: end } = editor;
    const before = value.slice(0, start);
    const continues = session.revision === revision && session.start === start && session.end === end;
    const input = continues && session.pending ? session.pending + ' ' + transcript : transcript;
    const { text, joinNext, pending } = formatDictation(input, before, continues && session.joinNext, holdLineBreak);
    session.pending = pending;
    if (text) {
      const lineStart = before.lastIndexOf('\n') + 1;
      const edited = before.slice(lineStart) + text;
      const completed = completeDictatedDeclarations(edited);
      if (new TextEncoder().encode(value.slice(0, lineStart) + completed + value.slice(end)).length > maxCodeBytes) {
        cancelDictation('Dictado detenido. El programa no puede superar 64 KiB.');
        return;
      }
      if (edited === completed) replaceDictatedRange(start, end, text);
      else replaceDictatedRange(lineStart, end, completed);
    }
    session.revision = revision;
    session.start = editor.selectionStart;
    session.end = editor.selectionEnd;
    session.joinNext = joinNext;
  }

  function toggleDictation() {
    if (!dictationSupported) {
      updateDictationStatus('Este navegador no ofrece reconocimiento de voz.');
      return;
    }
    if (dictation) {
      if (!dictation.stopping) {
        dictation.stopping = true;
        dictation.recognition.stop();
      }
      return;
    }

    const recognition = new SpeechRecognition();
    const session = { recognition, nextResult: 0 };
    recognition.lang = 'es-MX';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onstart = () => {
      if (dictation === session && !session.stopping) {
        showScreenNotice('Dictado iniciado.');
      }
    };
    recognition.onresult = (event) => {
      for (let index = Math.max(event.resultIndex, session.nextResult);
        dictation === session && index < event.results.length; index += 1) {
        const result = event.results[index];
        if (!result.isFinal) break;
        session.nextResult = index + 1;
        insertDictatedText(result[0].transcript, session);
      }
    };
    recognition.onerror = (event) => {
      if (dictation !== session) return;
      dictation = null;
      const messages = {
        'not-allowed': 'Permite el acceso al micrófono en el navegador y vuelve a intentarlo.',
        'service-not-allowed': 'El navegador bloqueó el servicio de reconocimiento de voz.',
        'audio-capture': 'Comprueba que el micrófono esté conectado y disponible.',
        'network': 'No se pudo conectar con el servicio de voz. Comprueba tu conexión.',
        'no-speech': 'No se detectó voz. Puedes volver a iniciar el dictado.'
      };
      updateDictationStatus(messages[event.error] ?? 'El dictado se interrumpió. Puedes volver a iniciarlo.');
    };
    recognition.onend = () => {
      if (dictation !== session) return;
      if (session.pending) insertDictatedText('', session, false);
      if (dictation !== session) return;
      dictation = null;
      updateDictationStatus('Dictado detenido.');
    };
    dictation = session;
    stopResultSpeech();
    updateDictationButton();
    editor.focus();
    try {
      recognition.start();
    } catch {
      dictation = null;
      updateDictationStatus('No se pudo iniciar el micrófono. Comprueba los permisos y vuelve a intentarlo.');
    }
  }

  dictateButton.addEventListener('click', toggleDictation);
  editor.addEventListener('blur', (event) => {
    if (event.relatedTarget && event.relatedTarget !== dictateButton) cancelDictation();
  });
  function setReadingPercent(nextPercent) {
    if (!validReadingPercents.includes(nextPercent)) {
      showScreenNotice(readingPercent === validReadingPercents[0]
        ? 'Tamaño mínimo: 100 %.'
        : 'Tamaño máximo: 200 %.');
      return;
    }
    readingPercent = nextPercent;
    document.documentElement.style.setProperty('--reading-scale', readingPercent / 100);
    updateZoomControls();
    persistPreferences({ readingPercent });
    charWidth = 0;
    updateNumbers();
    renderErrorHighlight();
    const limit = readingPercent === validReadingPercents[0]
      ? ' Tamaño mínimo.'
      : readingPercent === validReadingPercents[validReadingPercents.length - 1]
        ? ' Tamaño máximo.'
        : '';
    showScreenNotice(`Tamaño del texto: ${readingPercent} %.${limit}`);
  }
  function decreaseText() {
    setReadingPercent(readingPercent - 25);
  }
  function increaseText() {
    setReadingPercent(readingPercent + 25);
  }
  decreaseButton.addEventListener('click', decreaseText);
  increaseButton.addEventListener('click', increaseText);
  saveButton.setAttribute('aria-disabled', 'false');
  openButton.setAttribute('aria-disabled', 'false');

  editor.addEventListener('input', codeChanged);
  editor.addEventListener('scroll', () => {
  numbers.style.transform = `translateY(-${editor.scrollTop}px)`;
  errorHighlight.style.transform = `translateY(-${editor.scrollTop}px)`;
  updateOverlays();
  });
  editor.addEventListener('click', highlightPosition);
  editor.addEventListener('keyup', highlightPosition);
  editor.addEventListener('select', highlightPosition);
  runButton.addEventListener('click', sendCode);
  function openProgram() {
    cancelDictation();
    fileInput.click();
  }
  openButton.addEventListener('click', openProgram);
  function stopProgram() {
    if (!pending) return;
    pending.abort();
    pending = null;
    setBusy(false);
    addMessage('Ejecución detenida. El código se conserva.');
  }
  stopButton.addEventListener('click', stopProgram);
  const shortcuts = new Map([
    ['control+enter', sendCode],
    ['meta+enter', sendCode],
    ['control+shift+enter', stopProgram],
    ['shift+meta+enter', stopProgram],
    ['control+s', saveProgram],
    ['meta+s', saveProgram],
    ['control+alt+o', openProgram],
    ['alt+-', decreaseText],
    ['alt+plus', increaseText],
    ['f2', toggleResultSpeech],
    ['f8', toggleDictation],
    ['control+alt+d', toggleDictation]
  ]);
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.getModifierState?.('AltGraph')) return;
    if (document.querySelector('.onboarding-dialog[open]')) return;
    const key = event.key.toLowerCase();
    const combination = [
      event.ctrlKey && 'control',
      event.altKey && 'alt',
      event.shiftKey && key !== '+' && 'shift',
      event.metaKey && 'meta',
      key === '+' ? 'plus' : key
    ].filter(Boolean).join('+');
    const action = combination === 'escape'
      ? (dictation ? cancelDictation : pending ? stopProgram : null)
      : shortcuts.get(combination);
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) return action();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const originalRevision = revision;
    try {
      if (!file.name.toLowerCase().endsWith('.txt') || file.size > maxCodeBytes) {
        showMessage('Selecciona un archivo .txt en UTF-8 de hasta 64 KiB. No se modificó el editor.', true);
        return;
      }
      const contents = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (revision !== originalRevision) {
        showMessage('El código cambió mientras se leía el archivo. Vuelve a abrirlo si deseas reemplazarlo.', true);
        return;
      }
      if (editor.value && !window.confirm('¿Reemplazar el código actual por el archivo? Guarda primero los cambios que quieras conservar.')) return;
      editor.value = contents;
      codeChanged();
      editor.setSelectionRange(0, 0);
      editor.scrollTop = 0;
      editor.scrollLeft = 0;
      updateNumbers();
      showMessage(`Archivo abierto: ${file.name}. No se ha analizado ni ejecutado. Control + Enter envía el código.`);
    } catch {
      showMessage('No se pudo abrir el archivo como texto UTF-8. El código anterior se conserva.', true);
    } finally {
      editor.focus();
    }
  });

  updateNumbers();
  setBusy(false);
})();
