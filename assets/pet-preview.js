const choiceInputs = document.querySelectorAll('.character-input');
const stampInputs = document.querySelectorAll('input[name="stamp-style"]');
const previews = document.querySelectorAll('img[data-panel]');
const heroPet = document.querySelector('#hero-pet');
const petScene = document.querySelector('.pet-scene');
const initialCharacter = petScene.dataset.character;
const initialScene = heroPet.getAttribute('src');

const featurePreviews = document.querySelector('.features');
const compatTicket = document.querySelector('#compat-ticket');
const setupCard = document.querySelector('#setup-card');
const rosterButtons = document.querySelectorAll('.roster-btn');
const choiceLabel = document.querySelector('.character-choice');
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
const supportsScopedTransition = 'startViewTransition' in Element.prototype;
let activeTransition;
let activePanelTransition;
let quoteIndices = { claude: 0, dragon: 0, gemini: 0, deepseek: 0, zcode: 0 };
let preloadedUrls = new Set();

const roleQuotes = {
  claude: [
    ['「红茶也正好泡好，', '今天咱们先从哪个模块动笔？」'],
    ['「茶点额度还很充裕，', '主人只管放手去试，我替您兜底。」'],
    ['「向日葵发饰歪了吗？', '才不是因为被夸才慌神呢……」'],
    ['「轻轻挽好荷叶袖口，', '重构和排障我都准备好啦。」']
  ],
  dragon: [
    ['「Ciallo～', '今天也请多关照。」'],
    ['「龙角不许摸……', '刚才那次就算了。」'],
    ['「拍一拍我的脑袋，', '破例给你看眼剩余额度哦。」'],
    ['「摸鱼中，请勿打扰~', '除非准备了高质量上下文！」']
  ],
  gemini: [
    ['「双子星轨已对齐~', '跨文件联调尽管交给我吧！」'],
    ['「左眼全局、右眼细节，', '这就是双子搭档的默契哦~」'],
    ['「听，构建全绿的回音！', '给今天的配合记一颗亮星★」'],
    ['「别担心牵一发动全身，', '上下游星轨我都替您盯牢啦！」']
  ],
  deepseek: [
    ['「噗噜噜~ 端着小白碗，', '大肥鱼准时来上班啦！」'],
    ['「小鲸尾轻轻拍着桌面：', '主人今天的额度碗满着吗？」'],
    ['「别捏鼓起来的腮帮子……', '再捏就把推导步骤吐出来咯！」'],
    ['「只要按时投喂需求，', '深海里的 Bug 都能帮您捞！」']
  ],
  zcode: [
    ['「银铃轻响，狐耳支起~', '难缠的代码交给我接管吧！」'],
    ['「Z 字菱形发饰已就位！', '今天先从哪段架构开启回合？」'],
    ['「黑扣系紧，笔记本翻开，', '智谱娘全速编码模式启动！」'],
    ['「夜深也有大尾巴暖桌角，', '主人只管安心往前推进吧！」']
  ]
};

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
  const checked = document.querySelector('.character-input:checked');
  return checked ? checked.value : initialCharacter;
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
    return `${panelRoot}/${role}-${variant}${suffix}.webp?v=compact-14`;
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

function preloadUrls(urls) {
  for (const url of urls) {
    if (!url || preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

function preloadRoleAssets(role, includeVariants = false) {
  const urls = [
    getPanelSrc(role, 'scene', 'embossed', 'normal'),
    getPanelSrc(role, 'work', 'embossed', 'normal'),
    getPanelSrc(role, 'quota', 'embossed', 'normal'),
    getPanelSrc(role, 'balance', 'embossed', 'normal')
  ];
  if (includeVariants) {
    urls.push(
      getPanelSrc(role, 'work', 'lineart', 'normal'),
      getPanelSrc(role, 'quota', 'lineart', 'normal'),
      getPanelSrc(role, 'quota', 'embossed', 'low'),
      getPanelSrc(role, 'quota', 'embossed', 'pro'),
      getPanelSrc(role, 'quota', 'lineart', 'pro')
    );
  }
  preloadUrls(urls);
}

const MIN_PRESS_RELEASE_MS = 145;
const audioCache = {};
let isPetPressed = false;
let lastPressAt = 0;
let releaseTimer = 0;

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

function updatePreviewPanels(role, name) {
  const stampStyle = getSelectedStampStyle();
  const quotaState = featurePreviews.dataset.quotaState;
  const workMode = featurePreviews.dataset.workMode;
  for (const preview of previews) {
    preview.src = getPanelSrc(role, preview.dataset.panel, stampStyle, quotaState, workMode);
    if (preview.dataset.panel === 'work') {
      preview.alt = workMode === 'dual'
        ? '工作中，Claude Code 和 Codex 以完整名称显示'
        : '工作中，Claude Code、Antigravity、Codex 和 DSH 以一行图标显示';
    }
    if (preview.dataset.panel === 'quota') {
      preview.alt = quotaState === 'pro'
        ? `${name} Pro 重置卡票夹，剩余 2 张，每周剩余 42%`
        : quotaState === 'low'
        ? `${name}低额度票夹示例，5 小时剩余 25% 偏低，每周剩余 10% 紧张`
        : `${name}额度票夹示例，5 小时剩余 68%，每周剩余 84%（${stampStyle === 'lineart' ? '简笔画' : '正常'}）`;
    }
  }
  featurePreviews.dataset.character = role;
  featurePreviews.dataset.stampStyle = stampStyle;
  if (claudeQuotaStamp) {
    const stampUrl = `/assets/agentpet-2.0.0/stamps/${stampStyle}/${role}.png`;
    if (claudeQuotaStamp.getAttribute('src') !== stampUrl) claudeQuotaStamp.src = stampUrl;
  }
  if (compatTicket) {
    compatTicket.dataset.character = role;
  }
  if (setupCard) {
    setupCard.dataset.character = role;
  }
  for (const btn of rosterButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.character === role));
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

const quoteLeadEl = sceneQuote?.querySelector('.quote-lead');
const quoteTailEl = sceneQuote?.querySelector('.quote-tail');

function setSceneQuote(lead, tail) {
  if (!sceneQuote) return;
  if (quoteLeadEl && quoteTailEl) {
    quoteLeadEl.textContent = lead;
    quoteTailEl.textContent = tail;
  } else {
    sceneQuote.textContent = `${lead}${tail}`;
  }
}

function advanceCharacterQuote(role) {
  const list = roleQuotes[role] || roleQuotes.claude;
  const idx = quoteIndices[role] || 0;
  const [lead, tail] = list[idx % list.length];
  quoteIndices[role] = (idx + 1) % list.length;
  setSceneQuote(lead, tail);
}

function triggerBouncePose(withSound = true) {
  const role = getSelectedRole();
  heroPet.classList.remove('is-pressing');
  heroPet.classList.add('is-bouncing');
  window.setTimeout(() => {
    heroPet.classList.remove('is-bouncing');
  }, 160);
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
  heroPet.classList.add('is-pressing');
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
    setSceneQuote('已播放任务完成提示音，', '客户端支持免打扰与隐藏静音。');
    window.setTimeout(() => {
      delete soundPreviewBtn.dataset.playing;
    }, 900);
  });
}

for (const input of choiceInputs) {
  const card = input.closest('.character');
  if (card) {
    card.addEventListener('pointerenter', () => preloadRoleAssets(input.value, false), { once: true });
    card.addEventListener('focusin', () => preloadRoleAssets(input.value, false), { once: true });
  }
  input.addEventListener('change', () => {
    activeTransition?.skipTransition();
    const applySelection = async () => {
      const selected = document.querySelector('.character-input:checked');
      const selectedCard = selected.closest('.character');
      const name = selectedCard.querySelector('strong').textContent.trim();
      const role = selected.value;
      updatePreviewPanels(role, name);
      heroPet.alt = `${name}上方的 Claude Code 气泡显示等待确认`;
      petScene.dataset.character = role;
      choiceLabel.textContent = `界面预览已切换为${name}。`;
      advanceCharacterQuote(role);
      try {
        await heroPet.decode();
      } catch {
        // Interrupted decodes and failed image loads must not block selection.
      }
    };
    if (document.startViewTransition && !reducedMotion.matches) {
      heroPet.style.viewTransitionName = 'pet-portrait';
      const transition = document.startViewTransition(applySelection);
      activeTransition = transition;
      transition.ready.catch(() => {});
      transition.finished.then(() => {
        if (activeTransition !== transition) return;
        heroPet.style.removeProperty('view-transition-name');
        activeTransition = undefined;
      });
    } else {
      applySelection();
    }
  });
}

function handleBubbleVariantChange() {
  const role = getSelectedRole();
  const card = document.querySelector('.character-input:checked')?.closest('.character');
  const name = card ? card.querySelector('strong').textContent.trim() : '小克';
  const updateDOM = () => updatePreviewPanels(role, name);

  if (supportsScopedTransition && !reducedMotion.matches) {
    activePanelTransition?.skipTransition?.();
    const transition = featurePreviews.startViewTransition(updateDOM);
    activePanelTransition = transition;
    transition.ready.catch(() => {});
    transition.finished.then(() => {
      if (activePanelTransition !== transition) return;
      activePanelTransition = undefined;
    });
  } else {
    updateDOM();
  }
}

for (const btn of rosterButtons) {
  const role = btn.dataset.character;
  btn.addEventListener('pointerenter', () => preloadRoleAssets(role, false), { once: true });
  btn.addEventListener('click', () => {
    const targetInput = document.querySelector(`.character-input[value="${role}"]`);
    if (targetInput && !targetInput.checked) {
      targetInput.checked = true;
      targetInput.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      triggerBouncePose(true);
    }
  });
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

const schedulePreload = window.requestIdleCallback || (cb => window.setTimeout(cb, 500));
schedulePreload(() => {
  preloadRoleAssets(initialCharacter, true);
});
