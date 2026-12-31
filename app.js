'use strict';

// SCUELOAD prototype. Demo-only RNG; never use for real-money play.
const CONFIG = {
  startingBalls: 5000,
  costPerSpin: 12,
  normalHitDenominator: 199,
  stEntryRate: 0.5,
  stSpins: 100,
  // 1 - (1-p)^100 ~= 80%; this is an illustrative design value.
  stHitPerSpin: 1 - Math.pow(0.2, 1 / 100),
  jackpotBalls: 1500,
  stJackpotBalls: 1500,
  maxHold: 4,
  storageKey: 'scueload-prototype-v1',
  // GitHubのルート（または ./symbols/ に置くなら './symbols/1.png' に変更）
  symbolBasePath: './',
  symbolExt: '.png'
};

const SYMBOLS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const $ = (id) => document.getElementById(id);

let state = loadState();
let busy = false;
let autoEnabled = false;
let autoLoopTimer = null;
let holdCount = 0;
let soundEnabled = false;
let audioContext = null;

function symbolSrc(sym) {
  return `${CONFIG.symbolBasePath}${sym}${CONFIG.symbolExt}`;
}

function createSymbolElement(sym, extraClass = '') {
  const img = document.createElement('img');
  img.src = symbolSrc(sym);
  img.alt = `図柄${sym}`;
  img.className = `reel-img ${extraClass}`.trim();
  img.loading = 'eager';
  img.decoding = 'async';
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    span.className = 'symbol-fallback';
    span.textContent = sym;
    img.replaceWith(span);
  }, { once: true });
  return img;
}

function buildReelStrips() {
  const reels = document.querySelectorAll('.reel');
  reels.forEach((reel, idx) => {
    reel.innerHTML = '';
    const strip = document.createElement('div');
    strip.className = 'reel-strip';
    strip.style.setProperty('--spin-dur', `${0.28 + idx * 0.05}s`);

    // 縦ループ用に2セット並べる（CSSの translateY(-50%) でシームレス回転）
    const loopSymbols = [...SYMBOLS, ...SYMBOLS];
    loopSymbols.forEach((sym) => {
      const item = document.createElement('div');
      item.className = 'reel-item';
      item.appendChild(createSymbolElement(sym));
      strip.appendChild(item);
    });

    reel.appendChild(strip);
  });
}

function setReelSpinning(reelIndex, spinning) {
  const reel = document.querySelectorAll('.reel')[reelIndex];
  if (!reel) return;
  reel.classList.toggle('spinning', spinning);
}

function setReelReach(reelIndex, reach) {
  const reel = document.querySelectorAll('.reel')[reelIndex];
  if (!reel) return;
  reel.classList.toggle('reach', reach);
}

function setReelValue(reelIndex, sym) {
  const reel = document.querySelectorAll('.reel')[reelIndex];
  if (!reel) return;
  reel.classList.remove('spinning');
  const strip = reel.querySelector('.reel-strip');
  if (!strip) return;
  strip.style.transform = 'translateY(0%)';
  strip.innerHTML = '';
  const item = document.createElement('div');
  item.className = 'reel-item';
  item.appendChild(createSymbolElement(sym));
  strip.appendChild(item);
}

function setReelsStatic(values) {
  values.forEach((sym, i) => {
    setReelReach(i, false);
    setReelValue(i, sym);
  });
}

function startAllReelsSpin() {
  const reels = document.querySelectorAll('.reel');
  reels.forEach((reel, idx) => {
    reel.classList.remove('reach');
    reel.innerHTML = '';
    const strip = document.createElement('div');
    strip.className = 'reel-strip';
    strip.style.setProperty('--spin-dur', `${0.26 + idx * 0.04}s`);
    const rotated = [...SYMBOLS.slice(idx), ...SYMBOLS.slice(0, idx)];
    const loopSymbols = [...rotated, ...rotated];
    loopSymbols.forEach((sym) => {
      const item = document.createElement('div');
      item.className = 'reel-item';
      item.appendChild(createSymbolElement(sym));
      strip.appendChild(item);
    });
    reel.appendChild(strip);
    reel.classList.add('spinning');
  });
}

function freshState() {
  return {
    balls: CONFIG.startingBalls,
    totalSpins: 0,
    jackpots: 0,
    mode: 'normal',
    stRemaining: 0,
    history: [],
    lastMessage: ''
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return freshState();
    return {
      balls: Number.isFinite(parsed.balls) && parsed.balls >= 0 ? parsed.balls : CONFIG.startingBalls,
      totalSpins: Number.isFinite(parsed.totalSpins) && parsed.totalSpins >= 0 ? parsed.totalSpins : 0,
      jackpots: Number.isFinite(parsed.jackpots) && parsed.jackpots >= 0 ? parsed.jackpots : 0,
      mode: parsed.mode === 'st' ? 'st' : 'normal',
      stRemaining: Number.isFinite(parsed.stRemaining) && parsed.stRemaining >= 0 ? parsed.stRemaining : 0,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
      lastMessage: ''
    };
  } catch (error) {
    console.warn('保存データを読み込めません。初期状態で起動します。', error);
    return freshState();
  }
}

function saveState() {
  try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); }
  catch (error) { console.warn('このブラウザでは保存できません。ゲーム中のみデータが保持されます。', error); }
}

function formatNumber(n) { return Math.floor(n).toLocaleString('ja-JP'); }

function ensureHoldBar() {
  const frame = document.querySelector('.reel-frame');
  if (!frame || $('holdBar')) return;
  const bar = document.createElement('div');
  bar.id = 'holdBar';
  bar.className = 'hold-bar';
  bar.innerHTML = `
    <span class="hold-label">保留（AUTO入賞）</span>
    <div class="hold-lamps" id="holdLamps">
      ${Array.from({ length: CONFIG.maxHold }, (_, i) => `<i class="hold-lamp" data-idx="${i}"></i>`).join('')}
    </div>
  `;
  const bottom = frame.querySelector('.reel-bottom');
  if (bottom) frame.insertBefore(bar, bottom);
  else frame.appendChild(bar);
}

function renderHoldLamps() {
  ensureHoldBar();
  document.querySelectorAll('#holdLamps .hold-lamp').forEach((lamp, idx) => {
    lamp.classList.toggle('active', idx < holdCount);
    lamp.classList.toggle('reading', idx === 0 && busy);
  });
}

function render() {
  $('balls').textContent = formatNumber(state.balls);
  $('totalSpins').textContent = formatNumber(state.totalSpins);
  $('jackpots').textContent = formatNumber(state.jackpots);
  $('stateText').textContent = state.mode === 'st' ? `ST ${state.stRemaining}回` : '通常';
  $('modePill').textContent = state.mode === 'st' ? `ST 残り${state.stRemaining}回` : '通常時';
  $('heroMessage').textContent = '';
  $('spinButton').disabled = busy || (state.mode === 'normal' && state.balls < CONFIG.costPerSpin && holdCount === 0);
  $('spinButton').querySelector('small').textContent =
    state.mode === 'st' ? 'ST中・玉消費なし' : `${CONFIG.costPerSpin}玉消費 / 1回転（約${Math.floor(250 / CONFIG.costPerSpin)}回/250玉）`;
  $('resultText').textContent = state.mode === 'st' ? `ST 残り ${state.stRemaining} 回` : `保留 ${holdCount}/${CONFIG.maxHold}`;
  $('history').innerHTML = '';
  if (!state.history.length) {
    const li = document.createElement('li'); li.className = 'empty-history'; li.textContent = 'まだ大当たりはありません'; $('history').appendChild(li);
  } else {
    state.history.forEach((item) => { const li = document.createElement('li'); li.textContent = item; $('history').appendChild(li); });
  }
  renderHoldLamps();
}

function randomSymbol() { return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]; }

function setHero(kicker, title, message, flash = false) {
  $('heroKicker').textContent = kicker;
  $('heroTitle').innerHTML = title;
  $('heroMessage').textContent = message;
  state.lastMessage = message;
  $('hero').classList.toggle('flash', flash);
}

function playTone(freq = 440, duration = 0.12, type = 'sine') {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext = audioContext || new AudioCtx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const osc = audioContext.createOscillator(); const gain = audioContext.createGain();
    osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(0.06, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + duration);
  } catch (error) { console.warn('音声を再生できません。', error); }
}

function addHistory(text) { state.history.unshift(`${new Date().toLocaleTimeString('ja-JP')}　${text}`); state.history = state.history.slice(0, 20); }
function hitRoll() {
  if (state.mode === 'st') return Math.random() < CONFIG.stHitPerSpin;
  return Math.random() < 1 / CONFIG.normalHitDenominator;
}

function fillHoldFromAuto() {
  while (holdCount < CONFIG.maxHold) {
    if (state.mode === 'normal' && state.balls < CONFIG.costPerSpin) break;
    if (state.mode === 'normal') state.balls -= CONFIG.costPerSpin;
    holdCount += 1;
    playTone(580 + holdCount * 50, 0.05, 'sine');
  }
}

function stopAuto() {
  autoEnabled = false;
  if (autoLoopTimer) clearTimeout(autoLoopTimer);
  autoLoopTimer = null;
  $('autoButton').classList.remove('active');
  $('autoButton').textContent = 'オート OFF';
  render();
}

function scheduleAuto() {
  if (!autoEnabled || autoLoopTimer) return;
  autoLoopTimer = setTimeout(async () => {
    autoLoopTimer = null;
    if (!autoEnabled) return;
    if (!busy) {
      fillHoldFromAuto();
      if (holdCount > 0 || state.mode === 'st') {
        await spin(true);
      } else if (state.balls < CONFIG.costPerSpin) {
        stopAuto();
        return;
      }
    }
    scheduleAuto();
  }, 420);
}

function startAuto() {
  if (autoEnabled) { stopAuto(); return; }
  autoEnabled = true;
  $('autoButton').classList.add('active');
  $('autoButton').textContent = 'オート ON';
  fillHoldFromAuto();
  render();
  if (!busy) spin(true);
  scheduleAuto();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function jackpot(hitSym = '7') {
  state.jackpots += 1;
  const payout = state.mode === 'st' ? CONFIG.stJackpotBalls : CONFIG.jackpotBalls;
  state.balls += payout;
  const enteredFromNormal = state.mode === 'normal';
  if (enteredFromNormal) {
    const entersSt = Math.random() < CONFIG.stEntryRate;
    if (entersSt) { state.mode = 'st'; state.stRemaining = CONFIG.stSpins; }
  } else {
    state.stRemaining = CONFIG.stSpins;
  }
  const message = enteredFromNormal
    ? (state.mode === 'st' ? '初当たり！ ST突入！' : '初当たり！ 通常に戻ります')
    : 'ST中大当たり！ ST継続！';
  addHistory(`${message} / +${formatNumber(payout)}玉`);
  setHero('JACKPOT', '大当たり！', '', true);
  $('spinStatus').textContent = 'JACKPOT';
  setReelsStatic([hitSym, hitSym, hitSym]);
  playTone(660, .2, 'triangle');
  setTimeout(() => playTone(880, .3, 'triangle'), 150);
}

async function spin(fromAuto = false) {
  if (busy) return;
  if (state.mode === 'normal') {
    if (holdCount > 0) {
      holdCount -= 1;
    } else if (state.balls >= CONFIG.costPerSpin) {
      state.balls -= CONFIG.costPerSpin;
    } else {
      setHero('NO BALLS', '', '');
      stopAuto();
      render();
      return;
    }
  } else {
    state.stRemaining -= 1;
  }

  busy = true;
  state.totalSpins += 1;
  const isHit = hitRoll();
  $('spinStatus').textContent = 'SPINNING';
  setHero('NOW LOADING', '', '');
  startAllReelsSpin();
  playTone(220, .07, 'square');
  render();

  const baseWait = fromAuto ? 520 : 750;
  await wait(baseWait);

  // 左停止
  const leftSym = isHit ? '7' : randomSymbol();
  setReelValue(0, leftSym);
  playTone(360, .06, 'sine');
  await wait(fromAuto ? 260 : 380);

  // 右停止
  const isReach = isHit || Math.random() < (state.mode === 'st' ? .28 : .18);
  const rightSym = isReach ? leftSym : randomSymbol();
  setReelValue(2, rightSym);
  playTone(420, .06, 'sine');

  if (isReach) {
    setReelReach(0, true);
    setReelReach(2, true);
    setHero('CHANCE', 'リーチ！', '');
    $('spinStatus').textContent = 'REACH';
    playTone(540, .16, 'sawtooth');
    await wait(fromAuto ? 620 : 950);
  } else {
    await wait(fromAuto ? 240 : 340);
  }

  // 中央停止
  if (isHit) {
    jackpot(leftSym);
  } else {
    let centerSym = randomSymbol();
    if (isReach && centerSym === leftSym) {
      centerSym = SYMBOLS[(SYMBOLS.indexOf(leftSym) + 1) % SYMBOLS.length];
    }
    setReelValue(1, centerSym);
    setReelReach(0, false);
    setReelReach(2, false);
    setHero('NORMAL', '', '');
    $('spinStatus').textContent = 'MISS';
    playTone(300, .08, 'sine');

    if (state.mode === 'st' && state.stRemaining <= 0) {
      state.mode = 'normal';
      state.stRemaining = 0;
      setHero('ST END', 'ST終了', '');
    }
  }

  $('hero').classList.remove('flash');
  busy = false;
  if (autoEnabled) fillHoldFromAuto();
  saveState();
  render();
  if (autoEnabled && state.mode === 'normal' && state.balls < CONFIG.costPerSpin && holdCount === 0) {
    stopAuto();
  }
}

$('spinButton').addEventListener('click', () => spin(false));
$('autoButton').addEventListener('click', startAuto);
$('soundButton').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  $('soundButton').textContent = soundEnabled ? '🔊 音 ON' : '🔇 音 OFF';
  $('soundButton').setAttribute('aria-pressed', String(soundEnabled));
  playTone(440, .1);
});
$('resetButton').addEventListener('click', () => {
  const ok = window.confirm('持ち玉・回転数・大当たり履歴を初期化します。よろしいですか？');
  if (!ok) return;
  stopAuto();
  holdCount = 0;
  state = freshState();
  saveState();
  setReelsStatic(['1', '7', '9']);
  setHero('THE JOURNEY BEGINS', '', '');
  $('spinStatus').textContent = 'READY';
  render();
});
window.addEventListener('beforeunload', saveState);
buildReelStrips();
setReelsStatic(['1', '7', '9']);
render();