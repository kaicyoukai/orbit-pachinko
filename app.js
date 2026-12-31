'use strict';

// SCUELOAD prototype. Demo-only RNG; never use for real-money play.
const CONFIG = {
  startingBalls: 5000,
  costPerSpin: 12,
  normalHitDenominator: 199,
  stEntryRate: 0.5,
  // 従来のパチンコ風に7リーチ（＝確定大当たり＋ST確定）をレア化
  sevenHitRatioInNormal: 0.25, // 通常時大当たりのうち25%が7揃い（ST確定）
  sevenHitRatioInSt: 0.10,     // ST中大当たりのうち10%が7揃い
  stSpins: 100,
  stHitPerSpin: 1 - Math.pow(0.2, 1 / 100),
  jackpotBalls: 1500,
  stJackpotBalls: 1500,
  // ST中大当たりの出玉振り分け：6000発 3% / 3000発 10% / 1500発 87%
  stPayoutRates: {
    balls6000: 0.03,
    balls3000: 0.10
  },
  maxHold: 4,
  storageKey: 'scueload-prototype-v1',
  symbolBasePath: './',
  symbolExt: '.png',
  // 保留画像（GitHubのルートに同じファイル名で置くだけで反映されます）
  holdImages: {
    normal: './hold_normal.png',
    green: './hold_green.png',
    red: './hold_red.png',
    gold: './hold_gold.png'
  },
  // 保留変化の占有率
  // 大当たり時：金10% / 赤30% / 緑45% / 変化なし(ノーマル)15%
  holdRatesHit: {
    gold: 0.10,
    red: 0.30,
    green: 0.45,
    normal: 0.15
  },
  // ハズレ時：変化なし(ノーマル)99.166% / 緑0.682% / 赤0.152% / 金0%
  holdRatesMiss: {
    gold: 0.00,
    red: 0.00152,
    green: 0.00682,
    normal: 0.99166
  },
  // BGMリスト（GitHubのルートに同じファイル名で置くだけで再生されます）
  normalBgmList: [
    {
      name: 'Bratty Jackpot',
      src: './bgm_bratty_jackpot.mp3',
      unlockOnRush: false
    },
    {
      name: 'battle of ghost',
      src: './bgm_battle_of_ghost.mp3',
      unlockOnRush: false
    },
    {
      name: '好きすぎて滅！〜体育祭ver.(ぎんだ・はいねる)',
      src: './bgm_sukisugitemetsu.mp3',
      unlockOnRush: true
    },
    {
      name: 'アウトサイダー',
      src: './bgm_outsider.mp3',
      unlockOnRush: true
    }
  ],
  rushAutoBgmIndex: 2, // ST突入時に自動で切り替わる曲（好きすぎて滅！〜体育祭ver.(ぎんだ・はいねる)）
  bgmVolume: 0.35,
  // 7揃いリーチ後に再生する演出動画（GitHubのルートに同じファイル名で置くだけで再生されます）
  sevenReachVideoSrc: './seven_reach.mov',
  sevenReachCutinText: '7揃い確定演出!!',
  // 開発者用モード設定
  devPasscode: '7777',
  devSevenHoldDelay: 3 // 3保留後（現在の保留を消化したあと3つ目、または保留キューの3番目）に7揃いを発生
};

const SYMBOLS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const NON_SEVEN_SYMBOLS = ['1', '2', '3', '4', '5', '6', '8', '9'];
const $ = (id) => document.getElementById(id);

let state = loadState();
let busy = false;
let autoEnabled = false;
let autoLoopTimer = null;
// 保留キュー：各要素は { isHit, finalColor, currentColor }
let holdQueue = [];
let soundEnabled = false;
let audioContext = null;

// BGM解放・選択管理
let rushBgmUnlocked = Boolean(state.rushBgmUnlocked) || state.mode === 'st';
let selectedBgmIndex = sanitizeBgmIndex(state.selectedBgmIndex, rushBgmUnlocked);
let previousMode = state.mode;
let userOverrodeRushBgm = false;
const bgmAudio = new Audio();
bgmAudio.loop = true;
bgmAudio.preload = 'none';
bgmAudio.volume = CONFIG.bgmVolume;

function isTrackUnlocked(idx, unlockedFlag = rushBgmUnlocked) {
  const track = CONFIG.normalBgmList[idx];
  if (!track) return false;
  if (track.unlockOnRush && !unlockedFlag) return false;
  return true;
}

function sanitizeBgmIndex(idx, unlockedFlag = rushBgmUnlocked) {
  if (Number.isInteger(idx) && idx >= 0 && idx < CONFIG.normalBgmList.length && isTrackUnlocked(idx, unlockedFlag)) {
    return idx;
  }
  return 0;
}

function populateBgmSelect() {
  const select = $('bgmSelect');
  if (!select) return;
  select.innerHTML = '';
  CONFIG.normalBgmList.forEach((track, idx) => {
    const unlocked = isTrackUnlocked(idx);
    if (track.unlockOnRush && !unlocked) return; // 未解放のラッシュ曲は選択肢に出さない
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = track.name;
    select.appendChild(opt);
  });
}

function syncBgmSelect() {
  const select = $('bgmSelect');
  if (!select) return;
  populateBgmSelect();
  selectedBgmIndex = sanitizeBgmIndex(selectedBgmIndex);
  select.value = String(selectedBgmIndex);
}

function handleModeBgmTransition() {
  if (previousMode !== state.mode) {
    if (state.mode === 'st') {
      // ラッシュ（ST）突入時にBGM解放＆「好きすぎて滅！〜体育祭ver.(ぎんだ・はいねる)」へ自動切り替え
      rushBgmUnlocked = true;
      userOverrodeRushBgm = false;
      selectedBgmIndex = CONFIG.rushAutoBgmIndex;
      saveState();
    } else if (state.mode === 'normal' && selectedBgmIndex === CONFIG.rushAutoBgmIndex && !userOverrodeRushBgm) {
      // 通常へ戻ったら通常曲（Bratty Jackpot）へ戻す
      selectedBgmIndex = 0;
      saveState();
    }
    previousMode = state.mode;
  }
}

function updateBgm() {
  handleModeBgmTransition();
  syncBgmSelect();

  if (!soundEnabled) {
    bgmAudio.pause();
    return;
  }
  const track = CONFIG.normalBgmList[selectedBgmIndex] || CONFIG.normalBgmList[0];
  if (!track) return;
  const resolved = new URL(track.src, window.location.href).href;
  if (bgmAudio.src !== resolved) {
    bgmAudio.src = track.src;
  }
  bgmAudio.play().catch((err) => {
    console.warn('BGMを再生できません（ファイル未配置またはブラウザ制限）。', err);
  });
}

function rollFinalHoldColor(isHit) {
  const rates = isHit ? CONFIG.holdRatesHit : CONFIG.holdRatesMiss;
  const r = Math.random();
  if (r < rates.gold) return 'gold';
  if (r < rates.gold + rates.red) return 'red';
  if (r < rates.gold + rates.red + rates.green) return 'green';
  return 'normal';
}

function rollStJackpotPayout() {
  const r = Math.random();
  if (r < CONFIG.stPayoutRates.balls6000) return 6000;
  if (r < CONFIG.stPayoutRates.balls6000 + CONFIG.stPayoutRates.balls3000) return 3000;
  return CONFIG.stJackpotBalls;
}


let devModeUnlocked = false;
let devQueuedSevenIndex = -1; // holdQueue 内の予約インデックス（0始まり：2で3保留目）
let devPendingSevenAfterQueue = 0; // キューが空になったあとの追加待機カウント

function createHoldEntry(forceSevenHit = false) {
  const isHit = forceSevenHit ? true : hitRoll();
  const finalColor = forceSevenHit ? 'gold' : rollFinalHoldColor(isHit);
  return {
    isHit,
    finalColor,
    currentColor: finalColor,
    forceSevenHit: Boolean(forceSevenHit)
  };
}

function setDevStatus(text) {
  const el = $('devStatusText');
  if (el) el.textContent = text;
}

function reserveSevenInThreeHolds() {
  // 現在の保留を1つ目として数え、3保留目（インデックス2）を7揃い確定にする
  const targetIdx = CONFIG.devSevenHoldDelay - 1; // 2

  // 足りない分の保留を補充（通常時は玉消費なしで演出確認用として確保）
  while (holdQueue.length <= targetIdx) {
    holdQueue.push(createHoldEntry(false));
  }

  // 既存の予約があればクリア
  holdQueue.forEach((entry) => {
    entry.forceSevenHit = false;
  });

  holdQueue[targetIdx].isHit = true;
  holdQueue[targetIdx].forceSevenHit = true;
  holdQueue[targetIdx].finalColor = 'gold';
  holdQueue[targetIdx].currentColor = 'gold';
  devQueuedSevenIndex = targetIdx;
  devPendingSevenAfterQueue = 0;

  renderHoldLamps();
  setDevStatus(`予約完了：${CONFIG.devSevenHoldDelay}保留目で7揃い確定（保留ランプ金）`);
}

function ensureDevDock() {
  if ($('devDock')) return;

  const dock = document.createElement('div');
  dock.id = 'devDock';
  dock.className = 'dev-dock';
  dock.style.cssText = [
    'margin:14px auto 24px',
    'max-width:680px',
    'padding:10px 14px',
    'border-radius:12px',
    'border:1px solid rgba(255,255,255,0.16)',
    'background:rgba(12,16,28,0.88)',
    'color:#dbe4ff',
    'font-size:12px',
    'display:flex',
    'flex-wrap:wrap',
    'align-items:center',
    'gap:8px',
    'justify-content:space-between'
  ].join(';');

  dock.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <strong style="color:#ffd54f;">DEV</strong>
      <input
        id="devPasscodeInput"
        type="password"
        inputmode="numeric"
        placeholder="パスコードを入力"
        aria-label="開発者パスコード"
        style="width:140px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);background:#070a12;color:#fff;font-size:12px;"
      />
      <button
        id="devUnlockButton"
        type="button"
        style="padding:6px 12px;border-radius:8px;border:1px solid rgba(255,213,79,0.5);background:rgba(255,213,79,0.15);color:#ffd54f;font-weight:700;cursor:pointer;"
      >解除</button>
      <button
        id="devSeven3HoldButton"
        type="button"
        disabled
        style="padding:6px 12px;border-radius:8px;border:1px solid rgba(255,82,82,0.5);background:rgba(255,82,82,0.18);color:#ff8a80;font-weight:700;cursor:pointer;opacity:0.5;"
      >3保留後 7揃い予約</button>
    </div>
    <span id="devStatusText" style="color:#9fb0d8;">パスコード未入力（初期: 7777）</span>
  `;

  document.body.appendChild(dock);

  const unlockBtn = $('devUnlockButton');
  const inputEl = $('devPasscodeInput');
  const triggerBtn = $('devSeven3HoldButton');

  const tryUnlock = () => {
    const val = (inputEl?.value || '').trim();
    if (val === CONFIG.devPasscode) {
      devModeUnlocked = true;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.style.opacity = '1';
      }
      setDevStatus('開発者モード解除済み');
    } else {
      setDevStatus('パスコードが違います');
    }
  };

  unlockBtn?.addEventListener('click', tryUnlock);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryUnlock();
  });
  triggerBtn?.addEventListener('click', () => {
    if (!devModeUnlocked) return;
    reserveSevenInThreeHolds();
  });
}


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
    strip.style.setProperty('--spin-dur', `${0.26 + idx * 0.04}s`);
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
    strip.style.setProperty('--spin-dur', `${0.24 + idx * 0.04}s`);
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
    lastMessage: '',
    selectedBgmIndex: 0,
    rushBgmUnlocked: false
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return freshState();
    const mode = parsed.mode === 'st' ? 'st' : 'normal';
    const unlocked = Boolean(parsed.rushBgmUnlocked) || mode === 'st';
    const rawIdx = Number.isInteger(parsed.selectedBgmIndex) ? parsed.selectedBgmIndex : 0;
    const validIdx = sanitizeBgmIndex(rawIdx, unlocked);
    return {
      balls: Number.isFinite(parsed.balls) && parsed.balls >= 0 ? parsed.balls : CONFIG.startingBalls,
      totalSpins: Number.isFinite(parsed.totalSpins) && parsed.totalSpins >= 0 ? parsed.totalSpins : 0,
      jackpots: Number.isFinite(parsed.jackpots) && parsed.jackpots >= 0 ? parsed.jackpots : 0,
      mode,
      stRemaining: Number.isFinite(parsed.stRemaining) && parsed.stRemaining >= 0 ? parsed.stRemaining : 0,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
      lastMessage: '',
      selectedBgmIndex: validIdx,
      rushBgmUnlocked: unlocked
    };
  } catch (error) {
    console.warn('保存データを読み込めません。初期状態で起動します。', error);
    return freshState();
  }
}

function saveState() {
  try {
    state.selectedBgmIndex = selectedBgmIndex;
    state.rushBgmUnlocked = rushBgmUnlocked;
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
  }
  catch (error) { console.warn('このブラウザでは保存できません。ゲーム中のみデータが保持されます。', error); }
}

function formatNumber(n) { return Math.floor(n).toLocaleString('ja-JP'); }

function ensureHoldBar() {
  const lcd = document.querySelector('.cabinet-lcd');
  if (!lcd || $('holdBar')) return;
  const bar = document.createElement('div');
  bar.id = 'holdBar';
  bar.className = 'hold-bar';
  bar.innerHTML = `
    <span class="hold-label">保留</span>
    <div class="hold-lamps" id="holdLamps"></div>
  `;
  lcd.appendChild(bar);
}

function createHoldLampElement(entry, isReading) {
  const lamp = document.createElement('i');
  if (!entry) {
    lamp.className = 'hold-lamp empty';
    return lamp;
  }
  const color = entry.currentColor || entry.finalColor || 'normal';
  lamp.className = `hold-lamp active color-${color}${isReading ? ' reading' : ''}`;

  const src = CONFIG.holdImages[color] || CONFIG.holdImages.normal;
  const img = document.createElement('img');
  img.src = src;
  img.alt = `保留(${color})`;
  img.className = 'hold-lamp-img';
  img.loading = 'eager';
  img.decoding = 'async';
  img.addEventListener('error', () => {
    const dot = document.createElement('span');
    dot.className = 'hold-lamp-dot';
    img.replaceWith(dot);
  }, { once: true });

  lamp.appendChild(img);
  return lamp;
}

function renderHoldLamps() {
  ensureHoldBar();
  const container = $('holdLamps');
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < CONFIG.maxHold; i += 1) {
    const entry = holdQueue[i] || null;
    container.appendChild(createHoldLampElement(entry, i === 0 && busy && !!entry));
  }
}

function render() {
  $('balls').textContent = formatNumber(state.balls);
  $('totalSpins').textContent = formatNumber(state.totalSpins);
  $('jackpots').textContent = formatNumber(state.jackpots);
  $('stateText').textContent = state.mode === 'st' ? `ST ${state.stRemaining}回` : '通常';
  $('modePill').textContent = state.mode === 'st' ? `ST 残り${state.stRemaining}回` : '通常時';
  $('heroMessage').textContent = '';
  $('spinButton').disabled = busy || (state.mode === 'normal' && state.balls < CONFIG.costPerSpin && holdQueue.length === 0);
  $('spinButton').querySelector('small').textContent =
    state.mode === 'st' ? 'ST中・玉消費なし' : `${CONFIG.costPerSpin}玉消費 / 1回転（約${Math.floor(250 / CONFIG.costPerSpin)}回/250玉）`;
  $('history').innerHTML = '';
  if (!state.history.length) {
    const li = document.createElement('li'); li.className = 'empty-history'; li.textContent = 'まだ大当たりはありません'; $('history').appendChild(li);
  } else {
    state.history.forEach((item) => { const li = document.createElement('li'); li.textContent = item; $('history').appendChild(li); });
  }
  renderHoldLamps();
  updateBgm();
}

function randomSymbol(list = SYMBOLS) {
  return list[Math.floor(Math.random() * list.length)];
}

function setHero(kicker, title, message, flash = false) {
  $('heroKicker').textContent = kicker;
  $('heroTitle').innerHTML = title;
  $('heroMessage').textContent = message;
  state.lastMessage = message;
  $('hero').classList.toggle('flash', flash);
}

function ensureAudio() {
  if (!soundEnabled) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playTone(freq = 440, duration = 0.12, type = 'sine', gainPeak = 0.07) {
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (error) { console.warn('音声を再生できません。', error); }
}

function addHistory(text) { state.history.unshift(`${new Date().toLocaleTimeString('ja-JP')}　${text}`); state.history = state.history.slice(0, 20); }
function hitRoll() {
  if (state.mode === 'st') return Math.random() < CONFIG.stHitPerSpin;
  return Math.random() < 1 / CONFIG.normalHitDenominator;
}

function enqueueHold() {
  if (holdQueue.length >= CONFIG.maxHold) return false;
  if (state.mode === 'normal') {
    if (state.balls < CONFIG.costPerSpin) return false;
    state.balls -= CONFIG.costPerSpin;
  }
  holdQueue.push(createHoldEntry());
  renderHoldLamps();
  return true;
}

function fillHoldFromAuto() {
  while (holdQueue.length < CONFIG.maxHold) {
    if (!enqueueHold()) break;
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
      if (holdQueue.length > 0 || state.mode === 'st') {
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

let sevenVideoWasPlayingBgm = false;

function ensureSevenReachOverlay() {
  const lcd = document.querySelector('.cabinet-lcd') || document.body;
  let overlay = $('sevenReachOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'sevenReachOverlay';
    overlay.className = 'seven-reach-overlay hidden';
    overlay.style.cssText = [
      'position:absolute',
      'inset:0',
      'z-index:40',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'background:rgba(4,6,14,0.92)',
      'overflow:hidden'
    ].join(';');

    const cutin = document.createElement('div');
    cutin.id = 'sevenReachCutin';
    cutin.textContent = CONFIG.sevenReachCutinText;
    cutin.style.cssText = [
      'position:relative',
      'z-index:2',
      'padding:10px 28px',
      'border:2px solid #ffd54f',
      'border-radius:999px',
      'background:linear-gradient(90deg,rgba(180,20,40,0.92),rgba(255,193,7,0.92),rgba(180,20,40,0.92))',
      'color:#fff',
      'font-weight:900',
      'font-size:clamp(18px,3.2vw,30px)',
      'letter-spacing:0.12em',
      'text-shadow:0 2px 10px rgba(0,0,0,0.85)',
      'box-shadow:0 0 28px rgba(255,213,79,0.75)',
      'margin-bottom:10px'
    ].join(';');

    const video = document.createElement('video');
    video.id = 'sevenReachVideo';
    video.playsInline = true;
    video.preload = 'auto';
    video.style.cssText = [
      'width:100%',
      'height:100%',
      'max-height:100%',
      'object-fit:contain',
      'background:#000'
    ].join(';');

    const skipBtn = document.createElement('button');
    skipBtn.id = 'sevenReachSkipBtn';
    skipBtn.type = 'button';
    skipBtn.textContent = 'SKIP';
    skipBtn.style.cssText = [
      'position:absolute',
      'top:10px',
      'right:12px',
      'z-index:3',
      'padding:5px 12px',
      'border-radius:999px',
      'border:1px solid rgba(255,255,255,0.45)',
      'background:rgba(0,0,0,0.65)',
      'color:#fff',
      'font-size:12px',
      'cursor:pointer'
    ].join(';');

    overlay.appendChild(cutin);
    overlay.appendChild(video);
    overlay.appendChild(skipBtn);
    lcd.appendChild(overlay);
  }
  return overlay;
}

async function playSevenReachVideo() {
  const overlay = ensureSevenReachOverlay();
  const video = $('sevenReachVideo');
  const skipBtn = $('sevenReachSkipBtn');
  if (!video) return;

  // 動画の音入り再生を優先するため、再生中はBGMを一時停止
  sevenVideoWasPlayingBgm = !bgmAudio.paused;
  if (sevenVideoWasPlayingBgm) {
    bgmAudio.pause();
  }

  overlay.classList.remove('hidden');
  overlay.style.display = 'flex';

  video.src = CONFIG.sevenReachVideoSrc;
  video.muted = !soundEnabled;
  video.currentTime = 0;

  // 事前カットイン演出（図柄を揃える前のワンクッション）
  setHero('SUPER CHANCE', '7揃い演出発生!!', '', true);
  await wait(850);

  await new Promise((resolve) => {
    let finished = false;
    const cleanup = () => {
      if (finished) return;
      finished = true;
      video.removeEventListener('ended', onDone);
      video.removeEventListener('error', onError);
      if (skipBtn) skipBtn.removeEventListener('click', onDone);
      clearTimeout(fallbackTimer);
      video.pause();
      overlay.classList.add('hidden');
      overlay.style.display = 'none';
      if (sevenVideoWasPlayingBgm && soundEnabled) {
        bgmAudio.play().catch(() => {});
      }
      resolve();
    };
    const onDone = () => cleanup();
    const onError = () => {
      console.warn('7揃い動画を再生できません（ファイル未配置または非対応形式）。', video.error);
      cleanup();
    };
    const fallbackTimer = setTimeout(cleanup, 25000);

    video.addEventListener('ended', onDone, { once: true });
    video.addEventListener('error', onError, { once: true });
    if (skipBtn) skipBtn.addEventListener('click', onDone, { once: true });

    video.play().catch(() => {
      // 音声あり自動再生がブロックされた場合は無音フォールバックで再試行
      video.muted = true;
      video.play().catch(onError);
    });
  });
}


function jackpot(hitSym = '7', skipStaticReels = false) {
  state.jackpots += 1;
  const enteredFromNormal = state.mode === 'normal';
  const payout = enteredFromNormal ? CONFIG.jackpotBalls : rollStJackpotPayout();
  state.balls += payout;

  if (enteredFromNormal) {
    // 7揃いは確定でST突入、それ以外の図柄は通常ST突入率で抽選
    const entersSt = hitSym === '7' ? true : (Math.random() < CONFIG.stEntryRate);
    if (entersSt) {
      state.mode = 'st';
      state.stRemaining = CONFIG.stSpins;
      rushBgmUnlocked = true;
    }
  } else {
    state.stRemaining = CONFIG.stSpins;
  }

  let bonusLabel = '';
  if (!enteredFromNormal && payout === 6000) bonusLabel = '6000発！';
  else if (!enteredFromNormal && payout === 3000) bonusLabel = '3000発！';

  const message = enteredFromNormal
    ? (state.mode === 'st'
        ? (hitSym === '7' ? '7揃い大当たり！ ST確定突入！' : '初当たり！ ST突入！')
        : '初当たり！ 通常に戻ります')
    : (hitSym === '7'
        ? `ST中 7揃い大当たり！ ${bonusLabel} ST継続！`.replace('  ', ' ')
        : `ST中大当たり！ ${bonusLabel} ST継続！`.replace('  ', ' '));

  const heroTitle = !enteredFromNormal && payout >= 3000
    ? `${formatNumber(payout)}発大当たり！`
    : (hitSym === '7' ? '7揃い大当たり！' : '大当たり！');

  addHistory(`${message} / +${formatNumber(payout)}玉`);
  setHero('JACKPOT', heroTitle, '', true);
  $('spinStatus').textContent = 'JACKPOT';
  if (!skipStaticReels) {
    setReelsStatic([hitSym, hitSym, hitSym]);
  }
}

async function spin(fromAuto = false) {
  if (busy) {
    if (!fromAuto && holdQueue.length < CONFIG.maxHold) {
      if (enqueueHold()) {
        saveState();
        render();
      }
    }
    return;
  }

  let currentHold = null;

  if (state.mode === 'normal') {
    if (holdQueue.length > 0) {
      currentHold = holdQueue[0];
    } else if (state.balls >= CONFIG.costPerSpin) {
      state.balls -= CONFIG.costPerSpin;
      currentHold = createHoldEntry();
      holdQueue.unshift(currentHold);
    } else {
      setHero('NO BALLS', '', '');
      stopAuto();
      render();
      return;
    }
  } else {
    state.stRemaining -= 1;
    currentHold = holdQueue.length > 0 ? holdQueue[0] : createHoldEntry();
    if (holdQueue.length === 0) holdQueue.unshift(currentHold);
  }

  busy = true;
  state.totalSpins += 1;

  const isHit = currentHold.isHit;

  // 大当たり時のみ低確率で7リーチ（＝確定7揃い＋ST確定）を抽選
  // ハズレ時は7リーチを絶対に発生させない
  const isSevenHit = Boolean(currentHold.forceSevenHit) || (isHit && (
    state.mode === 'st'
      ? Math.random() < CONFIG.sevenHitRatioInSt
      : Math.random() < CONFIG.sevenHitRatioInNormal
  ));

  $('spinStatus').textContent = 'SPINNING';
  setHero('NOW LOADING', '', '');
  startAllReelsSpin();
  render();

  await wait(fromAuto ? 520 : 750);

  // 左停止
  let leftSym;
  if (isSevenHit) {
    leftSym = '7';
  } else if (isHit) {
    leftSym = randomSymbol(NON_SEVEN_SYMBOLS);
  } else {
    leftSym = randomSymbol(SYMBOLS);
  }
  setReelValue(0, leftSym);
  await wait(fromAuto ? 280 : 400);

  // 右停止
  let isReach;
  let rightSym;
  if (isHit) {
    isReach = true;
    rightSym = leftSym;
  } else {
    const canNormalReach = leftSym !== '7' && Math.random() < (state.mode === 'st' ? 0.24 : 0.16);
    isReach = canNormalReach;
    if (isReach) {
      rightSym = leftSym;
    } else {
      const otherList = SYMBOLS.filter((s) => s !== leftSym);
      rightSym = randomSymbol(otherList);
    }
  }
  setReelValue(2, rightSym);

  if (isReach) {
    setReelReach(0, true);
    setReelReach(2, true);
    setHero(leftSym === '7' ? 'SUPER CHANCE' : 'CHANCE', leftSym === '7' ? '7リーチ！' : 'リーチ！', '');
    $('spinStatus').textContent = 'REACH';
    await wait(fromAuto ? 640 : 980);
    if (isHit && leftSym === '7') {
      await playSevenReachVideo();
    }
  } else {
    await wait(fromAuto ? 260 : 360);
  }

  // 中央停止
  if (isHit) {
    jackpot(leftSym, leftSym === '7');
  } else {
    let centerSym = randomSymbol(SYMBOLS);
    if (isReach && centerSym === leftSym) {
      centerSym = SYMBOLS[(SYMBOLS.indexOf(leftSym) + 1) % SYMBOLS.length];
    }
    setReelValue(1, centerSym);
    setReelReach(0, false);
    setReelReach(2, false);
    setHero('NORMAL', '', '');
    $('spinStatus').textContent = 'MISS';

    if (state.mode === 'st' && state.stRemaining <= 0) {
      state.mode = 'normal';
      state.stRemaining = 0;
      setHero('ST END', 'ST終了', '');
    }
  }

  if (holdQueue.length > 0) holdQueue.shift();

  $('hero').classList.remove('flash');
  busy = false;
  if (autoEnabled) fillHoldFromAuto();
  saveState();
  render();

  if (!autoEnabled && holdQueue.length > 0) {
    setTimeout(() => {
      if (!busy && holdQueue.length > 0) spin(false);
    }, 320);
  } else if (autoEnabled && state.mode === 'normal' && state.balls < CONFIG.costPerSpin && holdQueue.length === 0) {
    stopAuto();
  }
}

$('spinButton').addEventListener('click', () => spin(false));
$('autoButton').addEventListener('click', startAuto);
$('soundButton').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  $('soundButton').textContent = soundEnabled ? '🔊 音 ON' : '🔇 音 OFF';
  $('soundButton').setAttribute('aria-pressed', String(soundEnabled));
  updateBgm();
});
const bgmSelectEl = $('bgmSelect');
if (bgmSelectEl) {
  bgmSelectEl.addEventListener('change', (e) => {
    const idx = Number(e.target.value);
    if (Number.isInteger(idx) && idx >= 0 && idx < CONFIG.normalBgmList.length && isTrackUnlocked(idx)) {
      selectedBgmIndex = idx;
      if (state.mode === 'st') userOverrodeRushBgm = true;
      saveState();
      updateBgm();
    }
  });
}
$('resetButton').addEventListener('click', () => {
  const ok = window.confirm('持ち玉・回転数・大当たり履歴を初期化します。よろしいですか？');
  if (!ok) return;
  stopAuto();
  holdQueue = [];
  state = freshState();
  rushBgmUnlocked = false;
  selectedBgmIndex = 0;
  previousMode = 'normal';
  userOverrodeRushBgm = false;
  saveState();
  setReelsStatic(['1', '7', '9']);
  setHero('THE JOURNEY BEGINS', '', '');
  $('spinStatus').textContent = 'READY';
  render();
});
window.addEventListener('beforeunload', saveState);
populateBgmSelect();
buildReelStrips();
ensureDevDock();
setReelsStatic(['1', '7', '9']);
render();