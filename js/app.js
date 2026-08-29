// Initialize Lucide Icons
lucide.createIcons();

/* =========================================================================
 * 1. BREATHING PATTERNS & GUIDANCE REPOSITORY
 * ========================================================================= */
const BREATH_PATTERNS = {
  box: {
    name: 'Box Breathing (4-4-4-4)',
    phases: [
      { name: 'หายใจเข้าช้าๆ', sub: 'Inhale Slowly', duration: 4, type: 'in' },
      { name: 'กลั้นลมหายใจ', sub: 'Hold Breath', duration: 4, type: 'hold-in' },
      { name: 'ผ่อนลมหายใจออก', sub: 'Exhale Smoothly', duration: 4, type: 'out' },
      { name: 'พักสงบนิ่ง', sub: 'Rest & Pause', duration: 4, type: 'hold-out' }
    ]
  },
  calm: {
    name: '4-7-8 Relaxing Breath',
    phases: [
      { name: 'หายใจเข้า', sub: 'Inhale', duration: 4, type: 'in' },
      { name: 'กลั้นลมหายใจนิ่ง', sub: 'Hold Gently', duration: 7, type: 'hold-in' },
      { name: 'เป่าลมหายใจออกช้าๆ', sub: 'Exhale Fully', duration: 8, type: 'out' }
    ]
  },
  balance: {
    name: 'Deep Calm (Coherent 5-5)',
    phases: [
      { name: 'หายใจเข้าลึกๆ', sub: 'Deep Inhale', duration: 5, type: 'in' },
      { name: 'หายใจออกยาวๆ', sub: 'Deep Exhale', duration: 5, type: 'out' }
    ]
  },
  custom: {
    name: 'Custom Pattern',
    phases: [
      { name: 'หายใจเข้า', sub: 'Inhale', duration: 4, type: 'in' },
      { name: 'กลั้นลมหายใจ', sub: 'Hold', duration: 4, type: 'hold-in' },
      { name: 'หายใจออก', sub: 'Exhale', duration: 4, type: 'out' },
      { name: 'พักสงบนิ่ง', sub: 'Rest', duration: 4, type: 'hold-out' }
    ]
  }
};

const MINDFUL_TIPS = [
  "ผ่อนคลายกล้ามเนื้อใบหน้า หน้าผาก และหัวไหล่...",
  "รับรู้สัมผัสของลมหายใจที่กระทบปลายจมูกในวินาทีนี้",
  "หากมีความคิดผุดขึ้นมา เพียงรับรู้แล้วปล่อยให้ลอยผ่านไป",
  "สัมผัสความอบอุ่น ชุ่มชื้น และเสียงเปียโนแจ๊สอันนุ่มนวล",
  "คุณปลอดภัยดีในปัจจุบันขณะนี้...",
  "ไม่มีสิ่งใดต้องรีบร้อน ปล่อยให้ลมหายใจไหลเวียนตามธรรมชาติ"
];

let activePatternKey = 'box';
let isBreathingActive = false;
let breathStartTime = 0;
let breathCycle = 0;
let currentPhaseIndex = -1;
let breathAnimId = null;

// Session Timer State (0 = unlimited)
let sessionTargetSeconds = 0;
let sessionElapsedSeconds = 0;
let sessionTimerInterval = null;

/* =========================================================================
 * 2. REAL ACOUSTIC JAZZ AUDIO SYSTEM (Fail-Safe Dual-Engine)
 * ========================================================================= */
const JAZZ_TRACKS = [
  {
    title: 'Saxophone Sunset Jazz',
    url: 'https://cdn.pixabay.com/download/audio/2022/11/06/audio_c97e793cb7.mp3?filename=smooth-jazz-saxophone-126245.mp3',
    fallback: 'https://ia801503.us.archive.org/15/items/smooth-jazz-saxophone-collection/Smooth_Sax_Breeze.mp3'
  },
  {
    title: 'Midnight Muted Trumpet',
    url: 'https://cdn.pixabay.com/download/audio/2023/04/10/audio_b2829396e1.mp3?filename=relaxing-jazz-trumpet-145638.mp3',
    fallback: 'https://ia801602.us.archive.org/11/items/chill-jazz-trumpet-relaxing/Chill_Jazz_Trumpet.mp3'
  },
  {
    title: 'Velvet Tenor Sax Cafe',
    url: 'https://cdn.pixabay.com/download/audio/2021/08/04/audio_34b35e6c1e.mp3?filename=jazz-cafe-saxophone-11234.mp3',
    fallback: 'https://ia801908.us.archive.org/5/items/acoustic-cafe-jazz-trio/Velvet_Tenor_Cafe.mp3'
  }
];

let currentTrackIndex = 0;
const bgmAudio = document.getElementById('bgmAudio');
let isBgmPlaying = false;
let audioCtx = null;
let masterGain = null;
let jazzSynthGain = null;
let rainGain = null;
let bgmFadeInterval = null;
let jazzChordTimer = null;

function fadeAudio(targetVol, durationMs = 1800, onComplete = null) {
  if (bgmFadeInterval) clearInterval(bgmFadeInterval);
  const startVol = bgmAudio.volume;
  const startTime = Date.now();

  bgmFadeInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    bgmAudio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * ease));
    
    if (jazzSynthGain && audioCtx) {
      jazzSynthGain.gain.setValueAtTime((targetVol * 0.45) * ease, audioCtx.currentTime);
    }

    if (progress >= 1) {
      clearInterval(bgmFadeInterval);
      bgmFadeInterval = null;
      if (onComplete) onComplete();
    }
  }, 25);
}

function initAudioEngine() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.7, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);

    // Acoustic Jazz Harmony Pad Synthesizer (Zero-failure Web Audio sound)
    setupJazzHarmonySynth();

    // Forest Rain Ambience
    setupForestRainSynth();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  if (!bgmAudio.src) {
    loadTrackSource(currentTrackIndex);
  }
  
  playBgmWithFadeIn();
}

function loadTrackSource(index) {
  bgmAudio.src = JAZZ_TRACKS[index].url;
  bgmAudio.onerror = () => {
    console.log("Primary track load failed, switching to reliable fallback stream...");
    if (JAZZ_TRACKS[index].fallback && bgmAudio.src !== JAZZ_TRACKS[index].fallback) {
      bgmAudio.src = JAZZ_TRACKS[index].fallback;
      bgmAudio.play().catch(e => console.log('Fallback stream notice:', e));
    }
  };
}

function setupJazzHarmonySynth() {
  jazzSynthGain = audioCtx.createGain();
  jazzSynthGain.gain.setValueAtTime(0.35, audioCtx.currentTime);
  jazzSynthGain.connect(masterGain);

  // Procedural Warm Jazz Chord Progression (Cmaj9 -> Am9 -> Dm9 -> G13)
  const jazzChords = [
    [130.81, 164.81, 196.00, 246.94, 293.66], // Cmaj9
    [110.00, 146.83, 174.61, 220.00, 261.63], // Am9
    [146.83, 174.61, 220.00, 261.63, 329.63], // Dm9
    [98.00, 146.83, 185.00, 220.00, 261.63]   // G13
  ];
  let chordStep = 0;

  function triggerNextJazzChord() {
    if (!isBgmPlaying || !audioCtx) return;
    const now = audioCtx.currentTime;
    const chord = jazzChords[chordStep % jazzChords.length];
    chordStep++;

    // Warm electric piano / brass filter
    const chordFilter = audioCtx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(550, now);
    chordFilter.Q.setValueAtTime(2.5, now);
    chordFilter.connect(jazzSynthGain);

    chord.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = idx === 0 ? 'sine' : (idx % 2 === 0 ? 'triangle' : 'sine');
      osc.frequency.setValueAtTime(freq, now);

      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.045 / (idx + 1), now + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 5.5);

      osc.connect(g);
      g.connect(chordFilter);

      osc.start(now);
      osc.stop(now + 6.0);
    });

    // Acoustic Upright Bass Note
    const bassOsc = audioCtx.createOscillator();
    const bassGain = audioCtx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord[0] * 0.5, now);
    bassGain.gain.setValueAtTime(0, now);
    bassGain.gain.linearRampToValueAtTime(0.12, now + 0.1);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
    bassOsc.connect(bassGain);
    bassGain.connect(masterGain);
    bassOsc.start(now);
    bassOsc.stop(now + 5.0);
  }

  clearInterval(jazzChordTimer);
  jazzChordTimer = setInterval(triggerNextJazzChord, 4500);
  triggerNextJazzChord();
}

function playBgmWithFadeIn() {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  const targetVol = (parseInt(document.getElementById('sliderBgmVol')?.value) || 70) / 100;
  bgmAudio.volume = 0;

  isBgmPlaying = true;
  updateSoundControlsUI();

  bgmAudio.play().then(() => {
    fadeAudio(targetVol, 2000);
  }).catch(err => {
    console.log('HTML5 stream notice (Web Audio Jazz is harmonizing):', err);
    if (jazzSynthGain && audioCtx) {
      jazzSynthGain.gain.setValueAtTime(targetVol * 0.5, audioCtx.currentTime);
    }
  });
}

function pauseBgmWithFadeOut() {
  fadeAudio(0, 800, () => {
    bgmAudio.pause();
    isBgmPlaying = false;
    updateSoundControlsUI();
  });
}

function switchJazzTrack(index) {
  currentTrackIndex = index;
  [0, 1, 2].forEach(i => {
    const btn = document.getElementById(`btnTrack${i}`);
    if (i === index) {
      btn.className = 'py-2.5 px-2 rounded-xl bg-accentGreen text-baseDark font-semibold text-[11px] font-thai transition cursor-pointer text-center';
    } else {
      btn.className = 'py-2.5 px-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-[11px] font-thai transition cursor-pointer text-center';
    }
  });

  document.getElementById('headerJazzStatus').textContent = JAZZ_TRACKS[index].title;
  
  fadeAudio(0, 400, () => {
    loadTrackSource(index);
    playBgmWithFadeIn();
  });

  showToast(`🎷 กำลังบรรเลง: ${JAZZ_TRACKS[index].title}`);
}

function setupForestRainSynth() {
  rainGain = audioCtx.createGain();
  rainGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  rainGain.connect(masterGain);

  const bufferSize = audioCtx.sampleRate * 4;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    output[i] = (lastOut + (0.02 * white)) / 1.02;
    lastOut = output[i];
    output[i] *= 3.5;
  }

  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  noiseSource.loop = true;

  const bandpass = audioCtx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(1100, audioCtx.currentTime);
  bandpass.Q.setValueAtTime(0.9, audioCtx.currentTime);

  noiseSource.connect(bandpass);
  bandpass.connect(rainGain);
  noiseSource.start();
}

function strikeBell(freq = 432, duration = 4.5) {
  if (!audioCtx) initAudioEngine();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const now = audioCtx.currentTime;
  const bellMaster = audioCtx.createGain();
  bellMaster.gain.setValueAtTime(0.45, now);
  bellMaster.connect(masterGain || audioCtx.destination);

  const partials = [
    { f: freq, g: 0.7, decay: duration },
    { f: freq * 2.01, g: 0.4, decay: duration * 0.8 },
    { f: freq * 3.02, g: 0.25, decay: duration * 0.6 },
    { f: freq * 4.18, g: 0.15, decay: duration * 0.4 }
  ];

  partials.forEach(p => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.f, now);

    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(p.g, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

    osc.connect(g);
    g.connect(bellMaster);

    osc.start(now);
    osc.stop(now + p.decay + 0.1);
  });
}

function updateSoundControlsUI() {
  const icon = document.getElementById('btnAllAudioIcon');
  const text = document.getElementById('btnAllAudioText');
  const headerIcon = document.getElementById('headerSoundIcon');

  if (isBgmPlaying) {
    icon.setAttribute('data-lucide', 'volume-2');
    text.textContent = 'หยุดเสียงดนตรีชั่วคราว';
    headerIcon.setAttribute('data-lucide', 'music');
  } else {
    icon.setAttribute('data-lucide', 'volume-x');
    text.textContent = 'เปิดเสียงดนตรี Acoustic Jazz';
    headerIcon.setAttribute('data-lucide', 'volume-x');
  }
  lucide.createIcons();
}

document.getElementById('btnToggleAllAudio').addEventListener('click', () => {
  if (isBgmPlaying) {
    pauseBgmWithFadeOut();
    if (masterGain && audioCtx) masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
  } else {
    initAudioEngine();
    playBgmWithFadeIn();
    if (masterGain && audioCtx) masterGain.gain.setValueAtTime(document.getElementById('sliderBgmVol').value / 100, audioCtx.currentTime);
  }
  updateSoundControlsUI();
});

/* =========================================================================
 * 3. PROCEDURAL LENS BOKEH CANVAS SIMULATION (Soft Green & Mint Orbs)
 * ========================================================================= */
const bokehCanvas = document.getElementById('bokehCanvas');
const bokehCtx = bokehCanvas.getContext('2d');
let bokehOrbs = [];

function resizeBokehCanvas() {
  bokehCanvas.width = window.innerWidth;
  bokehCanvas.height = window.innerHeight;
  bokehOrbs = [];
  const numOrbs = Math.floor((window.innerWidth * window.innerHeight) / 28000) + 12;
  for (let i = 0; i < numOrbs; i++) {
    bokehOrbs.push({
      x: Math.random() * bokehCanvas.width,
      y: Math.random() * bokehCanvas.height,
      radius: Math.random() * 45 + 20,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -(Math.random() * 0.4 + 0.1),
      alpha: Math.random() * 0.2 + 0.05,
      color: Math.random() > 0.4 ? 'rgba(72, 187, 120,' : (Math.random() > 0.5 ? 'rgba(167, 215, 197,' : 'rgba(56, 161, 105,')
    });
  }
}

function renderBokeh() {
  bokehCtx.clearRect(0, 0, bokehCanvas.width, bokehCanvas.height);
  const w = bokehCanvas.width;
  const h = bokehCanvas.height;

  for (let b of bokehOrbs) {
    b.x += b.vx;
    b.y += b.vy;

    if (b.y < -b.radius) b.y = h + b.radius;
    if (b.x < -b.radius) b.x = w + b.radius;
    if (b.x > w + b.radius) b.x = -b.radius;

    const grad = bokehCtx.createRadialGradient(b.x, b.y, b.radius * 0.1, b.x, b.y, b.radius);
    grad.addColorStop(0, `${b.color} ${b.alpha * 1.5})`);
    grad.addColorStop(0.6, `${b.color} ${b.alpha * 0.8})`);
    grad.addColorStop(1, `${b.color} 0)`);

    bokehCtx.fillStyle = grad;
    bokehCtx.beginPath();
    bokehCtx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    bokehCtx.fill();
  }

  requestAnimationFrame(renderBokeh);
}

/* =========================================================================
 * 4. ONBOARDING SEQUENCE
 * ========================================================================= */
const introOverlay = document.getElementById('introOverlay');
const mainSanctuary = document.getElementById('mainSanctuary');
const introText = document.getElementById('introText');
const introSubText = document.getElementById('introSubText');
const introBtnContainer = document.getElementById('introBtnContainer');
const introAudioNotice = document.getElementById('introAudioNotice');

window.addEventListener('DOMContentLoaded', () => {
  resizeBokehCanvas();
  renderBokeh();
  window.addEventListener('resize', resizeBokehCanvas);

  setTimeout(() => { introText?.classList.remove('opacity-0'); }, 400);
  setTimeout(() => { introSubText?.classList.remove('opacity-0'); }, 1200);
  setTimeout(() => { 
    introBtnContainer?.classList.remove('opacity-0'); 
    introAudioNotice?.classList.remove('opacity-0');
  }, 2000);

  initBreathCanvas();
});

document.getElementById('btnEnterSanctuary')?.addEventListener('click', () => {
  initAudioEngine();
  strikeBell(384, 5.0);

  introOverlay.style.opacity = '0';
  introOverlay.style.transform = 'scale(1.05)';
  introOverlay.style.filter = 'blur(12px)';
  introOverlay.style.pointerEvents = 'none';

  setTimeout(() => {
    introOverlay.remove();
    mainSanctuary.classList.remove('opacity-0', 'pointer-events-none');
    mainSanctuary.classList.add('opacity-100');
    showToast("ยินดีต้อนรับสู่ SatiVerse — Forest Calm & Chill Jazz");
  }, 1000);
});

/* =========================================================================
 * 5. ORGANIC FLUID BREATHING PACER (CANVAS IN LUSH GREEN)
 * ========================================================================= */
const breathCanvas = document.getElementById('breathCanvas');
const breathCtx = breathCanvas?.getContext('2d');

function initBreathCanvas() {
  if (breathCtx) drawBreathCircle(0.5);
}

function drawBreathCircle(progressRadius) {
  if (!breathCtx) return;
  breathCtx.clearRect(0, 0, breathCanvas.width, breathCanvas.height);
  const cx = breathCanvas.width / 2;
  const cy = breathCanvas.height / 2;
  const baseR = 90;
  const maxR = 165;
  const currentR = baseR + (maxR - baseR) * progressRadius;

  // Outer Lens Glow Diffusion in Fresh Emerald Green & Pastel Mint
  const outerGlow = breathCtx.createRadialGradient(cx, cy, currentR * 0.5, cx, cy, currentR + 45);
  outerGlow.addColorStop(0, 'rgba(72, 187, 120, 0.45)');
  outerGlow.addColorStop(0.5, 'rgba(56, 161, 105, 0.25)');
  outerGlow.addColorStop(0.8, 'rgba(167, 215, 197, 0.1)');
  outerGlow.addColorStop(1, 'transparent');
  breathCtx.fillStyle = outerGlow;
  breathCtx.beginPath();
  breathCtx.arc(cx, cy, currentR + 45, 0, Math.PI * 2);
  breathCtx.fill();

  // Specular Highlight Outer Glass Ring
  breathCtx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  breathCtx.lineWidth = 2.5;
  breathCtx.beginPath();
  breathCtx.arc(cx, cy, currentR, 0, Math.PI * 2);
  breathCtx.stroke();

  // Inner Ambient Forest Glass Core
  const coreGrad = breathCtx.createRadialGradient(cx, cy, 10, cx, cy, currentR);
  coreGrad.addColorStop(0, 'rgba(72, 187, 120, 0.45)');
  coreGrad.addColorStop(0.7, 'rgba(18, 32, 24, 0.8)');
  coreGrad.addColorStop(1, 'rgba(8, 13, 10, 0.95)');
  breathCtx.fillStyle = coreGrad;
  breathCtx.beginPath();
  breathCtx.arc(cx, cy, currentR - 2, 0, Math.PI * 2);
  breathCtx.fill();

  // Soft Floating Spores on Glass Ring
  const time = Date.now() * 0.002;
  for (let i = 0; i < 6; i++) {
    const angle = time + (i * Math.PI / 3);
    const px = cx + Math.cos(angle) * currentR;
    const py = cy + Math.sin(angle) * currentR;
    breathCtx.fillStyle = '#48BB78';
    breathCtx.shadowColor = '#48BB78';
    breathCtx.shadowBlur = 10;
    breathCtx.beginPath();
    breathCtx.arc(px, py, 2.5, 0, Math.PI * 2);
    breathCtx.fill();
  }
  breathCtx.shadowBlur = 0;
}

function updateBreathingLoop() {
  if (!isBreathingActive) return;

  const pattern = BREATH_PATTERNS[activePatternKey];
  const phases = pattern.phases;
  const totalPatternDuration = phases.reduce((sum, p) => sum + p.duration, 0);
  
  const elapsed = (Date.now() - breathStartTime) / 1000;
  const currentCycleTime = elapsed % totalPatternDuration;

  let accumulatedTime = 0;
  let targetPhase = phases[0];
  let phaseIndex = 0;
  let phaseTime = 0;

  for (let i = 0; i < phases.length; i++) {
    if (currentCycleTime >= accumulatedTime && currentCycleTime < accumulatedTime + phases[i].duration) {
      targetPhase = phases[i];
      phaseIndex = i;
      phaseTime = currentCycleTime - accumulatedTime;
      break;
    }
    accumulatedTime += phases[i].duration;
  }

  // Phase Change Trigger (Singing Bowl Chime & Tip Update)
  if (phaseIndex !== currentPhaseIndex) {
    currentPhaseIndex = phaseIndex;
    if (document.getElementById('chkBreathAudioCues')?.checked) {
      if (targetPhase.type === 'in') strikeBell(432, 3.8);
      else if (targetPhase.type === 'out') strikeBell(324, 4.0);
      else strikeBell(216, 2.8);
    }

    if (targetPhase.type === 'in') {
      const randomTip = MINDFUL_TIPS[Math.floor(Math.random() * MINDFUL_TIPS.length)];
      document.getElementById('breathGuidanceTip').textContent = `"${randomTip}"`;
    }
  }

  // Cycles
  const completedCycles = Math.floor(elapsed / totalPatternDuration);
  if (completedCycles !== breathCycle) {
    breathCycle = completedCycles;
    document.getElementById('breathCycleCount').textContent = breathCycle;
  }

  // Progress
  const phaseProgress = phaseTime / targetPhase.duration;
  let radiusProgress = 0.5;

  if (targetPhase.type === 'in') {
    radiusProgress = phaseProgress;
  } else if (targetPhase.type === 'hold-in') {
    radiusProgress = 1.0;
  } else if (targetPhase.type === 'out') {
    radiusProgress = 1.0 - phaseProgress;
  } else if (targetPhase.type === 'hold-out') {
    radiusProgress = 0.0;
  }

  document.getElementById('breathPhaseTitle').textContent = targetPhase.name;
  document.getElementById('breathPhaseSub').textContent = targetPhase.sub;
  document.getElementById('breathTimerNum').textContent = Math.ceil(targetPhase.duration - phaseTime);

  drawBreathCircle(radiusProgress);
  breathAnimId = requestAnimationFrame(updateBreathingLoop);
}

function startBreathing() {
  initAudioEngine();
  isBreathingActive = true;
  breathStartTime = Date.now();
  currentPhaseIndex = -1;
  document.getElementById('breathBtnLabel').textContent = 'หยุดชั่วคราว';
  document.getElementById('breathPlayIcon')?.setAttribute('data-lucide', 'pause');
  document.getElementById('mindfulStatusText').textContent = 'กำลังฝึกกำหนดลมหายใจตามจังหวะ';
  lucide.createIcons();
  updateBreathingLoop();

  startSessionTimer();
}

function pauseBreathing() {
  isBreathingActive = false;
  cancelAnimationFrame(breathAnimId);
  document.getElementById('breathBtnLabel').textContent = 'ทำต่อ';
  document.getElementById('breathPlayIcon')?.setAttribute('data-lucide', 'play');
  document.getElementById('mindfulStatusText').textContent = 'หยุดพักชั่วคราว — พร้อมเมื่อไหร่กดทำต่อได้เลย';
  lucide.createIcons();
  clearInterval(sessionTimerInterval);
}

function resetBreathing() {
  pauseBreathing();
  breathCycle = 0;
  sessionElapsedSeconds = 0;
  document.getElementById('breathCycleCount').textContent = '0';
  document.getElementById('sessionElapsedText').textContent = '00:00';
  document.getElementById('breathPhaseTitle').textContent = 'พร้อมแล้วกดเริ่มต้น';
  document.getElementById('breathPhaseSub').textContent = 'Ready to Pause';
  document.getElementById('breathTimerNum').textContent = '4';
  document.getElementById('breathBtnLabel').textContent = 'เริ่มฝึกหายใจ';
  document.getElementById('mindfulStatusText').textContent = 'กำหนดสติอยู่กับลมหายใจและดนตรีแจ๊สอันอบอุ่น';
  updateHeaderTimerDisplay();
  initBreathCanvas();
}

document.getElementById('btnToggleBreath')?.addEventListener('click', () => {
  if (isBreathingActive) {
    pauseBreathing();
  } else {
    startBreathing();
  }
});

document.getElementById('btnResetBreath')?.addEventListener('click', resetBreathing);

/* =========================================================================
 * 6. MEDITATION TIMER & SESSION PROGRESS
 * ========================================================================= */
function startSessionTimer() {
  clearInterval(sessionTimerInterval);
  sessionTimerInterval = setInterval(() => {
    sessionElapsedSeconds++;
    const mins = String(Math.floor(sessionElapsedSeconds / 60)).padStart(2, '0');
    const secs = String(sessionElapsedSeconds % 60).padStart(2, '0');
    document.getElementById('sessionElapsedText').textContent = `${mins}:${secs}`;

    if (sessionTargetSeconds > 0) {
      const remaining = sessionTargetSeconds - sessionElapsedSeconds;
      if (remaining <= 0) {
        finishSession();
      } else {
        const rMins = String(Math.floor(remaining / 60)).padStart(2, '0');
        const rSecs = String(remaining % 60).padStart(2, '0');
        document.getElementById('headerTimerRemaining').textContent = `${rMins}:${rSecs} นาที`;
      }
    }
  }, 1000);
}

function finishSession() {
  pauseBreathing();
  strikeBell(432, 6.0);

  const mins = String(Math.floor(sessionElapsedSeconds / 60)).padStart(2, '0');
  const secs = String(sessionElapsedSeconds % 60).padStart(2, '0');
  document.getElementById('doneTotalTime').textContent = `${mins}:${secs} นาที`;
  document.getElementById('doneTotalCycles').textContent = `${breathCycle} รอบ`;

  toggleModal('modalSessionDone');
  resetBreathing();
}

function setSessionDuration(seconds) {
  sessionTargetSeconds = seconds;
  document.querySelectorAll('.duration-btn').forEach(btn => {
    if (parseInt(btn.getAttribute('data-time')) === seconds) {
      btn.classList.add('border-freshGreen', 'bg-white/10');
    } else {
      btn.classList.remove('border-freshGreen', 'bg-white/10');
    }
  });

  updateHeaderTimerDisplay();
  toggleModal('modalTimer');
  showToast(seconds === 0 ? "ตั้งเวลา: อิสระ (Free Flow)" : `ตั้งเวลาสมาธิ: ${seconds / 60} นาที`);
}

function updateHeaderTimerDisplay() {
  if (sessionTargetSeconds === 0) {
    document.getElementById('headerTimerRemaining').textContent = 'อิสระ (Free Flow)';
  } else {
    document.getElementById('headerTimerRemaining').textContent = `${sessionTargetSeconds / 60}:00 นาที`;
  }
}

/* =========================================================================
 * 7. TECHNIQUE SELECTOR & CUSTOM PATTERN
 * ========================================================================= */
function selectTechnique(key) {
  activePatternKey = key;
  document.getElementById('headerTechniqueName').textContent = BREATH_PATTERNS[key].name;

  document.querySelectorAll('.technique-card').forEach(card => {
    const check = card.querySelector('.check-icon');
    if (card.getAttribute('data-tech') === key) {
      card.classList.add('border-freshGreen', 'bg-white/10');
      if (check) check.classList.remove('hidden');
    } else {
      card.classList.remove('border-freshGreen', 'bg-white/10');
      if (check) check.classList.add('hidden');
    }
  });

  toggleModal('modalTechnique');
  if (isBreathingActive) {
    resetBreathing();
    startBreathing();
  } else {
    resetBreathing();
  }
  showToast(`เลือก: ${BREATH_PATTERNS[key].name}`);
}

function toggleCustomInputs() {
  const container = document.getElementById('customInputsContainer');
  const arrow = document.getElementById('customArrow');
  const isHidden = container.classList.contains('hidden');
  if (isHidden) {
    container.classList.remove('hidden');
    arrow.classList.add('rotate-180');
  } else {
    container.classList.add('hidden');
    arrow.classList.remove('rotate-180');
  }
}

function applyCustomTechnique() {
  const inh = parseInt(document.getElementById('customIn').value) || 4;
  const holdIn = parseInt(document.getElementById('customHoldIn').value) || 0;
  const exh = parseInt(document.getElementById('customOut').value) || 4;
  const holdOut = parseInt(document.getElementById('customHoldOut').value) || 0;

  BREATH_PATTERNS.custom.phases = [
    { name: 'หายใจเข้า', sub: 'Inhale', duration: inh, type: 'in' },
    ...(holdIn > 0 ? [{ name: 'กลั้นลมหายใจ', sub: 'Hold', duration: holdIn, type: 'hold-in' }] : []),
    { name: 'หายใจออก', sub: 'Exhale', duration: exh, type: 'out' },
    ...(holdOut > 0 ? [{ name: 'พักสงบนิ่ง', sub: 'Rest', duration: holdOut, type: 'hold-out' }] : [])
  ];

  BREATH_PATTERNS.custom.name = `Custom (${inh}-${holdIn}-${exh}-${holdOut})`;
  selectTechnique('custom');
}

/* =========================================================================
 * 8. MODAL & SOUND CONTROL UTILITIES
 * ========================================================================= */
function toggleModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const isOpen = modal.classList.contains('opacity-100');
  if (isOpen) {
    modal.classList.remove('opacity-100', 'pointer-events-auto');
    modal.classList.add('opacity-0', 'pointer-events-none');
  } else {
    initAudioEngine();
    document.querySelectorAll('[id^="modal"]').forEach(m => {
      m.classList.remove('opacity-100', 'pointer-events-auto');
      m.classList.add('opacity-0', 'pointer-events-none');
    });
    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.classList.add('opacity-100', 'pointer-events-auto');
    strikeBell(520, 2.0);
  }
}

// Sliders
document.getElementById('sliderBgmVol')?.addEventListener('input', (e) => {
  const val = e.target.value / 100;
  document.getElementById('txtBgmVol').textContent = `${e.target.value}%`;
  bgmAudio.volume = val;
});

document.getElementById('sliderRainVol')?.addEventListener('input', (e) => {
  const val = (e.target.value / 100) * 0.6;
  document.getElementById('txtRainVol').textContent = `${e.target.value}%`;
  if (rainGain && audioCtx) rainGain.gain.setValueAtTime(val, audioCtx.currentTime);
});

document.getElementById('btnQuickBell')?.addEventListener('click', () => {
  strikeBell(432, 4.5);
  showToast("ระฆังสติ • นำจิตกลับสู่ปัจจุบันขณะ");
});

// Toast Message
let toastTimeout = null;
function showToast(msg) {
  const toast = document.getElementById('toastNotification');
  if (!toast) return;
  document.getElementById('toastMessage').textContent = msg;
  toast.classList.remove('opacity-0', 'pointer-events-none');
  toast.classList.add('opacity-100');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('opacity-0', 'pointer-events-none');
    toast.classList.remove('opacity-100');
  }, 3000);
}
