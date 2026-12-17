const choiceInputs = [...document.querySelectorAll('.character-input, .roster-input')];
const stampInputs = document.querySelectorAll('input[name="stamp-style"]');
const previews = document.querySelectorAll('img[data-panel]');
const heroPet = document.querySelector('#hero-pet');
const petScene = document.querySelector('.pet-scene');
const initialCharacter = petScene.dataset.character;
const initialScene = heroPet.getAttribute('src');

const featurePreviews = document.querySelector('.features');
const compatTicket = document.querySelector('#compat-ticket');
const setupCard = document.querySelector('#setup-card');
const choiceLabel = document.querySelector('#selected-character');
const desktopPreviewLink = document.querySelector('.preview-back a');
const sceneQuote = document.querySelector('#scene-quote');
const pokeBtn = document.querySelector('#pet-poke-btn');
const soundPreviewBtn = document.querySelector('#sound-preview-btn');
const detailPopover = document.querySelector('#work-detail-popover');
const detailTrigger = document.querySelector('.detail-trigger[popovertarget="work-detail-popover"]');
const balancePopover = document.querySelector('#balance-detail-popover');
const balanceTrigger = document.querySelector('.balance-trigger');
const quotaCycleBtn = document.querySelector('#quota-cycle-btn');
const workSourceSwitch = document.querySelector('#work-source-switch');
const workDetailSources = document.querySelector('#work-detail-sources');
const claudeQuotaPreview = document.querySelector('#claude-quota-preview');
const claudeWindowSwitch = document.querySelector('#claude-window-switch');
const claudeQuotaStamp = claudeQuotaPreview?.querySelector('.claude-quota-stamp');
const detailPopoverBanner = document.querySelector('#detail-popover-banner');
const detailPopoverBody = document.querySelector('#detail-popover-body');

function bindPopoverFallback(popover, trigger, preferAbove = false) {
  if (!popover || !trigger || CSS.supports('position-area: top span-left')) return;
  popover.addEventListener('toggle', event => {
    if (event.newState !== 'open') return;
    const rect = trigger.getBoundingClientRect();
    const { width, height } = popover.getBoundingClientRect();
    const gap = 8;
    const above = rect.top - height - gap;
    const below = rect.bottom + gap;
    const top = (preferAbove || below + height > window.innerHeight) && above >= gap ? above : below;
    const left = preferAbove ? rect.right - width : rect.left;
    popover.style.margin = '0';
    popover.style.top = `${Math.max(gap, Math.min(top, window.innerHeight - height - gap))}px`;
    popover.style.left = `${Math.max(gap, Math.min(left, window.innerWidth - width - gap))}px`;
  });
}
bindPopoverFallback(detailPopover, detailTrigger, true);
bindPopoverFallback(balancePopover, balanceTrigger);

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

function getPanelSrc(role, panel, stampStyle, quotaState, workMode = 'compact') {
  if (panel === 'scene') {
    return role === initialCharacter
      ? initialScene
      : `/assets/agentpet-2.0.0/scenes/${role}-scene.webp`;
  }
  const panelRoot = '/assets/agentpet-2.0.0/panels';
  if (panel === 'work') {
    const variant = workMode === 'dual' ? 'work-dual' : 'work';
    const suffix = stampStyle === 'lineart' ? '-lineart' : '';
    return `${panelRoot}/${role}-${variant}${suffix}.webp`;
  }
  if (panel === 'quota') {
    if (quotaState === 'low') {
      return `${panelRoot}/${role}-quota-low.webp`;
    }
    if (quotaState === 'pro') {
      const suffix = stampStyle === 'lineart' ? '-lineart' : '';
      return `${panelRoot}/${role}-quota-pro${suffix}.webp`;
    }
    const suffix = stampStyle === 'lineart' ? '-quota-lineart' : '-quota';
    return `${panelRoot}/${role}${suffix}.webp`;
  }
  return `${panelRoot}/${role}-${panel}.webp`;
}

// A deferred image remembers only its newest requested source until it is near view.
const desiredMedia = new WeakMap();
const loadedMedia = new WeakMap();
const activatedMedia = new WeakSet();
const lateImages = [...document.querySelectorAll('img[data-preview-src]')];

function loadLatestImage(img) {
  const url = desiredMedia.get(img);
  if (!url || loadedMedia.get(img)?.url === url || img.getAttribute('src') === url) return;
  const request = { url };
  loadedMedia.set(img, request);
  img.classList.add('preview-pending');
  // Once explicitly in range, avoid leaving its decode waiting on a second lazy trigger.
  img.loading = 'eager';
  img.src = url;
  const reveal = () => {
    if (loadedMedia.get(img) === request) img.classList.remove('preview-pending');
  };
  img.decode().then(reveal, reveal);
}

function setPreviewImage(img, url) {
  desiredMedia.set(img, url);
  if (!img.hasAttribute('data-preview-src') || activatedMedia.has(img)) loadLatestImage(img);
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      activatedMedia.add(target);
      loadLatestImage(target);
    }
  }, { rootMargin: '120px 0px' });
  for (const img of lateImages) {
    desiredMedia.set(img, img.dataset.previewSrc);
    observer.observe(img);
  }
} else {
  for (const img of lateImages) {
    activatedMedia.add(img);
    setPreviewImage(img, img.dataset.previewSrc);
  }
}

const MIN_PRESS_RELEASE_MS = 145;
const audioCache = {};
let isPetPressed = false;
let lastPressAt = 0;
let releaseTimer = 0;
let bounceTimer = 0;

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
      audio = new Audio(`/assets/agentpet-1.6.4/${file}`);
      audio.volume = 0.65;
      audioCache[file] = audio;
    }
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  } catch {
    // Ignore autoplay restrictions or missing audio decode support.
  }
}

function updatePreviewPanels(role) {
  const stampStyle = getSelectedStampStyle();
  const quotaState = featurePreviews.dataset.quotaState;
  const workMode = featurePreviews.dataset.workMode;
  for (const preview of previews) {
    setPreviewImage(preview, getPanelSrc(role, preview.dataset.panel, stampStyle, quotaState, workMode));
    if (preview.dataset.panel === 'work') {
      preview.alt = workMode === 'dual'
        ? '工作中，Claude Code 和 Codex 以完整名称显示'
        : '工作中，Claude Code、Antigravity、Codex 和 DSH 以一行图标显示';
    }
    if (preview.dataset.panel === 'quota') {
      preview.alt = quotaState === 'pro'
        ? `Codex Pro 重置卡票夹，剩余 2 张，每周剩余 42%`
        : quotaState === 'low'
        ? `Codex 低额度票夹示例，5 小时剩余 25% 偏低，每周剩余 10% 紧张`
        : `Codex 额度票夹示例，5 小时剩余 68%，每周剩余 84%（${stampStyle === 'lineart' ? '简笔画' : '正常'}）`;
    }
  }
  featurePreviews.dataset.character = role;
  featurePreviews.dataset.stampStyle = stampStyle;
  if (claudeQuotaStamp) {
    const stampUrl = `/assets/agentpet-2.0.0/stamps/${stampStyle}/${role}.png`;
    setPreviewImage(claudeQuotaStamp, stampUrl);
  }
  if (compatTicket) {
    compatTicket.dataset.character = role;
  }
  if (setupCard) {
    setupCard.dataset.character = role;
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
  soundPreviewBtn.addEventListener('click', () => {
    soundPreviewBtn.dataset.playing = 'true';
    playPreviewSound('task_complete.wav');
    setSceneQuote(previewFeedback['sound-success']);
    window.setTimeout(() => {
      delete soundPreviewBtn.dataset.playing;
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
    cancelPetPress();
    if (bounceTimer) {
      window.clearTimeout(bounceTimer);
      bounceTimer = 0;
    }
    heroPet.classList.remove('is-bouncing');
    setSceneQuote(previewFeedback.initial);
  }
  const name = roleNames[role];
  heroPet.alt = name + '上方的 Claude Code 气泡显示等待确认';
  petScene.dataset.character = role;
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
