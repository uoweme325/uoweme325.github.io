const choiceInputs = [...document.querySelectorAll('.character-input, .roster-input')];
const stampInputs = document.querySelectorAll('input[name="stamp-style"]');
const previews = document.querySelectorAll('.feature-demo[data-stage]');
const heroPet = document.querySelector('#hero-pet');
const petScene = document.querySelector('.pet-scene');
const themedSections = document.querySelectorAll('#compat-ticket, #setup-card');
const initialCharacter = petScene.dataset.character;

const featurePreviews = document.querySelector('.features');
const choiceLabel = document.querySelector('#selected-character');
const desktopPreviewLink = document.querySelector('.preview-back a');
const sceneQuote = document.querySelector('#scene-quote');
const pokeBtn = document.querySelector('#pet-poke-btn');
const soundPreviewBtn = document.querySelector('#sound-preview-btn');
const detailPopover = document.querySelector('#work-detail-popover');
const detailTrigger = document.querySelector('.detail-trigger[popovertarget="work-detail-popover"]');
const balanceDetails = document.querySelector('#balance-details');
const balanceTrigger = document.querySelector('.balance-trigger');
const quotaCycleBtn = document.querySelector('#quota-cycle-btn');
const workSourceSwitch = document.querySelector('#work-source-switch');
const workDetailSources = document.querySelector('#work-detail-sources');
const claudeQuotaPreview = document.querySelector('#claude-quota-preview');
const claudeWindowSwitch = document.querySelector('#claude-window-switch');
const claudeQuotaStamp = claudeQuotaPreview?.querySelector('.claude-quota-stamp');
const detailPopoverBanner = document.querySelector('#detail-popover-banner');
const detailPopoverBody = document.querySelector('#detail-popover-body');

function bindWorkPopover(popover, trigger) {
  if (!popover || !trigger) return;
  const controls = trigger.closest('.work-preview-actions');
  const native = typeof popover.showPopover === 'function' && typeof popover.hidePopover === 'function';
  const hasAnchors = native && CSS.supports('position-area: top span-left');
  const narrow = window.matchMedia('(max-width: 44em)');
  const viewport = window.visualViewport;
  const gutter = 12;
  const gap = 8;
  let frame = 0;
  let usingFallback = !hasAnchors;
  let listenersOn = false;

  const isOpen = () => native ? popover.matches(':popover-open') : !popover.hidden;
  const observer = 'ResizeObserver' in window ? new ResizeObserver(reposition) : null;

  function setPosition(name, value) {
    const prop = '--work-popover-' + name;
    const px = Math.round(value * 100) / 100 + 'px';
    if (popover.style.getPropertyValue(prop) !== px) popover.style.setProperty(prop, px);
  }

  function fits(rect, bounds, row) {
    return rect.left >= bounds.left + gutter && rect.right <= bounds.right - gutter
      && rect.top >= bounds.top + gutter && rect.bottom <= bounds.bottom - gutter
      && (rect.bottom <= row.top - 4 || rect.top >= row.bottom + 4);
  }

  function place() {
    frame = 0;
    if (!isOpen()) return;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? document.documentElement.clientWidth;
    const height = viewport?.height ?? window.innerHeight;
    const bounds = { left, top, right: left + width, bottom: top + height };
    const row = controls.getBoundingClientRect();
    if (row.bottom <= top || row.top >= bounds.bottom) {
      close(false);
      return;
    }

    // Use desktop CSS anchors while they keep the panel visible and clear of the controls.
    // Once needed, hold the positioned fallback until close to avoid switching modes mid-scroll.
    if (!usingFallback && !narrow.matches && fits(popover.getBoundingClientRect(), bounds, row)) return;
    usingFallback = true;
    popover.dataset.positioned = '';
    setPosition('width', Math.max(1, width - 2 * gutter));

    const button = trigger.getBoundingClientRect();
    const box = popover.getBoundingClientRect();
    const fullHeight = popover.scrollHeight + (popover.offsetHeight - popover.clientHeight);
    const roomAbove = Math.max(0, row.top - gap - (top + gutter));
    const roomBelow = Math.max(0, bounds.bottom - gutter - (row.bottom + gap));
    const above = fullHeight <= roomAbove || (fullHeight > roomBelow && roomAbove >= roomBelow);
    const available = Math.max(1, above ? roomAbove : roomBelow);
    setPosition('height', available);
    const panelHeight = popover.getBoundingClientRect().height;
    const x = narrow.matches ? left + gutter : button.right - box.width;
    const y = above ? row.top - gap - panelHeight : row.bottom + gap;
    setPosition('x', Math.max(left + gutter, Math.min(x, bounds.right - gutter - box.width)));
    setPosition('y', Math.max(top + gutter, Math.min(y, bounds.bottom - gutter - panelHeight)));
  }

  function reposition() {
    if (!frame) frame = window.requestAnimationFrame(place);
  }

  function positionedListeners(add) {
    if (listenersOn === add) return;
    listenersOn = add;
    const method = add ? 'addEventListener' : 'removeEventListener';
    window[method]('scroll', reposition, true);
    window[method]('resize', reposition);
    viewport?.[method]('resize', reposition);
    viewport?.[method]('scroll', reposition);
    if (add) {
      observer?.observe(controls);
      observer?.observe(popover);
    } else {
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function sync(open) {
    trigger.setAttribute('aria-expanded', String(open));
    positionedListeners(open);
    if (open) {
      place();
    } else {
      usingFallback = !hasAnchors;
      delete popover.dataset.positioned;
      for (const name of ['width', 'height', 'x', 'y']) popover.style.removeProperty('--work-popover-' + name);
    }
  }

  function close(returnFocus) {
    if (!isOpen()) return;
    if (native) {
      // A scroll-away close should not move the page back to the trigger.
      if (!returnFocus && popover.contains(document.activeElement)) document.activeElement.blur();
      popover.hidePopover();
    } else {
      popover.hidden = true;
      sync(false);
    }
    if (returnFocus) trigger.focus({ preventScroll: true });
  }

  trigger.setAttribute('aria-expanded', 'false');
  if (native) {
    popover.addEventListener('beforetoggle', event => {
      if (event.newState === 'open' && (usingFallback || narrow.matches)) popover.dataset.positioned = '';
    });
    popover.addEventListener('toggle', () => sync(isOpen()));
  } else {
    popover.hidden = true;
    popover.removeAttribute('popover');
    trigger.removeAttribute('popovertarget');
    popover.dataset.popoverFallback = '';
    trigger.addEventListener('click', () => {
      if (isOpen()) close(false);
      else {
        popover.hidden = false;
        sync(true);
      }
    });
    document.addEventListener('pointerdown', event => {
      if (!popover.contains(event.target) && !trigger.contains(event.target)) close(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.preventDefault();
      close(true);
    });
  }
}

bindWorkPopover(detailPopover, detailTrigger);
if (balanceDetails && balanceTrigger) {
  function toggleBalance(open) {
    balanceTrigger.setAttribute('aria-expanded', String(open));
    balanceTrigger.textContent = open ? '收起余额预警说明 ↑' : '查看余额预警说明 ↓';
    balanceDetails.hidden = !open;
  }
  balanceTrigger.addEventListener('click', () => toggleBalance(balanceDetails.hidden));
  balanceTrigger.closest('article').addEventListener('keydown', event => {
    if (event.key !== 'Escape' || balanceDetails.hidden || event.defaultPrevented || detailTrigger?.getAttribute('aria-expanded') === 'true') return;
    event.preventDefault();
    toggleBalance(false);
    balanceTrigger.focus({ preventScroll: true });
  });
  balanceTrigger.hidden = false;
}

const interactiveLight = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let selectedRole = initialCharacter;
const roleNames = Object.fromEntries([...document.querySelectorAll('.character[data-character]')].map(card => [card.dataset.character, card.querySelector('strong').textContent.trim()]));
const quoteIndices = { claude: 0, dragon: 0, gemini: 0, deepseek: 0, zcode: 0 };

// The HTML owns both the live strings and their first-frame layout measurement.
const roleQuotes = Object.create(null);
for (const item of document.querySelectorAll('.scene-feedback-measure [data-quote-role]')) {
  (roleQuotes[item.dataset.quoteRole] ??= []).push(item.textContent);
}
const previewFeedback = Object.fromEntries([...document.querySelectorAll('.scene-feedback-measure [data-quote-status]')]
  .map(item => [item.dataset.quoteStatus, item.textContent]));

const roleDetailPreviews = {
  claude: {
    banner: '状态提示：正在执行多助手协同步骤（蟹爪徽记）',
    body: '已按典籍上的蓝图动笔改代码啦~ 正在核对 AgentPet.ps1 与样式改动，同源会话运行平稳。'
  },
  dragon: {
    banner: '状态提示：正在认真改文件（白龙徽记）',
    body: '收起懒腰认真干活中，连尾巴都绷直啦！正顺手检查测试脚本与打包依赖。'
  },
  gemini: {
    banner: '状态提示：多星轨并行同步（星猫徽记）',
    body: '正沿着星轨全速改代码，比流星还稳哦~ 已同步核对跨目录引用与界面响应式布局。'
  },
  deepseek: {
    banner: '状态提示：深水区编码推进（鲸鱼徽记）',
    body: '鲸尾轻轻拍打节拍——构建与修改同步推进中~ 正在校验本地余额与运行日志。'
  },
  zcode: {
    banner: '状态提示：爪印笔记本记录中（玄狐徽记）',
    body: '蓝光星芒闪过——构建与改动正有序执行呢！待会儿就能圆满交差啦。'
  }
};

function getSelectedRole() {
  return selectedRole;
}

function getSelectedStampStyle() {
  const checked = document.querySelector('input[name="stamp-style"]:checked');
  return checked ? checked.value : 'embossed';
}

const desiredMedia = new WeakMap();
const loadedMedia = new WeakMap();
const statePicker = document.querySelector('#scene-state');
const stateBubble = document.querySelector('.state-bubble');
const sceneTip = document.querySelector('.scene-tip');
const sceneRetry = document.querySelector('#scene-retry');
const states = {
  think: ['正在梳理需求，想想从哪里入手。', '助手正在分析任务，暂时不用操作。'],
  work: ['正在修改代码，稍等一下哦。', '工作时可以从气泡查看当前任务的详情。'],
  confirm: ['施工蓝图铺好啦，请主人过目拍板～', sceneTip.textContent],
  idle: ['要保留原来的配色吗？', '助手正在等你回答。点击桌宠气泡可尝试回到对应窗口。'],
  happy: ['代码改好啦，来看看效果吧！', '任务完成时，桌宠会显示完成提示。']
};
// Stack all strings in the same grid cell so their longest wrap reserves the space.
for (const [container, index] of [[stateBubble.querySelector('p'), 0], [sceneTip, 1]]) {
  container.replaceChildren();
  for (const [key, copy] of Object.entries(states)) {
    const line = document.createElement('span');
    line.dataset.forState = key;
    line.style.visibility = key === 'confirm' ? 'visible' : 'hidden';
    line.textContent = copy[index];
    container.append(line);
  }
}
let visibleState = 'confirm';
let requestedState = visibleState;
let sceneRequest = 0;
statePicker.disabled = false;
statePicker.value = visibleState;
statePicker.addEventListener('change', () => {
  const next = statePicker.value;
  statePicker.value = visibleState;
  requestScene(next);
});
sceneRetry.onclick = () => requestScene(requestedState);

async function requestScene(state) {
  requestedState = state;
  const id = ++sceneRequest;
  const role = getSelectedRole();
  const pose = state === 'confirm' ? 'think' : state;
  const url = `/assets/agentpet-site/poses/${role}-${pose}.png`;
  sceneRetry.hidden = true;
  for (let attempt = 0; attempt < 2; attempt++) {
    const next = new Image();
    next.src = url;
    try {
      await next.decode();
    } catch {
      if (id !== sceneRequest) return;
      if (attempt) {
        sceneRetry.hidden = false;
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 600));
      if (id !== sceneRequest) return;
      continue;
    }
    if (id !== sceneRequest) return;
    visibleState = state;
    statePicker.value = state;
    heroPet.src = url;
    const label = statePicker.selectedOptions[0].textContent;
    heroPet.alt = roleNames[role] + ' · ' + label;
    stateBubble.hidden = false;
    stateBubble.dataset.state = state;
    stateBubble.querySelector('strong').textContent = label;
    for (const line of petScene.querySelectorAll('[data-for-state]')) {
      line.style.visibility = line.dataset.forState === state ? 'visible' : 'hidden';
    }
    updateSceneStamp();
    return;
  }
}

function updateSceneStamp() {
  const style = getSelectedStampStyle();
  stateBubble.style.setProperty('--stamp', `url("/assets/agentpet-2.0.0/stamps/${style}/${getSelectedRole()}.png")`);
}

async function loadLatestImage(img) {
  const url = desiredMedia.get(img);
  if (!url || loadedMedia.get(img)?.url === url) return;
  const request = { url };
  loadedMedia.set(img, request);
  img.classList.toggle('preview-pending', img.src.startsWith('data:'));
  img.parentElement.querySelector('.image-retry')?.remove();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const next = new Image();
      next.src = url;
      await next.decode();
      if (loadedMedia.get(img) !== request) return;
      img.loading = 'eager';
      img.src = url;
      img.classList.remove('preview-pending');
      return;
    } catch {
      if (loadedMedia.get(img) !== request) return;
      if (!attempt) await new Promise(resolve => setTimeout(resolve, 600));
      if (loadedMedia.get(img) !== request) return;
    }
  }
  loadedMedia.delete(img);
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'image-retry';
  retry.textContent = '重新加载';
  retry.onclick = () => loadLatestImage(img);
  img.after(retry);
}
function setPreviewImage(img, url) {
  desiredMedia.set(img, url);
  loadLatestImage(img);
}

const MIN_PRESS_RELEASE_MS = 145;
const audioCache = {};
let isPetPressed = false;
let lastPressAt = 0;
let releaseTimer = 0;
let bounceTimer = 0;
let soundRequest = 0;
let soundFeedbackTimer = 0;

function cancelSoundFeedback() {
  ++soundRequest;
  window.clearTimeout(soundFeedbackTimer);
  soundFeedbackTimer = 0;
  if (soundPreviewBtn) delete soundPreviewBtn.dataset.playing;
  stopPreviewSound('task_complete.wav');
}


function stopPreviewSound(file) {
  const audio = audioCache[file];
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // Ignore media state errors.
  }
}

function playPreviewSound(file) {
  try {
    if (file === 'press.wav') {
      stopPreviewSound('release.wav');
    } else if (file === 'release.wav') {
      stopPreviewSound('press.wav');
    }
    let audio = audioCache[file];
    if (!audio) {
      audio = new Audio('/assets/agentpet-1.6.4/' + file);
      audio.volume = 0.65;
      audioCache[file] = audio;
    }
    audio.currentTime = 0;
    const playback = audio.play();
    return playback && typeof playback.then === 'function'
      ? Promise.resolve(playback).then(() => true, () => false)
      : Promise.resolve(false);
  } catch {
    return Promise.resolve(false);
  }
}


const workLines = {
  claude:'已按典籍上的蓝图动笔改代码啦~',
  dragon:'收起懒腰认真干活中，连尾巴都绷直啦！',
  gemini:'正沿着星轨全速改代码，比流星还稳哦~',
  deepseek:'鲸尾轻轻拍打节拍——构建与修改同步推进中~',
  zcode:'蓝光星芒闪过——构建与改动正有序执行呢！'
};
function renderPanel(stage, role, style, quota, mode) {
  const kind = stage.dataset.stage;
  let card = stage.querySelector('.live-bubble');
  if (!card) {
    card = document.createElement('div');
    card.className = 'live-bubble live-' + kind;
    stage.replaceChildren(card);
  }
  const stamp = '/assets/agentpet-2.0.0/stamps/' + style + '/' + role + '.png';
  card.style.setProperty('--seal', 'url("' + stamp + '")');
  const icon = (file, label='') => `<img src="/assets/${file}.png" alt="${label}" width="15" height="15">`;
  const head = (brand, name, badge, time) => `<div class="live-head">${icon(brand)}<b>${name}</b>${badge ? '<small>'+badge+'</small>' : ''}<span>${time}</span><i aria-hidden="true">↻</i></div>`;
  if (kind === 'work') {
    const dual = mode === 'dual';
    const agents = dual ? [['claude-code-icon','Claude Code'],['codex-icon','Codex']] :
      [['claude-code-icon','Claude Code'],['antigravity-icon','Antigravity'],['codex-icon','Codex'],['dsh-official','DSH']];
    const chips = agents.map(([src,name])=>`<span>${icon(src,dual?'':name)}${dual?name:''}</span>`).join('');
    card.innerHTML = `<div class="live-head"><b>● 工作中</b>${dual?'<small>· 同时活跃</small>':''}<div class="live-sources">${chips}</div><i aria-hidden="true">⊟</i></div><div class="live-copy">${workLines[role]}</div>`;
  } else if (kind === 'quota') {
    const pro = quota === 'pro', low = quota === 'low';
    const row = (title, reset, value, warning='') => `<div class="live-row"><div><b>${title}</b> ${reset}<div class="live-track" style="--amount:${value}%"></div></div><strong>${warning ? '<small>⚠ '+warning+'</small>':''}${value}<small>%</small></strong></div>`;
    card.innerHTML = head('codex-icon','Codex 剩余额度',pro?'Pro':'Plus','刚刚更新') +
      (pro?'<div class="live-row"><div><b>重置卡</b><br>可用张数</div><strong>2<small> 张</small></strong></div>':row('5 小时','2小时15分后重置',low?25:68,low?'偏低':'')) +
      row('每周','18小时30分后重置',pro?42:low?10:84,low?'紧张':'');
  } else {
    card.innerHTML = head('dsh-official','DeepSeek 余额','','05:13 更新') +
      '<div class="live-funds"><strong>¥ 13.25</strong><b>人民币 CNY · DSH</b><div><em>● 可用</em> 预警线 ¥5.00</div><div class="live-track" style="--amount:75%"></div><div><span>○ 赠金 ¥3.25 (25%)</span>● 充值 ¥10.00 (75%)</div><div><span>点空白处切看板</span>● 余额健康 · 已同步</div></div>';
  }
}

function updatePreviewPanels(role) {
  const stampStyle = getSelectedStampStyle();
  const quotaState = featurePreviews.dataset.quotaState;
  const workMode = featurePreviews.dataset.workMode;
  for (const stage of previews) {
    renderPanel(stage, role, stampStyle, quotaState, workMode);
  }
  featurePreviews.dataset.character = role;
  featurePreviews.dataset.stampStyle = stampStyle;
  updateSceneStamp();
  if (claudeQuotaStamp) {
    const stampUrl = `/assets/agentpet-2.0.0/stamps/${stampStyle}/${role}.png`;
    if (claudeQuotaStamp.getAttribute("src") !== stampUrl || loadedMedia.has(claudeQuotaStamp)) setPreviewImage(claudeQuotaStamp, stampUrl);
  }
  if (quotaCycleBtn) {
    const nextLabel = quotaState === 'normal'
      ? '切换到低额度 ↻'
      : quotaState === 'low'
      ? '看看 Pro 重置卡 ↻'
      : '切回正常额度 ↻';
    quotaCycleBtn.textContent = nextLabel;
  }

  if (detailPopoverBanner && detailPopoverBody && roleDetailPreviews[role]) {
    detailPopoverBanner.textContent = roleDetailPreviews[role].banner;
    detailPopoverBody.textContent = roleDetailPreviews[role].body;
  }
}

function setSceneQuote(message) {
  if (sceneQuote && typeof message === 'string') sceneQuote.textContent = message;
}

function advanceCharacterQuote(role) {
  const list = roleQuotes[role] || roleQuotes.claude;
  if (!list?.length) return;
  const idx = quoteIndices[role] || 0;
  const quote = list[idx % list.length];
  quoteIndices[role] = (idx + 1) % list.length;
  setSceneQuote(quote);
}

function triggerBouncePose(withSound = true) {
  const role = getSelectedRole();
  heroPet.classList.remove('is-pressing');
  if (bounceTimer) window.clearTimeout(bounceTimer);
  if (!reducedMotion.matches) {
    heroPet.classList.add('is-bouncing');
    bounceTimer = window.setTimeout(() => {
      bounceTimer = 0;
      heroPet.classList.remove('is-bouncing');
    }, 160);
  }
  if (withSound) {
    playPreviewSound('release.wav');
  }
  advanceCharacterQuote(role);
}

petScene.addEventListener('pointermove', event => {
  if (!interactiveLight.matches) return;
  const bounds = petScene.getBoundingClientRect();
  const lightX = (event.clientX - bounds.left) / bounds.width * 100;
  const lightY = (event.clientY - bounds.top) / bounds.height * 100;
  petScene.style.setProperty('--light-x', `${lightX}%`);
  petScene.style.setProperty('--light-y', `${lightY}%`);
});

petScene.addEventListener('pointerleave', () => {
  petScene.style.removeProperty('--light-x');
  petScene.style.removeProperty('--light-y');
});

function startPetPress() {
  cancelSoundFeedback();
  if (releaseTimer) {
    window.clearTimeout(releaseTimer);
    releaseTimer = 0;
  }
  isPetPressed = true;
  lastPressAt = performance.now();
  heroPet.classList.remove('is-bouncing');
  if (!reducedMotion.matches) heroPet.classList.add('is-pressing');
  playPreviewSound('press.wav');
}

function finishPetPress(withSound = true) {
  if (!isPetPressed) return;
  isPetPressed = false;
  const elapsed = performance.now() - lastPressAt;
  const remaining = Math.max(0, MIN_PRESS_RELEASE_MS - elapsed);
  if (remaining > 0) {
    releaseTimer = window.setTimeout(() => {
      releaseTimer = 0;
      triggerBouncePose(withSound);
    }, remaining);
    return;
  }
  triggerBouncePose(withSound);
}

function cancelPetPress() {
  if (releaseTimer) {
    window.clearTimeout(releaseTimer);
    releaseTimer = 0;
  }
  isPetPressed = false;
  heroPet.classList.remove('is-pressing');
}

heroPet.addEventListener('pointerdown', event => {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  startPetPress();
});

heroPet.addEventListener('pointerup', () => {
  finishPetPress(true);
});

heroPet.addEventListener('pointercancel', cancelPetPress);

heroPet.addEventListener('pointerleave', () => {
  if (isPetPressed) {
    finishPetPress(true);
  }
});

if (pokeBtn) {
  pokeBtn.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    startPetPress();
  });
  pokeBtn.addEventListener('pointerup', () => {
    finishPetPress(true);
  });
  pokeBtn.addEventListener('pointercancel', cancelPetPress);
  pokeBtn.addEventListener('pointerleave', () => {
    if (isPetPressed) {
      finishPetPress(true);
    }
  });
  pokeBtn.addEventListener('click', event => {
    if (event.detail !== 0) return;
    startPetPress();
    finishPetPress(true);
  });
}

if (soundPreviewBtn) {
  soundPreviewBtn.addEventListener('click', async () => {
    cancelPetPress();
    cancelSoundFeedback();
    const request = soundRequest;
    setSceneQuote(previewFeedback['sound-pending']);
    const started = await playPreviewSound('task_complete.wav');
    if (request !== soundRequest) return; // A newer preview action owns this status slot.
    setSceneQuote(previewFeedback[started ? 'sound-success' : 'sound-failure']);
    if (!started) return;
    soundPreviewBtn.dataset.playing = 'true';
    soundFeedbackTimer = window.setTimeout(() => {
      if (request === soundRequest) delete soundPreviewBtn.dataset.playing;
    }, 900);
  });
}

function selectRole(role) {
  if (!Object.hasOwn(roleNames, role)) return;
  const changed = selectedRole !== role;
  selectedRole = role;
  for (const input of choiceInputs) {
    input.checked = input.value === role;
  }
  // One synchronous state commit; no queued transition may later restore an old role.
  if (changed) {
    cancelSoundFeedback();
    cancelPetPress();
    if (bounceTimer) {
      window.clearTimeout(bounceTimer);
      bounceTimer = 0;
    }
    heroPet.classList.remove('is-bouncing');
    setSceneQuote(previewFeedback.initial);
  }
  const name = roleNames[role];
  petScene.dataset.character = role;
  requestScene(requestedState);
  for (const section of themedSections) section.dataset.character = role;
  if (choiceLabel && choiceLabel.textContent !== '已选：' + name) choiceLabel.textContent = '已选：' + name;
  updatePreviewPanels(role);
}

for (const input of choiceInputs) {
  input.addEventListener('change', () => {
    if (input.checked) selectRole(input.value);
  });
}
for (const group of document.querySelectorAll('.scene-roster, .character-grid')) group.disabled = false;
const restoredRole = document.querySelector('.character-input:checked')?.value || initialCharacter;
selectRole(restoredRole);

desktopPreviewLink?.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  // Keep the native local-anchor navigation (and back button); focus only after explicit activation.
  petScene.focus({ preventScroll: true });
});

function handleBubbleVariantChange() {
  updatePreviewPanels(getSelectedRole());
}

if (quotaCycleBtn) {
  const order = ['normal', 'low', 'pro'];
  quotaCycleBtn.addEventListener('click', () => {
    const current = order.indexOf(featurePreviews.dataset.quotaState);
    featurePreviews.dataset.quotaState = order[(current + 1) % order.length];
    handleBubbleVariantChange();
  });
  quotaCycleBtn.hidden = false;
}

if (workSourceSwitch) {
  workSourceSwitch.addEventListener('click', () => {
    const dual = featurePreviews.dataset.workMode === 'compact';
    featurePreviews.dataset.workMode = dual ? 'dual' : 'compact';
    workSourceSwitch.textContent = dual ? '查看四来源 ↻' : '查看双来源 ↻';
    workDetailSources.textContent = dual
      ? '同源会话：1 个 · 另有 Codex 同时活跃'
      : '同源会话：1 个 · 另有 Antigravity、Codex、DSH 同时活跃';
    handleBubbleVariantChange();
  });
  workSourceSwitch.hidden = false;
}

for (const input of stampInputs) {
  input.addEventListener('change', handleBubbleVariantChange);
}

if (claudeWindowSwitch && claudeQuotaPreview) {
  const views = claudeQuotaPreview.querySelectorAll('[data-claude-view]');
  claudeWindowSwitch.addEventListener('click', () => {
    const weekly = claudeQuotaPreview.dataset.claudeWindow === 'dual';
    const active = weekly ? 'weekly' : 'dual';
    claudeQuotaPreview.dataset.claudeWindow = active;
    for (const view of views) view.toggleAttribute('hidden', view.dataset.claudeView !== active);
    claudeWindowSwitch.textContent = weekly ? '切换到双环 ↻' : '切换到仅每周 ↻';
  });
  claudeWindowSwitch.hidden = false;
}

for (const card of document.querySelectorAll('.character[data-character]')) {
  card.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || card.querySelector('.happy-pose')) return;
    const pose = new Image();
    pose.alt = '';
    pose.className = 'happy-pose';
    pose.src = '/assets/agentpet-site/poses/' + card.dataset.character + '-happy.png';
    pose.onload = () => card.querySelector('.character-portrait').append(pose);
  });
}
