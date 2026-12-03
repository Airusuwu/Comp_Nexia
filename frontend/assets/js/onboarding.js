(() => {
  const SHOW_INTRO = true;
  const ARRIVAL_MS = 4900;
  const OPENING_MS = 3000;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const byId = (id) => document.getElementById(id);
  const shell = document.querySelector('.app-shell');
  const editor = byId('code-editor');
  const terminal = byId('terminal-panel');
  const welcome = byId('welcome-dialog');
  const welcomeCard = byId('welcome-card');
  const enter = byId('welcome-enter');
  const learn = byId('welcome-tour');
  const tour = byId('tour-dialog');
  const highlight = tour.querySelector('.tour-highlight');
  const card = tour.querySelector('.tour-card');
  const reading = card.querySelector('.tour-card-reading');
  const stepLabel = byId('tour-step');
  const title = byId('tour-title');
  const description = byId('tour-description');
  const dots = [...tour.querySelectorAll('.tour-dots li')];
  const mute = byId('tour-mute');
  const speaking = byId('tour-speaking');
  const previous = byId('tour-previous');
  const next = byId('tour-next');
  const synthesis = window.speechSynthesis;
  const Utterance = window.SpeechSynthesisUtterance;
  const speechSupported = typeof synthesis?.speak === 'function' && typeof Utterance === 'function';
  const steps = [
    { target: '#execution-actions', title: 'Ejecución',
      text: 'Ejecutar programa pone a prueba tu código. Detener programa cancela la ejecución. Usa Control más Enter para ejecutar o Escape para detener.' },
    { target: '#audio-actions', title: 'Audio',
      text: 'Escuchar resultado lee en voz alta los resultados y errores. Dictar código escribe lo que dices en el editor. Sus atajos son F dos y F ocho.' },
    { target: '#view-actions', title: 'Vista',
      text: 'Reduce o aumenta el tamaño del texto. En Tema, arriba en la cabecera, puedes elegir Clásico o Blanco y negro para ajustar el contraste.' },
    { target: '#file-actions', title: 'Archivo',
      text: 'Abrir archivo carga un programa de texto. Guardar descarga el código que tienes en el editor para que puedas recuperarlo después.' },
    { target: '.editor', title: 'Editor de código',
      text: 'Aquí escribes el programa. Los números a la izquierda te ayudan a localizar cada línea. La franja señala la línea donde está el cursor.' },
    { target: '#terminal-panel', title: 'Terminal',
      text: 'Aquí aparecen los resultados y los errores. Si una instrucción Leer solicita un dato, escríbelo en la terminal y pulsa Enter para enviarlo.' }
  ];

  let introTimer;
  let openingTutorial = false;
  let codeCopy;
  let step = 0;
  let target;
  let layoutFrame = 0;
  let terminalOpenedForTour = false;
  let voiceEnabled = speechSupported;
  let narration = null;

  if (!speechSupported) {
    byId('welcome-tour-description').textContent = 'Guía paso a paso';
    byId('tour-audio').hidden = true;
  }

  function trapTab(dialog, event) {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:enabled, [tabindex="0"]')]
      .filter((control) => !control.closest('[hidden], [inert]'));
    const edge = event.shiftKey ? controls[0] : controls.at(-1);
    if (!controls.includes(document.activeElement) || document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
    }
  }

  function showQuestion() {
    clearTimeout(introTimer);
    welcome.dataset.phase = 'ready';
    welcomeCard.hidden = false;
    welcome.setAttribute('aria-labelledby', 'welcome-title');
    welcome.setAttribute('aria-describedby', 'welcome-description');
    enter.focus();
  }

  function animateEditor() {
    shell.querySelectorAll('.action-card').forEach((button, index) => {
      button.style.setProperty('--intro-order', index);
    });
    codeCopy = document.createElement('div');
    codeCopy.className = 'code-input intro-code-copy';
    codeCopy.setAttribute('aria-hidden', 'true');
    editor.value.split('\n').slice(0, 12).forEach((line, index) => {
      const piece = document.createElement('span');
      piece.textContent = line || ' ';
      piece.style.setProperty('--intro-order', index);
      codeCopy.append(piece);
    });
    editor.after(codeCopy);
    shell.classList.add('intro-reveal');
  }

  function finishOpening() {
    clearTimeout(introTimer);
    shell.classList.remove('intro-reveal');
    shell.querySelectorAll('.action-card').forEach((button) => button.style.removeProperty('--intro-order'));
    codeCopy?.remove();
    welcome.close();
    welcome.remove();
    if (openingTutorial) {
      shell.classList.add('tour-in-progress');
      tour.showModal();
      showStep(0);
    } else {
      editor.focus();
    }
  }

  function openApp(withTutorial) {
    if (welcome.dataset.phase !== 'ready') return;
    openingTutorial = withTutorial;
    (withTutorial ? learn : enter).classList.add('welcome-choice--selected');
    welcome.dataset.phase = 'leaving';
    if (!SHOW_INTRO || reducedMotion.matches) {
      finishOpening();
      return;
    }
    welcomeCard.inert = true;
    animateEditor();
    introTimer = window.setTimeout(finishOpening, OPENING_MS);
  }

  function setTutorialTerminal(visible) {
    document.dispatchEvent(new CustomEvent('nexia:tutorial-terminal', { detail: visible }));
  }

  function restoreTerminal() {
    if (!terminalOpenedForTour) return;
    terminalOpenedForTour = false;
    setTutorialTerminal(false);
  }

  function stopNarration() {
    if (narration) {
      narration = null;
      synthesis.cancel();
    }
    speaking.hidden = true;
  }

  function narrate() {
    stopNarration();
    if (!voiceEnabled) return;
    const current = steps[step];
    const utterance = new Utterance(current.title + '. ' + current.text);
    const voices = synthesis.getVoices?.() ?? [];
    const voice = voices.find(({ lang }) => /^es[-_]mx$/i.test(lang))
      ?? voices.find(({ lang }) => /^es[-_]es$/i.test(lang))
      ?? voices.find(({ lang }) => /^es(?:[-_]|$)/i.test(lang));
    utterance.lang = voice?.lang ?? 'es-MX';
    if (voice) utterance.voice = voice;
    utterance.rate = 0.9;
    utterance.onstart = () => {
      if (narration !== utterance) return;
      speaking.hidden = false;
      scheduleLayout();
    };
    utterance.onend = utterance.onerror = () => {
      if (narration !== utterance) return;
      narration = null;
      speaking.hidden = true;
      scheduleLayout();
    };
    narration = utterance;
    try {
      synthesis.speak(utterance);
    } catch {
      utterance.onerror();
    }
  }

  function highlightTarget(viewportWidth, viewportHeight) {
    const rect = target.getBoundingClientRect();
    const scroller = target.closest('.main-stage, .side-panel--actions');
    const bounds = scroller && getComputedStyle(scroller).overflowY === 'auto'
      ? scroller.getBoundingClientRect()
      : { left: 0, top: 0, right: viewportWidth, bottom: viewportHeight };
    return {
      left: Math.max(0, rect.left, bounds.left),
      top: Math.max(0, rect.top, bounds.top),
      right: Math.min(viewportWidth, rect.right, bounds.right),
      bottom: Math.min(viewportHeight, rect.bottom, bounds.bottom)
    };
  }

  function placeTourCard() {
    if (!tour.open || !target) return;
    const { clientWidth: width, clientHeight: height } = tour;
    const { left, top, right, bottom } = highlightTarget(width, height);
    const gap = 27;
    const margin = 16;
    const preferLeft = target.matches('.editor, .terminal');
    const preferredSpace = preferLeft ? left - gap - margin : width - right - gap - margin;
    card.style.removeProperty('width');
    if (preferredSpace >= 272 && preferredSpace < card.offsetWidth) {
      card.style.width = Math.floor(preferredSpace) + 'px';
    }
    const cardWidth = card.offsetWidth;
    const cardHeight = card.offsetHeight;
    reading.tabIndex = reading.scrollHeight > reading.clientHeight ? 0 : -1;
    const clamp = (number, min, max) => Math.max(min, Math.min(number, max));
    const centerX = (left + right) / 2;
    const centerY = (top + bottom) / 2;
    const centeredX = clamp(centerX - cardWidth / 2, margin, width - cardWidth - margin);
    const centeredY = clamp(centerY - cardHeight / 2, margin, height - cardHeight - margin);
    const leftOf = { x: left - gap - cardWidth, y: centeredY, arrow: 'right', fits: left >= margin + gap + cardWidth };
    const rightOf = { x: right + gap, y: centeredY, arrow: 'left', fits: right + gap + cardWidth <= width - margin };
    const above = { x: centeredX, y: top - gap - cardHeight, arrow: 'down', fits: top >= margin + gap + cardHeight };
    const below = { x: centeredX, y: bottom + gap, arrow: 'up', fits: bottom + gap + cardHeight <= height - margin };
    const sides = preferLeft ? [leftOf, rightOf] : [rightOf, leftOf];
    const placement = [...sides, below, above].find(({ fits }) => fits);
    const position = placement ?? { x: centeredX, y: Math.max(margin, height - cardHeight - margin), arrow: 'up' };
    const visibleBottom = placement ? bottom : Math.min(bottom, position.y - gap);
    const yAxis = position.arrow === 'left' || position.arrow === 'right';
    const offset = yAxis
      ? clamp(centerY - position.y, 20, cardHeight - 20)
      : clamp(centerX - position.x, 20, cardWidth - 20);
    card.style.left = position.x + 'px';
    card.style.top = position.y + 'px';
    card.style.setProperty('--tour-arrow-offset', offset + 'px');
    card.dataset.arrow = position.arrow;
    highlight.style.left = left + 'px';
    highlight.style.top = top + 'px';
    highlight.style.width = Math.max(0, right - left) + 'px';
    highlight.style.height = Math.max(0, visibleBottom - top) + 'px';
  }

  function scheduleLayout() {
    if (!tour.open || layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      placeTourCard();
    });
  }

  function showStep(index) {
    if (index < 0 || index >= steps.length) return;
    step = index;
    const current = steps[index];
    if (current.target === '#terminal-panel' && terminal.hidden) {
      terminalOpenedForTour = true;
      setTutorialTerminal(true);
    } else if (current.target !== '#terminal-panel') {
      restoreTerminal();
    }
    const point = document.querySelector(current.target);
    target = point.closest('.action-group') ?? point;
    stepLabel.textContent = 'Paso ' + (index + 1) + ' de ' + steps.length;
    title.textContent = current.title;
    description.textContent = current.text;
    dots.forEach((dot, position) => dot.classList.toggle('done', position <= index));
    previous.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? '¡Empezar!' : 'Siguiente';
    reading.scrollTop = 0;
    card.style.removeProperty('width');
    shell.style.setProperty('--tour-scroll-space', (card.offsetHeight + 48) + 'px');
    target.scrollIntoView({ block: window.innerWidth < 850 ? 'start' : 'nearest', inline: 'nearest', behavior: 'instant' });
    placeTourCard();
    next.focus({ preventScroll: true });
    narrate();
  }

  function closeTour() {
    stopNarration();
    restoreTerminal();
    tour.close();
    shell.classList.remove('tour-in-progress');
    shell.style.removeProperty('--tour-scroll-space');
    editor.focus();
  }

  function advance() {
    if (step === steps.length - 1) closeTour();
    else showStep(step + 1);
  }

  enter.addEventListener('click', () => openApp(false));
  learn.addEventListener('click', () => openApp(true));
  welcome.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      openApp(false);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (welcome.dataset.phase === 'ready') (event.key === 'ArrowLeft' ? enter : learn).focus();
    } else {
      trapTab(welcome, event);
    }
  });
  welcome.addEventListener('cancel', (event) => {
    event.preventDefault();
    openApp(false);
  });

  previous.addEventListener('click', () => showStep(step - 1));
  next.addEventListener('click', advance);
  mute.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    mute.textContent = voiceEnabled ? 'Silenciar voz' : 'Activar voz';
    narrate();
    scheduleLayout();
  });
  tour.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      closeTour();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (event.repeat) return;
      if (event.key === 'ArrowLeft') showStep(step - 1);
      else advance();
    } else {
      trapTab(tour, event);
    }
  });
  tour.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTour();
  });

  window.addEventListener('resize', scheduleLayout);
  document.addEventListener('scroll', scheduleLayout, { capture: true, passive: true });
  document.fonts?.ready.then(scheduleLayout);
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches || !welcome.open) return;
    if (welcome.dataset.phase === 'arrival') showQuestion();
    else if (welcome.dataset.phase === 'leaving') finishOpening();
  });

  welcome.dataset.phase = 'arrival';
  welcome.showModal();
  if (!SHOW_INTRO || reducedMotion.matches) showQuestion();
  else {
    welcome.querySelector('.welcome-content').focus();
    introTimer = window.setTimeout(showQuestion, ARRIVAL_MS);
  }
})();
