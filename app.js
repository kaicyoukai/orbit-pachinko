'use strict';

// ORBIT PACHINKO prototype. Demo-only RNG; never use for real-money play.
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
  storageKey: 'orbit-pachinko-prototype-v2'
};
const SYMBOLS = ['7', '★', '✦', '♛', '◆', '☾', '♥'];
const $ = (id) => document.getElementById(id);
let state = loadState();
let busy = false;
let autoEnabled = false;
let autoLoopTimer = null;
let holdCount = 0;
let soundEnabled = false;
let audioContext = null;

function freshState() {
  return {
    balls: CONFIG.startingBalls,
    totalSpins: 0,
    jackpots: 0,
    mode: 'normal',
    stRemaining: 0,
    history: [],
    lastMessage: 'STARTまたはオートでゲーム開始'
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
      lastMessage: typeof parsed.lastMessage === 'string' ? parsed.lastMessage : 'STARTまたはオートでゲーム開始'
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
  $('heroMessage').textContent = state.lastMessage;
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
function setReels(values, spinning = false, reach = false) {
  document.querySelectorAll('.reel').forEach((reel, i) => {
    reel.classList.toggle('spinning', spinning);
    reel.classList.toggle('reach', reach && i === 1);
    reel.querySelector('.symbol').textContent = values[i] || randomSymbol();
  });
}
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
  }, 260);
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

function jackpot() {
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
  setHero('JACKPOT', '大当たり！', message, true);
  $('spinStatus').textContent = 'JACKPOT';
  setReels(['7', '7', '7'], false, false);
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
      setHero('NO BALLS', '玉が足りません', 'データ初期化で初期玉に戻せます');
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
  setHero('NOW LOADING', '図柄変動中…', state.mode === 'st' ? 'ST中のチャンス！' : 'オート入賞消化中');
  setReels([randomSymbol(), randomSymbol(), randomSymbol()], true, false);
  playTone(220, .07, 'square');
  render();

  await new Promise(resolve => setTimeout(resolve, fromAuto ? 450 : 650));

  if (isHit) {
    jackpot();
  } else {
    const nearMiss = Math.random() < (state.mode === 'st' ? .24 : .14);
    if (nearMiss) {
      const sym = randomSymbol();
      setReels([sym, randomSymbol(), sym], false, true);
      setHero('CHANCE', 'リーチ！', '中央図柄に注目！');
      $('spinStatus').textContent = 'REACH';
      playTone(520, .14, 'sawtooth');
      await new Promise(resolve => setTimeout(resolve, 260));
      setReels([sym, randomSymbol(), sym], false, false);
    } else {
      setReels([randomSymbol(), randomSymbol(), randomSymbol()], false, false);
      setHero('NORMAL', '星屑が流れる…', '次のチャンスを待とう');
      $('spinStatus').textContent = 'MISS';
    }
    if (state.mode === 'st' && state.stRemaining <= 0) {
      state.mode = 'normal';
      state.stRemaining = 0;
      setHero('ST END', 'ST終了', '通常時に戻りました');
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
  setReels(['7', '★', '7']);
  setHero('THE JOURNEY BEGINS', '星のかけらを<br>集めよう', 'STARTまたはオートでゲーム開始');
  $('spinStatus').textContent = 'READY';
  render();
});
window.addEventListener('beforeunload', saveState);
render();
