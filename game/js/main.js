// Boot and the one loop: fixed 1/60 s steps, input read every frame, the
// renderer paints what is there. Screens: title, intro, fight, round-end,
// winner, paused. Modes: 1P vs CPU, 2P local versus, CPU demo (AI vs AI).
//
// ?seed=N fixes the match RNG. ?shot=play|title|special|ko (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRng } from './rng.js';
import { createAudio } from './audio.js';
import { createInput, ACT_CONFIRM, ACT_CANCEL, ACT_MODE1, ACT_MODE2, ACT_MODE3, ACT_MUTE } from './input.js';
import { createMatch, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './match.js';
import { createRenderer, SCREEN_TITLE, SCREEN_INTRO, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_WINNER, SCREEN_PAUSED } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const MODE_1P = '1p';
const MODE_2P = '2p';
const MODE_DEMO = 'demo';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;
const modeParam = params.get('mode');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const match = createMatch(seed, audio);
const renderer = createRenderer(canvas);
// Debug/test handle: lets a play-test read match state (phase, hp, stats).
window.__scrap = { match, seed };

function announce(msg) { status.textContent = msg; }

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, { showControls: name === 'title' });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let mode = MODE_1P;
  let showControls = true;
  let accumulator = 0;
  let last = performance.now();
  let modeY = 330; // highlight row on the title menu

  function startMatch(nextMode) {
    mode = nextMode;
    match.resetMatch();
    screen = SCREEN_INTRO;
    audio.unlock();
    announce(`Round 1. ${mode === MODE_2P ? 'Two players.' : mode === MODE_DEMO ? 'CPU demo.' : 'You are Bolt versus the CPU.'}`);
  }

  function titleButtons() {
    return [
      { label: '1p', y: 330, mode: MODE_1P },
      { label: '2p', y: 390, mode: MODE_2P },
      { label: 'demo', y: 450, mode: MODE_DEMO },
    ];
  }

  function handleTitle(actions) {
    const m = input.mouse();
    if (actions & ACT_MODE1) { startMatch(MODE_1P); return; }
    if (actions & ACT_MODE2) { startMatch(MODE_2P); return; }
    if (actions & ACT_MODE3) { startMatch(MODE_DEMO); return; }
    if (actions & ACT_CONFIRM) {
      if (m.clicked) {
        for (const b of titleButtons()) {
          if (Math.abs(m.y - b.y) < 26 && Math.abs(m.x - 640) < 240) { startMatch(b.mode); return; }
        }
      }
      startMatch(MODE_1P);
      return;
    }
    // Keyboard menu navigation: W/S or arrows move the highlight.
    const p1 = input.pad1();
    if (p1.up || input.pad2().up) modeY = Math.max(330, modeY - 60);
    if (p1.down || input.pad2().down) modeY = Math.min(450, modeY + 60);
  }

  function padsForMode() {
    if (mode === MODE_2P) return { p1: input.pad1(), p2: input.pad2() };
    if (mode === MODE_DEMO) return { p1: match.ai1.pad(match.f1, match.f2), p2: match.ai2.pad(match.f2, match.f1) };
    return { p1: input.pad1(), p2: match.ai2.pad(match.f2, match.f1) };
  }

  function stepGame() {
    if (screen === SCREEN_INTRO || screen === SCREEN_PLAY || screen === SCREEN_ROUND_END) {
      const ev = match.step(padsForMode());
      if (match.phase === PHASE_MATCH_END) screen = SCREEN_WINNER;
      else if (match.phase === PHASE_ROUND_END) screen = SCREEN_ROUND_END;
      else if (match.phase === PHASE_INTRO) screen = SCREEN_INTRO;
      else screen = SCREEN_PLAY;
      if (ev === 'match') announce(`${match.f1.roundsWon >= 2 ? 'Bolt' : 'Spark'} wins the match!`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACT_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACT_CANCEL) {
      if (screen === SCREEN_PLAY || screen === SCREEN_INTRO) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
      else if (screen === SCREEN_WINNER) { screen = SCREEN_TITLE; match.resetMatch(); announce('Title screen.'); }
    }
    if (screen === SCREEN_TITLE) {
      match.tick += 1;
      handleTitle(actions);
    } else if (screen === SCREEN_PAUSED) {
      if (actions & ACT_CONFIRM) { screen = SCREEN_PLAY; announce('Playing.'); }
    } else if (screen === SCREEN_WINNER) {
      if (actions & ACT_CONFIRM) startMatch(mode);
    } else {
      while (accumulator >= STEP && (screen === SCREEN_INTRO || screen === SCREEN_PLAY || screen === SCREEN_ROUND_END)) {
        stepGame();
        accumulator -= STEP;
      }
      if (screen !== SCREEN_INTRO && screen !== SCREEN_PLAY && screen !== SCREEN_ROUND_END) accumulator = 0;
    }
    renderer.draw(match, screen, { modeY, showControls: screen === SCREEN_TITLE });
    input.endFrame();
  }

  // Toggle the controls overlay with C.
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyC') showControls = !showControls;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  if (modeParam === '2p') mode = MODE_2P;
  else if (modeParam === 'demo') mode = MODE_DEMO;
  announce('Scrap Brawl. Press 1, 2 or 3 to choose a mode, Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
