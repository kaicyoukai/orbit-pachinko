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
  ltSpins: 138, // LT突入時の回転数
  stHitPerSpin: 1 - Math.pow(0.2, 1 / 100),
  ltHitPerSpin: 1 - Math.pow(0.09, 1 / 100), // LT継続率91%
  jackpotBalls: 1500,
  sevenJackpotBalls: 3000, // 7揃いは確定で3000発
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
    gold: './hold_gold.png',
    hachigurui: './hold_hachigurui.png' // LT専用カスタム「ハチグルイ」時の特殊保留画像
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
    },
    {
      name: '少女レイ〜はち・あじしおver〜',
      src: './bgm_shojorei.mp3',
      unlockOnLt: true,
      bgVideoSrc: './bgm_shojorei.mp4'
    }
  ],
  rushAutoBgmIndex: 2, // ST突入時に自動で切り替わる曲（好きすぎて滅！〜体育祭ver.(ぎんだ・はいねる)）
  ltAutoBgmIndex: 4,   // LT突入時に自動で切り替わる曲（少女レイ〜はち・あじしおver〜）
  bgmVolume: 0.35,
  // 7揃いリーチ後に再生する演出動画（GitHubのルートに同じファイル名で置くだけで再生されます）
  sevenReachVideoSrc: './seven_reach.mp4',
  // レバーを引いた後に再生する演出動画
  leverPullSuccessVideoSrc: './seven_reach_lever_pull.mp4',
  // ST突入時に再生する1:1動画（GitHubのルートに同じファイル名で置くだけで反映されます）
  stEntryVideoSrc: './st_entry.mp4',
  stEntryAudioSrc: '', // 別音声MP3を使う場合のみファイル名を指定（空なら動画音声を再生）
  stEntryAudioVolume: 1.0,
  // LT突入直前に再生する演出動画（GitHubのルートに同じファイル名で置くだけで反映されます）
  ltEntryVideoSrc: './lt_entry.mp4',
  ltEntryAudioSrc: '', // 別音声MP3を使う場合のみファイル名を指定（空なら動画音声を再生）
  ltEntryAudioVolume: 1.0,
  // レバーを引いた後動画用の別音声（MP3再生成功時は動画側をミュートし、失敗時のみ動画音声へフォールバック）
  leverPullAudioSrc: './seven_reach_lever_pull_audio.mp3',
  leverPullAudioVolume: 1.0,
  // 残り何秒からレバーを引けるか
  leverPromptRemainingSec: 4.0,
  leverPromptText: 'レバーを引け！',
  // 昇格演出用の別音声（MP3再生成功時は動画側をミュートし、失敗時のみ動画音声へフォールバック）
  sevenReachAudioSrc: './seven_reach_audio.mp3',
  sevenReachAudioVolume: 1.0,
  // 赤保留・金保留入賞時の先バレ音声（MP3）
  redHoldAudioSrc: './red_hold_audio.mp3',
  goldHoldAudioSrc: './gold_hold_audio.mp3',
  holdAlertAudioVolume: 0.22,
  // ハチグルイカスタム時の当たり確定入賞SE（MP3）
  hachiguruiHitAudioSrc: './hachigurui_hit_audio.mp3',
  hachiguruiHitAudioVolume: 0.72,
  // 動画外SEの音量倍率（レバー・ボタンの actionSoundVolume 以外へ適用）
  seVolumeScale: 0.35,
  // ボタン押下・レバー操作時の共通効果音（GitHubのルートに同じファイル名で置くだけで反映されます）
  actionSoundSrc: './action_sound.mp3',
  actionSoundVolume: 1.0,
  // 筐体・ボタン・レバー画像（GitHubのルートに同じファイル名で置くだけで反映されます）
  cabinetImageSrc: './cabinet.png',
  cabinetButtonImageSrc: './cabinet_button.png',
  cabinetLeverImageSrc: './cabinet_lever.png',
  sevenReachCutinText: '7揃い確定演出!!',
  // 開発者用モード設定
  devPasscode: '1432',
  devSevenHoldDelay: 3, // 3保留後に7揃いを発生
  slowAutoIntervalMs: 950, // ゆっくりオートの回転間隔(ms)
  normalAutoIntervalMs: 140, // 通常オートの回転間隔(ms)
  slowHoldIntervalMs: 1750, // ゆっくりオートの1保留入賞間隔(ms)
  normalHoldIntervalMs: 420, // 通常オートの1保留入賞間隔(ms)：3つ目まで1つずつテンポよく埋まる
  stHoldIntervalMs: 160, // ST中の1保留入賞間隔(ms)：常時4つ埋まるテンポ
  normalHitPromoteToSevenRate: 0.05 // 通常図柄揃い後に7揃いへ昇格する確率（5%）
};

const SYMBOLS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const NON_SEVEN_SYMBOLS = ['1', '2', '3', '4', '5', '6', '8', '9'];
const $ = (id) => document.getElementById(id);

let state = loadState();
let busy = false;
let autoMode = 'off'; // 'off' | 'normal' | 'slow'
let autoEnabled = false;
let autoLoopTimer = null;
let holdFillTimer = null;
// 保留キュー：各要素は { isHit, finalColor, currentColor }
let holdQueue = [];
let soundEnabled = false;
let audioContext = null;

// BGM解放・選択管理
let rushBgmUnlocked = Boolean(state.rushBgmUnlocked) || state.mode === 'st';
let selectedBgmIndex = sanitizeBgmIndex(state.selectedBgmIndex, rushBgmUnlocked);
let previousMode = state.mode;
let userOverrodeRushBgm = false;
let currentBgmVolume = Number.isFinite(state.bgmVolume) ? state.bgmVolume : CONFIG.bgmVolume;
let isSevenReachVideoActive = false;

const bgmAudio = new Audio();
bgmAudio.loop = true;
bgmAudio.preload = 'none';
bgmAudio.volume = currentBgmVolume;

function isTrackUnlocked(idx, unlockedFlag = rushBgmUnlocked, ltUnlockedFlag = Boolean(state && state.ltUnlocked)) {
  const track = CONFIG.normalBgmList[idx];
  if (!track) return false;
  if (track.unlockOnLt && !ltUnlockedFlag) return false;
  if (track.unlockOnRush && !unlockedFlag) return false;
  return true;
}

function sanitizeBgmIndex(idx, unlockedFlag = rushBgmUnlocked, ltUnlockedFlag = Boolean(state && state.ltUnlocked)) {
  if (Number.isInteger(idx) && idx >= 0 && idx < CONFIG.normalBgmList.length && isTrackUnlocked(idx, unlockedFlag, ltUnlockedFlag)) {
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
    if ((track.unlockOnRush || track.unlockOnLt) && !unlocked) return; // 未解放のラッシュ／LT曲は選択肢に出さない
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

function ensureStCustomControl() {
  if ($('stCustomControl')) return $('stCustomControl');
  const lcd = document.querySelector('.cabinet-lcd');
  if (!lcd) return null;

  const wrap = document.createElement('div');
  wrap.id = 'stCustomControl';
  wrap.className = 'st-custom-control';
  wrap.style.cssText = [
    'position:absolute',
    'left:auto',
    'right:2%',
    'bottom:30%',
    'z-index:16',
    'display:none',
    'align-items:center',
    'gap:4px',
    'padding:4px 8px',
    'border-radius:999px',
    'background:rgba(18,24,48,0.82)',
    'border:1px solid rgba(255,213,79,0.55)',
    'color:#ffe082',
    'font-size:11px',
    'white-space:nowrap',
    'transform:scale(0.62)',
    'transform-origin:right bottom'
  ].join(';');

  const label = document.createElement('span');
  label.textContent = 'カスタム';
  label.style.cssText = 'font-weight:700;';

  const select = document.createElement('select');
  select.id = 'stCustomSelect';
  select.setAttribute('aria-label', 'STカスタム選択');
  select.style.cssText = 'background:#0d1324;color:#fff;border:1px solid rgba(255,213,79,0.45);border-radius:6px;padding:2px 6px;font-size:11px;cursor:pointer;';

  select.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === 'opush' || val === 'zensoku_air' || (val === 'hachigurui' && state.ltUnlocked)) {
      state.stCustom = val;
      saveState();
      renderHoldLamps();
    }
  });

  wrap.appendChild(label);
  wrap.appendChild(select);
  lcd.appendChild(wrap);
  return wrap;
}

function syncStCustomControl() {
  const wrap = ensureStCustomControl();
  if (!wrap) return;
  const select = $('stCustomSelect');
  if (!select) return;

  if (state.mode !== 'st') {
    wrap.style.display = 'none';
    return;
  }

  wrap.style.display = 'inline-flex';
  const options = [
    { value: 'opush', label: 'オプッシュ' },
    { value: 'zensoku_air', label: '喘息エアー' }
  ];
  if (state.ltUnlocked) {
    options.push({ value: 'hachigurui', label: 'ハチグルイ' });
  }

  select.innerHTML = '';
  options.forEach((optData) => {
    const opt = document.createElement('option');
    opt.value = optData.value;
    opt.textContent = optData.label;
    select.appendChild(opt);
  });

  if (state.stCustom === 'hachigurui' && !state.ltUnlocked) {
    state.stCustom = 'opush';
  }
  select.value = state.stCustom || 'opush';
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

function ensureBgmBgVideo() {
  if ($('bgmBgVideo')) return $('bgmBgVideo');
  const lcd = document.querySelector('.cabinet-lcd');
  if (!lcd) return null;

  const video = document.createElement('video');
  video.id = 'bgmBgVideo';
  video.muted = true; // 音声は BGM MP3 を優先して再生するため動画側は常時ミュート
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.preload = 'auto';
  // 数字・保留・カスタマイズ・BGMセレクターの後ろ（z-index: 0）に配置し、
  // スクショの赤線範囲（.cabinet-lcd 全体）に合わせてトリミング表示
  video.style.cssText = [
    'position:absolute',
    'inset:0',
    'width:100%',
    'height:100%',
    'object-fit:cover',
    'object-position:center center',
    'z-index:0',
    'pointer-events:none',
    'display:none',
    'background:#000'
  ].join(';');

  lcd.insertBefore(video, lcd.firstChild);
  return video;
}

function syncBgmBgVideo(track, shouldPlay) {
  const video = ensureBgmBgVideo();
  if (!video) return;

  if (!track || !track.bgVideoSrc) {
    video.style.display = 'none';
    video.pause();
    return;
  }

  const resolved = new URL(track.bgVideoSrc, window.location.href).href;
  if (video.src !== resolved) {
    video.src = track.bgVideoSrc;
    video.currentTime = 0;
  }
  video.muted = true;
  video.style.display = 'block';

  if (shouldPlay) {
    if (Number.isFinite(bgmAudio.currentTime) && Math.abs(video.currentTime - bgmAudio.currentTime) > 0.35) {
      try { video.currentTime = bgmAudio.currentTime; } catch (_) {}
    }
    video.play().catch((err) => {
      console.warn('BGM背景動画を再生できません。', err);
    });
  } else {
    video.pause();
  }
}

function updateBgm() {
  handleModeBgmTransition();
  syncBgmSelect();

  bgmAudio.volume = currentBgmVolume;
  const track = CONFIG.normalBgmList[selectedBgmIndex] || CONFIG.normalBgmList[0];

  if (!soundEnabled || isSevenReachVideoActive) {
    bgmAudio.pause();
    syncBgmBgVideo(track, false);
    return;
  }
  if (!track) return;
  const resolved = new URL(track.src, window.location.href).href;
  const trackChanged = bgmAudio.src !== resolved;
  if (trackChanged) {
    bgmAudio.src = track.src;
    bgmAudio.currentTime = 0;
  }
  if (track.bgVideoSrc) {
    const video = ensureBgmBgVideo();
    if (video) {
      const vResolved = new URL(track.bgVideoSrc, window.location.href).href;
      if (video.src !== vResolved) {
        video.src = track.bgVideoSrc;
        video.currentTime = 0;
      } else if (trackChanged) {
        video.currentTime = 0;
      }
      video.muted = true;
      video.style.display = 'block';
    }
    // MP3と無音動画を同じタイミングで再生開始
    bgmAudio.play().then(() => {
      syncBgmBgVideo(track, true);
    }).catch((err) => {
      console.warn('BGMを再生できません（ファイル未配置またはブラウザ制限）。', err);
      syncBgmBgVideo(track, true);
    });
  } else {
    syncBgmBgVideo(null, false);
    bgmAudio.play().catch((err) => {
      console.warn('BGMを再生できません（ファイル未配置またはブラウザ制限）。', err);
    });
  }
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

function createHoldEntry(forceSevenHit = false, forcePromoteNormalHit = false) {
  const isHit = (forceSevenHit || forcePromoteNormalHit) ? true : hitRoll();
  const finalColor = (forceSevenHit || forcePromoteNormalHit) ? 'gold' : rollFinalHoldColor(isHit);
  return {
    isHit,
    finalColor,
    currentColor: finalColor,
    forceSevenHit: Boolean(forceSevenHit),
    forcePromoteNormalHit: Boolean(forcePromoteNormalHit)
  };
}

function setDevStatus(text) {
  const el = $('devStatusText');
  if (el) el.textContent = text;
}

function reserveHoldAction(mode) {
  const targetIdx = CONFIG.devSevenHoldDelay - 1; // 2（3保留目）

  while (holdQueue.length <= targetIdx) {
    holdQueue.push(createHoldEntry(false, false));
  }

  holdQueue.forEach((entry) => {
    entry.forceSevenHit = false;
    entry.forcePromoteNormalHit = false;
  });

  const target = holdQueue[targetIdx];
  target.isHit = true;
  target.finalColor = 'gold';
  target.currentColor = 'gold';

  if (mode === 'promote') {
    target.forceSevenHit = false;
    target.forcePromoteNormalHit = true;
    renderHoldLamps();
    setDevStatus(`予約完了：${CONFIG.devSevenHoldDelay}保留後、通常図柄揃いからの図柄昇格`);
  } else {
    target.forceSevenHit = true;
    target.forcePromoteNormalHit = false;
    renderHoldLamps();
    setDevStatus(`予約完了：${CONFIG.devSevenHoldDelay}保留目で7揃い確定`);
  }
}

function ensureDevDock() {
  if ($('devDock')) return;

  const dock = document.createElement('div');
  dock.id = 'devDock';
  dock.className = 'dev-dock';
  dock.style.cssText = [
    'margin:14px auto 24px',
    'max-width:740px',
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
      <button
        id="devPromote3HoldButton"
        type="button"
        disabled
        style="padding:6px 12px;border-radius:8px;border:1px solid rgba(125,234,255,0.55);background:rgba(125,234,255,0.16);color:#7deaff;font-weight:700;cursor:pointer;opacity:0.5;"
      >3保留後、通常図柄揃いからの図柄昇格</button>
    </div>
    <span id="devStatusText" style="color:#9fb0d8;"></span>
  `;

  document.body.appendChild(dock);

  const unlockBtn = $('devUnlockButton');
  const inputEl = $('devPasscodeInput');
  const sevenBtn = $('devSeven3HoldButton');
  const promoteBtn = $('devPromote3HoldButton');

  const tryUnlock = () => {
    const val = (inputEl?.value || '').trim();
    if (val === CONFIG.devPasscode) {
      devModeUnlocked = true;
      [sevenBtn, promoteBtn].forEach((btn) => {
        if (btn) {
          btn.disabled = false;
          btn.style.opacity = '1';
        }
      });
      setDevStatus('開発者モード解除済み');
    } else {
      setDevStatus('パスコードが違います');
    }
  };

  unlockBtn?.addEventListener('click', tryUnlock);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryUnlock();
  });
  sevenBtn?.addEventListener('click', () => {
    if (!devModeUnlocked) return;
    reserveHoldAction('seven');
  });
  promoteBtn?.addEventListener('click', () => {
    if (!devModeUnlocked) return;
    reserveHoldAction('promote');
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
  const speedScale = autoMode === 'slow' ? 0.72 : (autoMode === 'normal' ? 0.85 : 1.0);
  reels.forEach((reel, idx) => {
    reel.classList.remove('reach');
    reel.innerHTML = '';
    const strip = document.createElement('div');
    strip.className = 'reel-strip';
    strip.style.setProperty('--spin-dur', `${(0.24 + idx * 0.04) * speedScale}s`);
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
    isLt: false,
    stRemaining: 0,
    stCustom: 'opush', // 'opush' | 'zensoku_air' | 'hachigurui'
    ltUnlocked: false,
    history: [],
    lastMessage: '',
    selectedBgmIndex: 0,
    rushBgmUnlocked: false,
    bgmVolume: CONFIG.bgmVolume
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return freshState();
    const mode = parsed.mode === 'st' ? 'st' : 'normal';
    const isLt = mode === 'st' && Boolean(parsed.isLt);
    const ltUnlocked = Boolean(parsed.ltUnlocked) || isLt;
    const rawCustom = parsed.stCustom;
    const validCustom = (rawCustom === 'zensoku_air' || (rawCustom === 'hachigurui' && ltUnlocked)) ? rawCustom : 'opush';
    const unlocked = Boolean(parsed.rushBgmUnlocked) || mode === 'st';
    const rawIdx = Number.isInteger(parsed.selectedBgmIndex) ? parsed.selectedBgmIndex : 0;
    const validIdx = sanitizeBgmIndex(rawIdx, unlocked);
    return {
      balls: Number.isFinite(parsed.balls) && parsed.balls >= 0 ? parsed.balls : CONFIG.startingBalls,
      totalSpins: Number.isFinite(parsed.totalSpins) && parsed.totalSpins >= 0 ? parsed.totalSpins : 0,
      jackpots: Number.isFinite(parsed.jackpots) && parsed.jackpots >= 0 ? parsed.jackpots : 0,
      mode,
      isLt,
      ltUnlocked,
      stCustom: validCustom,
      stRemaining: Number.isFinite(parsed.stRemaining) && parsed.stRemaining >= 0 ? parsed.stRemaining : 0,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
      lastMessage: '',
      selectedBgmIndex: validIdx,
      rushBgmUnlocked: unlocked,
      bgmVolume: (typeof parsed.bgmVolume === 'number' && Number.isFinite(parsed.bgmVolume) && parsed.bgmVolume >= 0 && parsed.bgmVolume <= 1)
        ? parsed.bgmVolume
        : CONFIG.bgmVolume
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
    state.bgmVolume = currentBgmVolume;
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
  const isHachigurui = state.mode === 'st' && state.stCustom === 'hachigurui';
  const isLtHachiguruiHit = Boolean(isHachigurui && state.isLt && entry.isHit);
  const color = isHachigurui ? 'hachigurui' : (entry.currentColor || entry.finalColor || 'normal');
  lamp.className = `hold-lamp active color-${color}${isReading ? ' reading' : ''}${isLtHachiguruiHit ? ' hachigurui-hit-glow' : ''}`;

  const src = isHachigurui ? CONFIG.holdImages.hachigurui : (CONFIG.holdImages[color] || CONFIG.holdImages.normal);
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
  const modeLabel = state.isLt ? 'LT' : 'ST';
  $('stateText').textContent = state.mode === 'st' ? `${modeLabel} ${state.stRemaining}回` : '通常';
  $('modePill').textContent = state.mode === 'st' ? `${modeLabel} 残り${state.stRemaining}回` : '通常時';
  $('heroMessage').textContent = '';
  const spinBtnEl = $('spinButton');
  if (spinBtnEl) {
    spinBtnEl.style.display = 'none';
    spinBtnEl.disabled = busy || (state.mode === 'normal' && state.balls < CONFIG.costPerSpin && holdQueue.length === 0);
    const smallEl = spinBtnEl.querySelector('small');
    if (smallEl) {
      smallEl.textContent =
        state.mode === 'st' ? 'ST中・玉消費なし' : `${CONFIG.costPerSpin}玉消費 / 1回転（約${Math.floor(250 / CONFIG.costPerSpin)}回/250玉）`;
    }
  }
  $('history').innerHTML = '';
  if (!state.history.length) {
    const li = document.createElement('li'); li.className = 'empty-history'; li.textContent = 'まだ大当たりはありません'; $('history').appendChild(li);
  } else {
    state.history.forEach((item) => { const li = document.createElement('li'); li.textContent = item; $('history').appendChild(li); });
  }
  renderHoldLamps();
  syncStCustomControl();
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
  if (!audioContext || audioContext.state === 'closed') {
    audioContext = new AudioCtx();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function startToneNode(ctx, freq, duration, type, gainPeak) {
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
}

function playTone(freq = 440, duration = 0.12, type = 'sine', gainPeak = 0.07) {
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (!soundEnabled || !audioContext || audioContext.state !== 'running') return;
        startToneNode(audioContext, freq, duration, type, gainPeak);
      }).catch(() => {});
      return;
    }
    startToneNode(ctx, freq, duration, type, gainPeak * (CONFIG.seVolumeScale ?? 1.0));
  } catch (error) { console.warn('音声を再生できません。', error); }
}

function addHistory(text) { state.history.unshift(`${new Date().toLocaleTimeString('ja-JP')}　${text}`); state.history = state.history.slice(0, 20); }
function hitRoll() {
  if (state.mode === 'st') {
    return Math.random() < (state.isLt ? CONFIG.ltHitPerSpin : CONFIG.stHitPerSpin);
  }
  return Math.random() < 1 / CONFIG.normalHitDenominator;
}

const redHoldAudio = new Audio(CONFIG.redHoldAudioSrc);
redHoldAudio.preload = 'auto';
redHoldAudio.volume = CONFIG.holdAlertAudioVolume * (CONFIG.seVolumeScale ?? 1.0);

const goldHoldAudio = new Audio(CONFIG.goldHoldAudioSrc);
goldHoldAudio.preload = 'auto';
goldHoldAudio.volume = CONFIG.holdAlertAudioVolume * (CONFIG.seVolumeScale ?? 1.0);

const hachiguruiHitAudio = new Audio(CONFIG.hachiguruiHitAudioSrc);
hachiguruiHitAudio.preload = 'auto';
hachiguruiHitAudio.volume = CONFIG.hachiguruiHitAudioVolume * (CONFIG.seVolumeScale ?? 1.0);

function playHachiguruiHitAudio() {
  if (!soundEnabled || !CONFIG.hachiguruiHitAudioSrc) return;
  try {
    const resolved = new URL(CONFIG.hachiguruiHitAudioSrc, window.location.href).href;
    if (hachiguruiHitAudio.src !== resolved) {
      hachiguruiHitAudio.src = CONFIG.hachiguruiHitAudioSrc;
    }
    hachiguruiHitAudio.volume = CONFIG.hachiguruiHitAudioVolume * (CONFIG.seVolumeScale ?? 1.0);
    hachiguruiHitAudio.currentTime = 0;
    hachiguruiHitAudio.play().catch((err) => {
      console.warn('ハチグルイ確定音を再生できません。', err);
    });
  } catch (err) {
    console.warn('ハチグルイ確定音の再生処理に失敗しました。', err);
  }
}

const actionSoundAudio = new Audio(CONFIG.actionSoundSrc);
actionSoundAudio.preload = 'auto';
actionSoundAudio.volume = CONFIG.actionSoundVolume;

function playActionSound() {
  if (!soundEnabled || !CONFIG.actionSoundSrc) return;
  try {
    const resolved = new URL(CONFIG.actionSoundSrc, window.location.href).href;
    if (actionSoundAudio.src !== resolved) {
      actionSoundAudio.src = CONFIG.actionSoundSrc;
    }
    actionSoundAudio.volume = CONFIG.actionSoundVolume;
    actionSoundAudio.currentTime = 0;
    actionSoundAudio.play().catch((err) => {
      console.warn('操作音を再生できません。', err);
    });
  } catch (err) {
    console.warn('操作音の再生処理に失敗しました。', err);
  }
}

function playHoldAlertAudio(color) {
  if (!soundEnabled) return;
  const audio = color === 'gold' ? goldHoldAudio : (color === 'red' ? redHoldAudio : null);
  const src = color === 'gold' ? CONFIG.goldHoldAudioSrc : (color === 'red' ? CONFIG.redHoldAudioSrc : null);
  if (!audio || !src) return;
  try {
    const resolved = new URL(src, window.location.href).href;
    if (audio.src !== resolved) {
      audio.src = src;
    }
    audio.volume = CONFIG.holdAlertAudioVolume * (CONFIG.seVolumeScale ?? 1.0);
    audio.currentTime = 0;
    audio.play().catch((err) => {
      console.warn('保留入賞音を再生できません。', err);
    });
  } catch (err) {
    console.warn('保留入賞音の再生処理に失敗しました。', err);
  }
}

function enqueueHold() {
  if (holdQueue.length >= CONFIG.maxHold) return false;
  if (state.mode === 'normal') {
    if (state.balls < CONFIG.costPerSpin) return false;
    state.balls -= CONFIG.costPerSpin;
  }
  const entry = createHoldEntry();
  holdQueue.push(entry);
  renderHoldLamps();
  if (state.mode === 'st' && state.stCustom === 'hachigurui') {
    if (entry.isHit) {
      playHachiguruiHitAudio();
    }
  } else {
    const initialColor = entry.currentColor || entry.finalColor;
    if (initialColor === 'red' || initialColor === 'gold') {
      playHoldAlertAudio(initialColor);
    }
  }
  return true;
}

function getHoldFillIntervalMs() {
  if (state.mode === 'st') return CONFIG.stHoldIntervalMs;
  return autoMode === 'slow' ? CONFIG.slowHoldIntervalMs : CONFIG.normalHoldIntervalMs;
}

function clearHoldFillTimer() {
  if (holdFillTimer) {
    clearTimeout(holdFillTimer);
    holdFillTimer = null;
  }
}

function scheduleHoldFill(immediate = false) {
  clearHoldFillTimer();
  if (!autoEnabled || autoMode === 'off') return;
  if (holdQueue.length >= CONFIG.maxHold) return;
  if (state.mode === 'normal' && state.balls < CONFIG.costPerSpin) return;

  const baseInterval = getHoldFillIntervalMs();
  let delay;
  if (immediate) {
    delay = 0;
  } else if (state.mode === 'st') {
    delay = Math.max(60, Math.round(baseInterval * (0.85 + Math.random() * 0.30)));
  } else if (autoMode === 'normal') {
    if (holdQueue.length === 3) {
      // 4つ目はごく稀にしか埋まらないように大きめの追加待機を入れる
      delay = Math.round(baseInterval * (4.2 + Math.random() * 2.5));
    } else {
      // 1〜3つ目までは1つずつテンポよく埋まる
      delay = Math.max(140, Math.round(baseInterval * (0.85 + Math.random() * 0.35)));
    }
  } else {
    const jitter = (Math.random() * 0.24 - 0.10) * baseInterval;
    const fourthHoldExtra = holdQueue.length === 3 ? baseInterval * 0.45 : 0;
    delay = Math.max(120, Math.round(baseInterval + jitter + fourthHoldExtra));
  }
  holdFillTimer = setTimeout(() => {
    holdFillTimer = null;
    if (!autoEnabled || autoMode === 'off') return;
    if (holdQueue.length < CONFIG.maxHold) {
      const added = enqueueHold();
      if (added) {
        render();
        if (!busy && autoMode !== 'off') {
          scheduleAuto(0);
        }
      }
    }
    if (holdQueue.length < CONFIG.maxHold && (state.mode === 'st' || state.balls >= CONFIG.costPerSpin)) {
      scheduleHoldFill(false);
    }
  }, delay);
}

function syncAutoButtonsUI() {
  const autoBtn = $('autoButton');
  const slowBtn = $('slowAutoButton');
  if (autoBtn) {
    const isNormal = autoMode === 'normal';
    autoBtn.classList.toggle('active', isNormal);
    autoBtn.setAttribute('aria-pressed', String(isNormal));
    autoBtn.textContent = isNormal ? 'オート ON' : 'オート OFF';
  }
  if (slowBtn) {
    const isSlow = autoMode === 'slow';
    slowBtn.classList.toggle('active', isSlow);
    slowBtn.setAttribute('aria-pressed', String(isSlow));
    slowBtn.textContent = isSlow ? 'ゆっくりオート ON' : 'ゆっくりオート OFF';
  }
}

function ensureAutoControls() {
  const autoBtn = $('autoButton');
  if (!autoBtn) return;

  let group = $('autoButtonGroup');
  if (!group) {
    group = document.createElement('div');
    group.id = 'autoButtonGroup';
    group.className = 'auto-button-group';
    group.style.cssText = 'display:flex;gap:8px;width:100%;align-items:stretch;';
    autoBtn.parentNode.insertBefore(group, autoBtn);
    group.appendChild(autoBtn);
  }
  autoBtn.style.flex = '1 1 0';

  let slowBtn = $('slowAutoButton');
  if (!slowBtn) {
    slowBtn = document.createElement('button');
    slowBtn.id = 'slowAutoButton';
    slowBtn.type = 'button';
    slowBtn.className = autoBtn.className;
    slowBtn.style.cssText = autoBtn.style.cssText || 'flex:1 1 0;';
    slowBtn.textContent = 'ゆっくりオート OFF';
    slowBtn.addEventListener('click', () => toggleAutoMode('slow'));
    group.appendChild(slowBtn);
  }
  syncAutoButtonsUI();
}

function stopAuto() {
  autoMode = 'off';
  autoEnabled = false;
  if (autoLoopTimer) {
    clearTimeout(autoLoopTimer);
    autoLoopTimer = null;
  }
  clearHoldFillTimer();
  syncAutoButtonsUI();
  render();
}

function scheduleAuto(customDelay = null) {
  if (!autoEnabled || autoMode === 'off') return;
  if (autoLoopTimer) {
    clearTimeout(autoLoopTimer);
    autoLoopTimer = null;
  }
  const interval = typeof customDelay === 'number'
    ? customDelay
    : (autoMode === 'slow' ? CONFIG.slowAutoIntervalMs : CONFIG.normalAutoIntervalMs);
  autoLoopTimer = setTimeout(async () => {
    autoLoopTimer = null;
    if (!autoEnabled || autoMode === 'off') return;
    if (!busy) {
      if (holdQueue.length > 0 || state.mode === 'st') {
        await spin(true);
      } else if (state.balls < CONFIG.costPerSpin && !holdFillTimer) {
        stopAuto();
        return;
      }
    }
    if (autoEnabled && autoMode !== 'off') {
      scheduleAuto();
    }
  }, interval);
}

function toggleAutoMode(targetMode) {
  if (autoMode === targetMode) {
    stopAuto();
    return;
  }
  autoMode = targetMode;
  autoEnabled = true;
  ensureAutoControls();
  render();
  if (holdQueue.length === 0 && (state.mode === 'st' || state.balls >= CONFIG.costPerSpin)) {
    scheduleHoldFill(true);
  } else if (holdQueue.length < CONFIG.maxHold) {
    scheduleHoldFill(false);
  }
  if (!busy && (holdQueue.length > 0 || state.mode === 'st')) {
    spin(true);
  }
  scheduleAuto();
}

function startAuto() {
  toggleAutoMode('normal');
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function prepareVideoElement(video, src, options = {}) {
  const {
    muted = true,
    objectFit = 'cover',
    objectPosition = 'center center',
    loop = false
  } = options;
  if (!video) return;
  video.playsInline = true;
  video.loop = loop;
  video.preload = 'auto';
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.style.objectFit = objectFit;
  video.style.objectPosition = objectPosition;
  video.style.background = '#000';
  video.pause();
  video.muted = muted;
  video.src = src;
  video.load();
}

function waitForVideoReady(video, timeoutMs = 4000) {
  return new Promise((resolve) => {
    if (!video || video.readyState >= 2) {
      resolve(true);
      return;
    }
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('error', onErr);
      clearTimeout(timer);
      resolve(ok);
    };
    const onReady = () => finish(true);
    const onErr = () => finish(false);
    const timer = setTimeout(() => finish(true), timeoutMs);
    video.addEventListener('loadeddata', onReady, { once: true });
    video.addEventListener('canplay', onReady, { once: true });
    video.addEventListener('error', onErr, { once: true });
  });
}

async function safePlayVideo(video, { allowMutedFallback = true } = {}) {
  if (!video) return false;
  try {
    await video.play();
    return true;
  } catch (err) {
    if (allowMutedFallback && !video.muted) {
      try {
        video.muted = true;
        await video.play();
        return true;
      } catch (_) {}
    }
    console.warn('動画再生に失敗しました。', err);
    return false;
  }
}


let sevenVideoWasPlayingBgm = false;
let leverPullListeners = new Set();
let activeLeverWindow = null; // { onPull: Function }

function triggerLeverActionCallback() {
  if (activeLeverWindow && typeof activeLeverWindow.onPull === 'function') {
    activeLeverWindow.onPull();
  }
  leverPullListeners.forEach((fn) => {
    try { fn(); } catch (_) {}
  });
}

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
      'width:100%',
      'height:100%',
      'border-radius:inherit',
      'z-index:40',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'background:rgba(4,6,14,0.95)',
      'overflow:hidden'
    ].join(';');

    const video = document.createElement('video');
    video.id = 'sevenReachVideo';
    video.playsInline = true;
    video.preload = 'auto';
    video.style.cssText = [
      'width:100%',
      'height:100%',
      'max-width:100%',
      'max-height:100%',
      'object-fit:cover',
      'display:block',
      'margin:0 auto',
      'background:#000'
    ].join(';');

    const promptBadge = document.createElement('div');
    promptBadge.id = 'leverPromptBadge';
    promptBadge.style.cssText = [
      'position:absolute',
      'left:50%',
      'bottom:14%',
      'transform:translateX(-50%)',
      'z-index:45',
      'padding:10px 22px',
      'border-radius:999px',
      'background:rgba(18,24,48,0.88)',
      'border:2px solid #7deaff',
      'color:#fff',
      'font-weight:800',
      'font-size:18px',
      'letter-spacing:0.08em',
      'box-shadow:0 0 22px rgba(80,220,255,0.9)',
      'display:none',
      'pointer-events:none',
      'white-space:nowrap'
    ].join(';');
    promptBadge.textContent = CONFIG.leverPromptText;

    overlay.appendChild(video);
    overlay.appendChild(promptBadge);
    lcd.appendChild(overlay);
  }
  return overlay;
}

const sevenReachAudio = new Audio();
sevenReachAudio.preload = 'auto';
sevenReachAudio.volume = CONFIG.sevenReachAudioVolume;
let sevenReachAudioUnlocked = false;
let activeSevenReachAudioPlaying = false;

function unlockSevenReachAudio() {
  try {
    const resolved = new URL(CONFIG.sevenReachAudioSrc, window.location.href).href;
    if (sevenReachAudio.src !== resolved) {
      sevenReachAudio.src = CONFIG.sevenReachAudioSrc;
    }
    sevenReachAudio.muted = false;
    sevenReachAudio.volume = CONFIG.sevenReachAudioVolume;
    sevenReachAudio.load();
    sevenReachAudioUnlocked = true;
  } catch (err) {
    console.warn('昇格音声の事前読み込みに失敗しました。', err);
  }
}

function syncActiveSevenReachAudio() {
  const overlay = $('sevenReachOverlay');
  const video = $('sevenReachVideo');
  if (!overlay || !video || overlay.classList.contains('hidden') || overlay.style.display === 'none') return;
  if (!soundEnabled) {
    sevenReachAudio.pause();
    video.muted = true;
    return;
  }
  if (activeSevenReachAudioPlaying) {
    video.muted = true;
    sevenReachAudio.muted = false;
    sevenReachAudio.play().catch(() => {});
  } else {
    video.muted = false;
    video.play().catch(() => {});
  }
}

const leverPullAudio = new Audio();
leverPullAudio.preload = 'auto';
leverPullAudio.volume = CONFIG.leverPullAudioVolume;
let activeLeverPullAudioPlaying = false;

function unlockLeverPullAudio() {
  try {
    if (!CONFIG.leverPullAudioSrc) return;
    const resolved = new URL(CONFIG.leverPullAudioSrc, window.location.href).href;
    if (leverPullAudio.src !== resolved) {
      leverPullAudio.src = CONFIG.leverPullAudioSrc;
    }
    leverPullAudio.muted = false;
    leverPullAudio.volume = CONFIG.leverPullAudioVolume;
    leverPullAudio.load();
  } catch (err) {
    console.warn('レバー後続音声の事前読み込みに失敗しました。', err);
  }
}

function applyRect34VideoStyle(video) {
  if (!video) return () => {};
  const prevStyle = {
    position: video.style.position,
    top: video.style.top,
    left: video.style.left,
    width: video.style.width,
    height: video.style.height,
    maxWidth: video.style.maxWidth,
    maxHeight: video.style.maxHeight,
    objectFit: video.style.objectFit,
    objectPosition: video.style.objectPosition,
    transform: video.style.transform
  };
  // 赤線で囲った範囲（液晶内の上下左右）にぴったり収まり、3:4動画が見切れないフィット表示
  video.style.position = 'absolute';
  video.style.top = '1%';
  video.style.left = '1%';
  video.style.width = '98%';
  video.style.height = '96%';
  video.style.maxWidth = '98%';
  video.style.maxHeight = '96%';
  video.style.transform = 'none';
  video.style.objectFit = 'contain';
  video.style.objectPosition = 'center center';

  return () => {
    video.style.position = prevStyle.position;
    video.style.top = prevStyle.top;
    video.style.left = prevStyle.left;
    video.style.width = prevStyle.width;
    video.style.height = prevStyle.height;
    video.style.maxWidth = prevStyle.maxWidth;
    video.style.maxHeight = prevStyle.maxHeight;
    video.style.objectFit = prevStyle.objectFit || 'cover';
    video.style.objectPosition = prevStyle.objectPosition || 'center center';
    video.style.transform = prevStyle.transform;
  };
}

function playFollowupVideo(src) {
  return new Promise((resolve) => {
    const overlay = ensureSevenReachOverlay();
    const video = $('sevenReachVideo');
    const promptBadge = $('leverPromptBadge');
    if (promptBadge) promptBadge.style.display = 'none';
    if (!video || !src) {
      resolve();
      return;
    }

    let finished = false;
    activeLeverPullAudioPlaying = false;

    try {
      if (CONFIG.leverPullAudioSrc) {
        const resolvedAudio = new URL(CONFIG.leverPullAudioSrc, window.location.href).href;
        if (leverPullAudio.src !== resolvedAudio) {
          leverPullAudio.src = CONFIG.leverPullAudioSrc;
        }
        leverPullAudio.muted = !soundEnabled;
        leverPullAudio.volume = CONFIG.leverPullAudioVolume;
        leverPullAudio.currentTime = 0;
      }
    } catch (_) {}

    const cleanup = () => {
      if (finished) return;
      finished = true;
      video.removeEventListener('ended', onDone);
      video.removeEventListener('error', onError);
      clearTimeout(fallbackTimer);
      video.pause();
      leverPullAudio.pause();
      leverPullAudio.currentTime = 0;
      activeLeverPullAudioPlaying = false;
      restoreVideoStyle();
      resolve();
    };
    const onDone = () => cleanup();
    const onError = () => {
      console.warn('後続演出動画を再生できません（ファイル未配置または非対応形式）。', video.error);
      cleanup();
    };
    const fallbackTimer = setTimeout(cleanup, 25000);

    video.addEventListener('ended', onDone, { once: true });
    video.addEventListener('error', onError, { once: true });

    const startVideoFallbackAudio = () => {
      activeLeverPullAudioPlaying = false;
      video.muted = !soundEnabled;
      video.play().catch(onError);
    };

    const restoreVideoStyle = applyRect34VideoStyle(video);
    prepareVideoElement(video, src, {
      muted: true,
      objectFit: 'contain',
      objectPosition: 'center center',
      loop: false
    });

    (async () => {
      await waitForVideoReady(video, 3500);
      if (finished) return;
      const played = await safePlayVideo(video, { allowMutedFallback: true });
      if (!played && !finished) {
        onError();
        return;
      }
      if (soundEnabled && CONFIG.leverPullAudioSrc) {
        leverPullAudio.onended = () => {
          if (finished || !soundEnabled) return;
          activeLeverPullAudioPlaying = false;
          if (!video.ended) {
            video.muted = false;
            safePlayVideo(video, { allowMutedFallback: true });
          }
        };
        leverPullAudio.play().then(() => {
          if (finished) return;
          activeLeverPullAudioPlaying = true;
          video.muted = true;
        }).catch(() => {
          if (!finished) startVideoFallbackAudio();
        });
      } else {
        video.muted = !soundEnabled;
      }
    })();
  });
}

async function playStEntryVideo() {
  if (!CONFIG.stEntryVideoSrc) return;
  const overlay = ensureSevenReachOverlay();
  const video = $('sevenReachVideo');
  const promptBadge = $('leverPromptBadge');
  if (!video) return;

  const wasPlayingBgm = !bgmAudio.paused;
  isSevenReachVideoActive = true;
  bgmAudio.pause();

  overlay.classList.remove('hidden');
  overlay.style.display = 'flex';
  if (promptBadge) promptBadge.style.display = 'none';

  const restoreVideoStyle = applyRect34VideoStyle(video);
  prepareVideoElement(video, CONFIG.stEntryVideoSrc, {
    muted: true,
    objectFit: 'contain',
    objectPosition: 'center center',
    loop: false
  });

  await new Promise((resolve) => {
    let finished = false;
    let stAudio = null;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      video.removeEventListener('ended', onDone);
      video.removeEventListener('error', onError);
      clearTimeout(fallbackTimer);
      video.pause();
      if (stAudio) {
        stAudio.pause();
        stAudio.currentTime = 0;
      }
      restoreVideoStyle();
      resolve();
    };
    const onDone = () => cleanup();
    const onError = () => {
      console.warn('ST突入動画を再生できません（ファイル未配置または非対応形式）。', video.error);
      cleanup();
    };
    const fallbackTimer = setTimeout(cleanup, 30000);

    video.addEventListener('ended', onDone, { once: true });
    video.addEventListener('error', onError, { once: true });

    (async () => {
      await waitForVideoReady(video, 3500);
      if (finished) return;
      const played = await safePlayVideo(video, { allowMutedFallback: true });
      if (!played) {
        onError();
        return;
      }
      if (finished || !soundEnabled) {
        video.muted = true;
        return;
      }
      if (CONFIG.stEntryAudioSrc) {
        try {
          stAudio = new Audio(CONFIG.stEntryAudioSrc);
          stAudio.volume = CONFIG.stEntryAudioVolume;
          stAudio.currentTime = 0;
          stAudio.onended = () => {
            if (finished || !soundEnabled) return;
            if (!video.ended) {
              video.muted = false;
              safePlayVideo(video, { allowMutedFallback: true });
            }
          };
          stAudio.play().then(() => {
            if (!finished) video.muted = true;
          }).catch(() => {
            if (!finished) video.muted = false;
          });
        } catch (_) {
          video.muted = false;
        }
      } else {
        video.muted = false;
      }
    })();
  });

  overlay.classList.add('hidden');
  overlay.style.display = 'none';
  isSevenReachVideoActive = false;
  if (wasPlayingBgm && soundEnabled) {
    bgmAudio.volume = currentBgmVolume;
    bgmAudio.play().catch(() => {});
  }
}

async function playLtEntryVideo() {
  if (!CONFIG.ltEntryVideoSrc) return;
  const overlay = ensureSevenReachOverlay();
  const video = $('sevenReachVideo');
  const promptBadge = $('leverPromptBadge');
  if (!video) return;

  const wasPlayingBgm = !bgmAudio.paused;
  isSevenReachVideoActive = true;
  bgmAudio.pause();

  overlay.classList.remove('hidden');
  overlay.style.display = 'flex';
  if (promptBadge) promptBadge.style.display = 'none';

  const restoreVideoStyle = applyRect34VideoStyle(video);
  prepareVideoElement(video, CONFIG.ltEntryVideoSrc, {
    muted: true,
    objectFit: 'contain',
    objectPosition: 'center center',
    loop: false
  });

  await new Promise((resolve) => {
    let finished = false;
    let ltAudio = null;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      video.removeEventListener('ended', onDone);
      video.removeEventListener('error', onError);
      clearTimeout(fallbackTimer);
      try { video.pause(); } catch (_) {}
      if (ltAudio) {
        try {
          ltAudio.pause();
          ltAudio.currentTime = 0;
        } catch (_) {}
      }
      restoreVideoStyle();
      resolve();
    };
    const onDone = () => cleanup();
    const onError = () => {
      console.warn('LT突入動画を再生できません（ファイル未配置または非対応形式）。', video.error);
      cleanup();
    };
    const fallbackTimer = setTimeout(cleanup, 30000);

    video.addEventListener('ended', onDone, { once: true });
    video.addEventListener('error', onError, { once: true });

    (async () => {
      await waitForVideoReady(video, 3500);
      if (finished) return;
      const played = await safePlayVideo(video, { allowMutedFallback: true });
      if (!played) {
        onError();
        return;
      }
      if (finished || !soundEnabled) {
        video.muted = true;
        return;
      }
      if (CONFIG.ltEntryAudioSrc) {
        try {
          ltAudio = new Audio(CONFIG.ltEntryAudioSrc);
          ltAudio.volume = CONFIG.ltEntryAudioVolume;
          ltAudio.currentTime = 0;
          ltAudio.onended = () => {
            if (finished || !soundEnabled) return;
            if (!video.ended) {
              video.muted = false;
              safePlayVideo(video, { allowMutedFallback: true });
            }
          };
          ltAudio.play().then(() => {
            if (!finished) video.muted = true;
          }).catch(() => {
            if (!finished) video.muted = false;
          });
        } catch (_) {
          video.muted = false;
        }
      } else {
        video.muted = false;
      }
    })();
  });

  overlay.classList.add('hidden');
  overlay.style.display = 'none';
  isSevenReachVideoActive = false;
  if (wasPlayingBgm && soundEnabled) {
    bgmAudio.volume = currentBgmVolume;
    bgmAudio.play().catch(() => {});
  }
}

async function playSevenReachVideo(options = {}) {
  const { playFollowup = true } = options;
  const overlay = ensureSevenReachOverlay();
  const video = $('sevenReachVideo');
  const promptBadge = $('leverPromptBadge');
  if (!video || !CONFIG.sevenReachVideoSrc) return;

  // 再生中はBGMを一時停止（オート回転中やrender()経由の再再生を防止）
  isSevenReachVideoActive = true;
  sevenVideoWasPlayingBgm = !bgmAudio.paused;
  bgmAudio.pause();

  overlay.classList.remove('hidden');
  overlay.style.display = 'flex';
  if (promptBadge) promptBadge.style.display = 'none';

  // 以前の再生状態をリセットし、スマホ向けに安全に読み込み
  prepareVideoElement(video, CONFIG.sevenReachVideoSrc, {
    muted: true,
    objectFit: 'cover',
    objectPosition: 'center center',
    loop: false
  });

  activeSevenReachAudioPlaying = false;
  sevenReachAudio.pause();
  sevenReachAudio.currentTime = 0;

  const outcome = await new Promise((resolve) => {
    let finished = false;
    let leverPulledInWindow = false;
    let rafId = null;

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      activeLeverWindow = null;
      if (promptBadge) promptBadge.style.display = 'none';
    };

    const cleanup = (result) => {
      if (finished) return;
      finished = true;
      stopLoop();
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
      clearTimeout(fallbackTimer);
      video.pause();
      sevenReachAudio.pause();
      sevenReachAudio.currentTime = 0;
      activeSevenReachAudioPlaying = false;
      resolve(result);
    };

    const isInLeverWindow = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return false;
      const remaining = video.duration - video.currentTime;
      return remaining <= CONFIG.leverPromptRemainingSec && remaining >= 0;
    };

    const onLeverPull = () => {
      if (finished || leverPulledInWindow) return;
      if (isInLeverWindow()) {
        leverPulledInWindow = true;
        cleanup('pulled');
      }
    };

    activeLeverWindow = { onPull: onLeverPull };

    const tickPrompt = () => {
      if (finished) return;
      if (promptBadge) {
        promptBadge.style.display = 'none';
      }
      rafId = requestAnimationFrame(tickPrompt);
    };
    rafId = requestAnimationFrame(tickPrompt);

    const onEnded = () => cleanup(leverPulledInWindow ? 'pulled' : 'missed');
    const onError = () => {
      console.warn('7揃い動画を再生できません（ファイル未配置または非対応形式）。', video.error);
      cleanup('missed');
    };
    const fallbackTimer = setTimeout(() => cleanup(leverPulledInWindow ? 'pulled' : 'missed'), 60000);

    video.addEventListener('ended', onEnded, { once: true });
    video.addEventListener('error', onError, { once: true });

    (async () => {
      await waitForVideoReady(video, 4000);
      if (finished) return;
      const played = await safePlayVideo(video, { allowMutedFallback: true });
      if (!played) {
        onError();
        return;
      }
      if (finished || !soundEnabled || !CONFIG.sevenReachAudioSrc) {
        if (!finished && soundEnabled && !CONFIG.sevenReachAudioSrc) {
          video.muted = false;
        }
        return;
      }
      try {
        const resolvedAudio = new URL(CONFIG.sevenReachAudioSrc, window.location.href).href;
        if (sevenReachAudio.src !== resolvedAudio) {
          sevenReachAudio.src = CONFIG.sevenReachAudioSrc;
        }
        sevenReachAudio.muted = false;
        sevenReachAudio.volume = CONFIG.sevenReachAudioVolume;
        sevenReachAudio.currentTime = 0;
        sevenReachAudio.onended = () => {
          if (finished || !soundEnabled) return;
          activeSevenReachAudioPlaying = false;
          if (!video.ended) {
            video.muted = false;
            safePlayVideo(video, { allowMutedFallback: true });
          }
        };
        sevenReachAudio.play().then(() => {
          if (finished) return;
          activeSevenReachAudioPlaying = true;
          video.muted = true;
        }).catch(() => {
          if (finished) return;
          activeSevenReachAudioPlaying = false;
          video.muted = false;
        });
      } catch (_) {
        activeSevenReachAudioPlaying = false;
        video.muted = false;
      }
    })();
  });

  // レバーを引いた（outcome === 'pulled'）場合のみ後続動画を1回再生
  if (playFollowup && outcome === 'pulled' && CONFIG.leverPullSuccessVideoSrc) {
    await playFollowupVideo(CONFIG.leverPullSuccessVideoSrc);
  }

  overlay.classList.add('hidden');
  overlay.style.display = 'none';
  isSevenReachVideoActive = false;
  if (sevenVideoWasPlayingBgm && soundEnabled) {
    bgmAudio.volume = currentBgmVolume;
    bgmAudio.play().catch(() => {});
  }
}


function jackpot(hitSym = '7', skipStaticReels = false) {
  state.jackpots += 1;
  const enteredFromNormal = state.mode === 'normal';
  const payout = hitSym === '7'
    ? CONFIG.sevenJackpotBalls
    : (enteredFromNormal ? CONFIG.jackpotBalls : rollStJackpotPayout());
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
    let enteredLtNow = false;
    if (hitSym === '7' && !state.isLt) {
      state.isLt = true;
      state.ltUnlocked = true;
      state.stRemaining = CONFIG.ltSpins;
      selectedBgmIndex = CONFIG.ltAutoBgmIndex;
      userOverrodeRushBgm = false;
      enteredLtNow = true;
      saveState();
    } else {
      state.stRemaining = state.isLt ? CONFIG.ltSpins : CONFIG.stSpins;
    }
    jackpot._enteredLtNow = enteredLtNow;
  }

  let bonusLabel = '';
  if (!enteredFromNormal && payout === 6000) bonusLabel = '6000発！';
  else if (!enteredFromNormal && payout === 3000) bonusLabel = '3000発！';

  const message = enteredFromNormal
    ? (state.mode === 'st'
        ? (hitSym === '7' ? '7揃い大当たり！ ST確定突入！' : '初当たり！ ST突入！')
        : '初当たり！ 通常に戻ります')
    : (hitSym === '7'
        ? `${state.isLt ? 'LT突入！' : 'ST中'} 7揃い大当たり！ ${bonusLabel} ${state.isLt ? 'LT継続！' : 'ST継続！'}`.replace('  ', ' ')
        : `${state.isLt ? 'LT' : 'ST'}中大当たり！ ${bonusLabel} ${state.isLt ? 'LT継続！' : 'ST継続！'}`.replace('  ', ' '));

  const heroTitle = '';

  addHistory(`${message} / +${formatNumber(payout)}玉`);
  setHero('JACKPOT', heroTitle, '', true);
  $('spinStatus').textContent = 'JACKPOT';
  if (!skipStaticReels) {
    setReelsStatic([hitSym, hitSym, hitSym]);
  }
}

async function spin(fromAuto = false) {
  // 単発回転は廃止（オート／ゆっくりオートのみ回転可能）
  if (!fromAuto || !autoEnabled || autoMode === 'off') {
    return;
  }
  if (busy) {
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
  const forcePromote = Boolean(currentHold.forcePromoteNormalHit);
  const isSevenHit = !forcePromote && (Boolean(currentHold.forceSevenHit) || (isHit && (
    state.mode === 'st'
      ? Math.random() < CONFIG.sevenHitRatioInSt
      : Math.random() < CONFIG.sevenHitRatioInNormal
  )));

  $('spinStatus').textContent = 'SPINNING';
  setHero('NOW LOADING', '', '');
  startAllReelsSpin();
  render();

  const isSlowAuto = fromAuto && autoMode === 'slow';
  await wait(fromAuto ? (isSlowAuto ? 640 : 340) : 750);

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
  await wait(fromAuto ? (isSlowAuto ? 360 : 190) : 400);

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
    setHero(leftSym === '7' ? 'SUPER CHANCE' : 'CHANCE', '', '');
    $('spinStatus').textContent = 'REACH';
    await wait(fromAuto ? (isSlowAuto ? 760 : 420) : 980);
    if (isHit && leftSym === '7') {
      const willEnterLt = state.mode === 'st' && !state.isLt;
      await playSevenReachVideo({ playFollowup: true });
      if (state.mode === 'normal') {
        await playStEntryVideo();
      } else if (willEnterLt) {
        await playLtEntryVideo();
      }
    }
  } else {
    await wait(fromAuto ? (isSlowAuto ? 310 : 160) : 360);
  }

  // 中央停止
  if (isHit) {
    if (leftSym === '7') {
      jackpot('7', true);
    } else {
      setReelValue(1, leftSym);
      setReelReach(0, false);
      setReelReach(2, false);
      setHero('JACKPOT', '', '', true);
      $('spinStatus').textContent = 'JACKPOT';
      await wait(fromAuto ? (isSlowAuto ? 620 : 380) : 850);

      const shouldPromote = forcePromote || (Math.random() < CONFIG.normalHitPromoteToSevenRate);
      if (shouldPromote) {
        const entersRushAfterPromote = state.mode === 'st' || (Math.random() < CONFIG.stEntryRate);
        if (entersRushAfterPromote) {
          const willEnterLt = state.mode === 'st' && !state.isLt;
          await playSevenReachVideo({ playFollowup: true });
          if (state.mode === 'normal') {
            await playStEntryVideo();
          } else if (willEnterLt) {
            await playLtEntryVideo();
          }
          setReelsStatic(['7', '7', '7']);
          const wasLt = state.isLt;
          state.mode = 'st';
          if (!wasLt) {
            state.isLt = true;
            state.ltUnlocked = true;
            selectedBgmIndex = CONFIG.ltAutoBgmIndex;
            userOverrodeRushBgm = false;
          }
          state.stRemaining = state.isLt ? CONFIG.ltSpins : CONFIG.stSpins;
          rushBgmUnlocked = true;
          state.jackpots += 1;
          state.balls += CONFIG.sevenJackpotBalls;
          addHistory(`昇格 7揃い大当たり！ ST確定突入！ / +${formatNumber(CONFIG.sevenJackpotBalls)}玉`);
          setHero('JACKPOT', '', '', true);
          $('spinStatus').textContent = 'JACKPOT';
        } else {
          // ラッシュに入らない場合は演出なし（通常大当たり扱い）
          jackpot(leftSym, false);
        }
      } else {
        const wasNormalMode = state.mode === 'normal';
        jackpot(leftSym, false);
        if (wasNormalMode && state.mode === 'st') {
          await playStEntryVideo();
        }
      }
    }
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
      state.isLt = false;
      state.stRemaining = 0;
      setHero('ST END', 'ST終了', '');
    }
  }

  if (holdQueue.length > 0) holdQueue.shift();

  $('hero').classList.remove('flash');
  busy = false;
  if (autoEnabled && autoMode !== 'off') {
    scheduleHoldFill(false);
  }
  saveState();
  render();

  if (autoEnabled && state.mode === 'normal' && state.balls < CONFIG.costPerSpin && holdQueue.length === 0 && !holdFillTimer) {
    stopAuto();
  }
}

$('spinButton')?.addEventListener('click', () => spin(false));
$('autoButton').addEventListener('click', startAuto);
$('soundButton').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  $('soundButton').textContent = soundEnabled ? '🔊 音 ON' : '🔇 音 OFF';
  $('soundButton').setAttribute('aria-pressed', String(soundEnabled));
  if (soundEnabled) {
    ensureAudio();
    unlockSevenReachAudio();
    unlockLeverPullAudio();
    try {
      redHoldAudio.load();
      goldHoldAudio.load();
      hachiguruiHitAudio.load();
      actionSoundAudio.load();
    } catch (_) {}
  }
  updateBgm();
  syncActiveSevenReachAudio();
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
$('resetButton')?.addEventListener('click', () => {
  const ok = window.confirm('持ち玉・回転数・大当たり履歴・現在の状況を初期化します。よろしいですか？');
  if (!ok) return;
  stopAuto();
  busy = false;
  holdQueue = [];
  try {
    localStorage.removeItem(CONFIG.storageKey);
  } catch (_) {}
  state = freshState();
  rushBgmUnlocked = false;
  selectedBgmIndex = 0;
  previousMode = 'normal';
  userOverrodeRushBgm = false;
  isSevenReachVideoActive = false;
  try {
    bgmAudio.pause();
    bgmAudio.currentTime = 0;
  } catch (_) {}
  syncBgmBgVideo(null, false);
  saveState();
  setReelsStatic(['1', '7', '9']);
  setHero('THE JOURNEY BEGINS', '', '');
  const statusEl = $('spinStatus');
  if (statusEl) statusEl.textContent = 'READY';
  render();
});
window.addEventListener('beforeunload', saveState);
function injectCabinetPartsStyles() {
  if ($('cabinetPartsStyle')) return;
  const style = document.createElement('style');
  style.id = 'cabinetPartsStyle';
  style.textContent = `
    #spinButton { display: none !important; }

    /* 筐体ラッパー（基準） */
    .cabinet-shell,
    .cabinet,
    .cabinet-wrap {
      position: relative;
      overflow: hidden;
    }

    /* 筐体画像を液晶より前面に重ねる（中央の透過窓から映像が見える構造） */
    .cabinet-frame,
    .cabinet-img,
    img[src*="cabinet.png"] {
      position: relative;
      z-index: 15 !important;
      pointer-events: none;
      display: block;
      width: 100%;
      height: auto;
    }

    /* PCでもスマホと同じ縦長筐体レイアウトを維持 */
    .cabinet-shell,
    .cabinet,
    .cabinet-wrap,
    .app,
    .game-wrap,
    main {
      max-width: 520px !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }

    /* 映像（液晶）枠を筐体の透過窓に合わせ、保留ランプが枠下に隠れないよう配置 */
    .cabinet-lcd {
      position: absolute !important;
      z-index: 5 !important;
      top: 17.5% !important;
      left: 15.5% !important;
      width: 70% !important;
      height: 49% !important;
      border-radius: 22px !important;
      overflow: hidden !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background: radial-gradient(circle at 50% 45%, #161d34 0%, #090d1a 100%) !important;
      box-shadow: inset 0 0 24px rgba(0, 0, 0, 0.75) !important;
      border: 0 !important;
    }

    /* 液晶内の図柄リールを「妖怪学校」ロゴを避けつつ窓の中央へ揃える */
    .cabinet-lcd .reels,
    .cabinet-lcd .reel-row,
    .cabinet-lcd .reel-area {
      position: relative !important;
      z-index: 2 !important;
      width: 74% !important;
      margin: 0 auto !important;
      left: 0 !important;
      transform: translateX(4%) translateY(-6%) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
    }

    /* 上部にはみ出る文字＆READY表示を非表示 */
    .cabinet-lcd .hero,
    .cabinet-lcd .lcd-header,
    .hero,
    .lcd-header,
    #heroKicker,
    #heroTitle,
    #heroMessage,
    #spinStatus,
    .spin-status,
    .status-badge {
      display: none !important;
    }

    /* 保留ランプを液晶内の視認できる下部位置（筐体枠のすぐ上）に配置 */
    .cabinet-lcd .hold-bar {
      position: absolute !important;
      bottom: 8.5% !important;
      left: 46% !important;
      transform: translateX(-50%) !important;
      z-index: 16 !important;
    }

    /* BGMセレクターを保留ランプのすぐ上・右寄りに配置（過度の見切れを防止） */
    .cabinet-lcd .bgm-bar,
    .cabinet-lcd .bgm-control,
    .cabinet-lcd .bgm-select-wrap {
      position: absolute !important;
      left: auto !important;
      right: 2% !important;
      bottom: 20% !important;
      z-index: 16 !important;
      width: auto !important;
      max-width: 72% !important;
      white-space: nowrap !important;
      transform: scale(0.58);
      transform-origin: right bottom;
    }

    /* 7揃い動画オーバーレイは必ず .cabinet-lcd 内に固定（fixed禁止でスクロールズレを完全防止） */
    #sevenReachOverlay {
      position: absolute !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      transform: none !important;
      border-radius: inherit !important;
      z-index: 40 !important;
    }

    /* ボタン・レバー（筐体の前面にピッタリ重ねる） */
    .cabinet-overlay-part {
      position: absolute;
      border: 0;
      padding: 0;
      background: transparent;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      touch-action: manipulation;
      z-index: 25 !important;
      transition: transform 0.08s ease, filter 0.12s ease;
    }
    .cabinet-overlay-part img {
      display: block;
      width: 100%;
      height: auto;
      pointer-events: none;
    }

    /* ボタン位置：筐体下中央の青い三角ボタンにピッタリ合わせる */
    .cabinet-overlay-button {
      left: 50%;
      top: 66.2%;
      width: 17.8%;
      transform: translate(-50%, 0);
    }
    .cabinet-overlay-button.is-pressed,
    .cabinet-overlay-button:active {
      transform: translate(-50%, 8%) scale(0.93);
      filter: brightness(1.38) drop-shadow(0 0 12px rgba(80, 220, 255, 0.95));
    }

    /* レバー位置：ボタン直下のY字シルバーレバーにピッタリ合わせる */
    .cabinet-overlay-lever {
      left: 50%;
      top: 72.8%;
      width: 22.8%;
      transform-origin: center 72%;
      transform: translate(-50%, 0);
    }
    .cabinet-overlay-lever.is-pulled,
    .cabinet-overlay-lever:active {
      transform: translate(-50%, 10%) scale(0.96, 1.05) perspective(300px) rotateX(24deg);
      filter: brightness(1.25) drop-shadow(0 6px 14px rgba(80, 220, 255, 0.8));
    }

    /* PC表示時のみカスタム位置を赤枠（BGMセレクターのすぐ上）に配置 */
    @media (min-width: 601px) {
      .cabinet-lcd #stCustomControl,
      #stCustomControl {
        bottom: 26.8% !important;
        right: 2% !important;
        transform: scale(0.58) !important;
        transform-origin: right bottom !important;
      }
    }

    /* LT中・ハチグルイカスタム時：当たり確定保留の強調発光 */
    .hold-lamp.hachigurui-hit-glow {
      position: relative;
      border-radius: 999px;
      animation: hachiguruiHitPulse 0.72s ease-in-out infinite alternate !important;
      z-index: 20;
    }
    .hold-lamp.hachigurui-hit-glow::after {
      content: "";
      position: absolute;
      inset: -5px;
      border-radius: 999px;
      border: 2px solid #fff59d;
      box-shadow:
        0 0 12px #ff1744,
        0 0 24px #ffea00,
        inset 0 0 10px rgba(255, 255, 255, 0.9);
      pointer-events: none;
    }
    @keyframes hachiguruiHitPulse {
      0% {
        transform: scale(1.06);
        filter: brightness(1.35) saturate(1.4) drop-shadow(0 0 8px rgba(255, 23, 68, 0.95));
      }
      100% {
        transform: scale(1.24);
        filter: brightness(1.9) saturate(1.85) drop-shadow(0 0 18px rgba(255, 234, 0, 1));
      }
    }
  `;
  document.head.appendChild(style);
}

function setupCabinetHardware() {
  injectCabinetPartsStyles();

  // 筐体画像を差し替え
  const cabinetImg = document.querySelector('.cabinet-frame, .cabinet-img, img[src*="cabinet"]');
  if (cabinetImg && cabinetImg.tagName === 'IMG') {
    cabinetImg.src = CONFIG.cabinetImageSrc;
  }

  const host = (cabinetImg && cabinetImg.parentElement) || document.querySelector('.cabinet-shell, .cabinet, .cabinet-wrap');
  if (!host) return;
  if (getComputedStyle(host).position === 'static') {
    host.style.position = 'relative';
  }

  // ボタン追加
  if (!$('cabinetActionButton')) {
    const btn = document.createElement('button');
    btn.id = 'cabinetActionButton';
    btn.type = 'button';
    btn.className = 'cabinet-overlay-part cabinet-overlay-button';
    btn.setAttribute('aria-label', 'プッシュボタン');
    const img = document.createElement('img');
    img.src = CONFIG.cabinetButtonImageSrc;
    img.alt = 'ボタン';
    btn.appendChild(img);

    const pressStart = () => btn.classList.add('is-pressed');
    const pressEnd = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerdown', pressStart);
    btn.addEventListener('pointerup', pressEnd);
    btn.addEventListener('pointerleave', pressEnd);
    btn.addEventListener('pointercancel', pressEnd);
    btn.addEventListener('click', () => {
      pressStart();
      setTimeout(pressEnd, 140);
      playActionSound();
    });
    host.appendChild(btn);
  }

  // レバー追加
  if (!$('cabinetActionLever')) {
    const lever = document.createElement('button');
    lever.id = 'cabinetActionLever';
    lever.type = 'button';
    lever.className = 'cabinet-overlay-part cabinet-overlay-lever';
    lever.setAttribute('aria-label', 'レバー');
    const img = document.createElement('img');
    img.src = CONFIG.cabinetLeverImageSrc;
    img.alt = 'レバー';
    lever.appendChild(img);

    let leverHoldInterval = null;
    let leverHoldTimeout = null;
    let suppressNextClick = false;

    const fireLeverPulse = () => {
      lever.classList.remove('is-pulled');
      void lever.offsetWidth;
      lever.classList.add('is-pulled');
      playActionSound();
      triggerLeverActionCallback();
      setTimeout(() => {
        if (!leverHoldInterval) {
          lever.classList.remove('is-pulled');
        }
      }, 110);
    };

    const stopLeverHold = () => {
      if (leverHoldTimeout) {
        clearTimeout(leverHoldTimeout);
        leverHoldTimeout = null;
      }
      if (leverHoldInterval) {
        clearInterval(leverHoldInterval);
        leverHoldInterval = null;
      }
      lever.classList.remove('is-pulled');
    };

    const pullStart = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      stopLeverHold();
      suppressNextClick = true;
      fireLeverPulse();
      leverHoldTimeout = setTimeout(() => {
        leverHoldInterval = setInterval(fireLeverPulse, 130);
      }, 240);
    };

    const pullEnd = () => {
      stopLeverHold();
      setTimeout(() => { suppressNextClick = false; }, 0);
    };

    lever.addEventListener('pointerdown', pullStart);
    lever.addEventListener('pointerup', pullEnd);
    lever.addEventListener('pointerleave', pullEnd);
    lever.addEventListener('pointercancel', pullEnd);
    window.addEventListener('pointerup', stopLeverHold);
    lever.addEventListener('click', () => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      fireLeverPulse();
    });
    host.appendChild(lever);
  }
}

function ensureBgmVolumeControl() {
  if ($('bgmVolumeControl')) return;

  const anchor = $('soundButton') || $('bgmSelect');
  if (!anchor || !anchor.parentNode) return;

  const wrap = document.createElement('div');
  wrap.id = 'bgmVolumeControl';
  wrap.className = 'bgm-volume-control';
  wrap.style.cssText = [
    'display:inline-flex',
    'align-items:center',
    'gap:6px',
    'padding:4px 10px',
    'border-radius:999px',
    'background:rgba(18,24,48,0.72)',
    'border:1px solid rgba(125,234,255,0.35)',
    'color:#dbe4ff',
    'font-size:11px',
    'vertical-align:middle',
    'white-space:nowrap'
  ].join(';');

  const label = document.createElement('label');
  label.htmlFor = 'bgmVolumeSlider';
  label.textContent = 'BGM';
  label.style.cssText = 'font-weight:700;letter-spacing:0.04em;color:#7deaff;';

  const slider = document.createElement('input');
  slider.id = 'bgmVolumeSlider';
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.step = '1';
  slider.value = String(Math.round(currentBgmVolume * 100));
  slider.setAttribute('aria-label', 'BGM音量');
  slider.style.cssText = 'width:76px;accent-color:#7deaff;cursor:pointer;margin:0;';

  const valueText = document.createElement('span');
  valueText.id = 'bgmVolumeValue';
  valueText.textContent = `${slider.value}%`;
  valueText.style.cssText = 'min-width:30px;text-align:right;font-variant-numeric:tabular-nums;';

  slider.addEventListener('input', (e) => {
    const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    currentBgmVolume = pct / 100;
    bgmAudio.volume = currentBgmVolume;
    valueText.textContent = `${pct}%`;
    saveState();
  });

  wrap.appendChild(label);
  wrap.appendChild(slider);
  wrap.appendChild(valueText);

  if (anchor.nextSibling) {
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
  } else {
    anchor.parentNode.appendChild(wrap);
  }
}

populateBgmSelect();
ensureBgmVolumeControl();
buildReelStrips();
ensureAutoControls();
setupCabinetHardware();
ensureDevDock();
setReelsStatic(['1', '7', '9']);
render();
syncAutoButtonsUI();