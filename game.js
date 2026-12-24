// "Catch the bad row": opened from the pixel computer in Hobbies, and loaded only then.
{
  const NAMES = ['Nasi Lemak', 'Teh Tarik', 'Kaya Toast', 'Roti Canai', 'Batik Shirt', 'Kopi Peng'];
  const BAD = ['abc', '-5.00', 'N/A', 'free', '??'];
  const SECONDS = 20;
  const TUNE = [220, 330, 440, 330, 262, 392, 523, 392, 175, 262, 349, 262, 196, 294, 392, 294]; // Hz, looped
  const pick = list => list[Math.floor(Math.random() * list.length)];

  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="game" aria-labelledby="game-title">
      <h2 id="game-title">Catch the bad row</h2>
      <button class="close">Close</button>
      <div class="status"><p class="score"></p><button class="sound">Sound on</button></div>
      <div class="board"><div class="message" aria-live="polite"><p></p><button class="start"></button></div></div>
      <p class="database">Database</p>
    </dialog>`);
  const dialog = document.querySelector('#game');
  const [score, board, message, start, sound] = ['.score', '.board', '.message', '.start', '.sound'].map(s => dialog.querySelector(s));
  let rows = [], caught, slipped, blocked, time, nextRow, nextNote, note, last, frame;

  // Sounds are made in the browser, so there are no audio files to load
  let audio, soundOn = true;
  const beep = (from, to, length, type, volume, delay = 0) => {
    if (!soundOn || !audio) return;
    const at = audio.currentTime + delay, tone = audio.createOscillator(), gain = audio.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + length);
  };
  const sounds = {
    caught: () => { beep(660, 660, 0.08, 'square', 0.08); beep(990, 990, 0.14, 'square', 0.08, 0.08); },
    blocked: () => beep(150, 90, 0.25, 'sawtooth', 0.12),
    slipped: () => { beep(330, 330, 0.1, 'square', 0.08); beep(220, 220, 0.2, 'square', 0.08, 0.1); }, // caught, but falling
    end: () => [523, 659, 784, 1047].forEach((hz, i) => beep(hz, hz, 0.2, 'square', 0.07, 0.2 + i * 0.12)),
  };

  const showScore = () => {
    score.textContent = `${Math.ceil(Math.max(0, SECONDS - time))}s left. Caught ${caught}, missed ${slipped}, wrong ${blocked}`;
  };
  const showMessage = (text, label) => {
    message.firstElementChild.textContent = text;
    start.textContent = label;
    message.hidden = false;
    start.focus();
  };
  const clear = () => { cancelAnimationFrame(frame); rows.forEach(r => r.el.remove()); rows = []; };
  const remove = row => { row.el.remove(); rows = rows.filter(r => r !== row); };

  const addRow = () => {
    const lanes = board.clientWidth < 480 ? 2 : 3;
    const bad = Math.random() < 0.4;
    const el = document.createElement('button');
    const row = { el, bad, y: -50 };
    el.className = 'row';
    el.innerHTML = `<span>${pick(NAMES)}</span><span>${bad ? pick(BAD) : (5 + Math.random() * 90).toFixed(2)}</span>`;
    el.style.width = `calc(${100 / lanes}% - .5rem)`;
    el.style.left = `calc(${Math.floor(Math.random() * lanes) * 100 / lanes}% + .25rem)`;
    const hit = () => { if (row.missed || !rows.includes(row)) return; bad ? caught++ : blocked++; sounds[bad ? 'caught' : 'blocked'](); remove(row); showScore(); };
    el.onpointerdown = hit;
    el.onclick = hit; // keyboard
    board.append(el);
    rows.push(row);
  };

  const tick = now => {
    const step = Math.min((now - last) / 1000, 0.05); // a hidden tab pauses the game
    last = now;
    time += step;
    if (time >= SECONDS) {
      clear();
      showScore();
      sounds.end();
      const clean = !slipped && !blocked;
      return showMessage(`You caught ${caught} bad ${caught === 1 ? 'row' : 'rows'}. ${clean ? 'Clean import!' : `${slipped} slipped into the database, and you blocked ${blocked} good.`}`, 'Play again');
    }
    if (time >= nextRow) { addRow(); nextRow = time + 0.9 - 0.4 * time / SECONDS; }
    if (time >= nextNote) {
      const hz = TUNE[note++ % TUNE.length];
      beep(hz, hz, 0.16, 'triangle', 0.09);
      nextNote = time + 0.22 - 0.07 * time / SECONDS; // the music speeds up with the rows
    }
    for (const row of rows) {
      row.y += (110 + 90 * time / SECONDS) * step;
      row.el.style.transform = `translateY(${row.y}px)`;
      // A bad row counts as missed when it is half in the database, so the sound matches what you see
      if (row.bad && !row.missed && row.y > board.clientHeight - row.el.offsetHeight / 2) { row.missed = true; slipped++; sounds.slipped(); }
      if (row.y > board.clientHeight) remove(row);
    }
    showScore();
    frame = requestAnimationFrame(tick);
  };

  const reset = () => { clear(); caught = slipped = blocked = time = nextRow = nextNote = note = 0; showScore(); };
  sound.onclick = () => { soundOn = !soundOn; sound.textContent = `Sound ${soundOn ? 'on' : 'off'}`; };
  start.onclick = () => {
    // Browsers allow sound only after a click
    if (window.AudioContext) { audio ??= new AudioContext(); audio.resume(); }
    reset();
    message.hidden = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclose = clear;
  window.openGame = () => {
    reset();
    dialog.showModal();
    showMessage('Product rows are falling into the database. Tap the ones with a bad price, such as abc. Let the good ones through.', 'Start');
  };
  openGame();
}
