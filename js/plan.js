// --- Plan / D-Day / Wish / Goal (完整修復) ---
function getGoalCompletionStatus(goal) {
  if (!goal) return 'none';
  if (goal.completionStatus === 'done') return 'done';
  if (goal.completionStatus === 'half' && goal.type === 'annual') return 'half';
  return goal.isCompleted ? 'done' : 'none';
}

function getHalfCircleIconHTML(sizeClass = 'w-4 h-4') {
  return `<svg class="${sizeClass} flex-shrink-0 text-neutral-900 dark:text-white" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 1.5 A8.5 8.5 0 0 0 10 18.5 Z" fill="currentColor" />
  </svg>`;
}

function getDDayInfo(targetDateStr) {
  const target = parseLocalYMD(targetDateStr);
  const today = parseLocalYMD(getLocalDateYMD(new Date()));
  if (!target || !today) return { diffDays: 0, badge: 'D-?', state: 'today' };
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 0) return { diffDays, badge: `D-${diffDays}`, state: 'future' };
  if (diffDays === 0) return { diffDays: 0, badge: 'D-Day', state: 'today' };
  return { diffDays, badge: `D+${Math.abs(diffDays)}`, state: 'past' };
}

function switchPlanSubTab(subTab) {
  closeCompletionStatusPopover();
  planSubTab = ['annual', 'short', 'archived'].includes(subTab) ? subTab : 'annual';
  const activeCls = 'flex-1 py-1.5 rounded-lg text-center transition bg-white dark:bg-white text-neutral-950 dark:text-neutral-950 shadow-sm font-bold';
  const inactiveCls = 'flex-1 py-1.5 rounded-lg text-center transition text-neutral-500 dark:text-neutral-400 font-semibold';
  const bAnn = document.getElementById('planSubTabAnnual');
  const bShort = document.getElementById('planSubTabShort');
  const bArch = document.getElementById('planSubTabArchived');
  if (bAnn) bAnn.className = planSubTab === 'annual' ? activeCls : inactiveCls;
  if (bShort) bShort.className = planSubTab === 'short' ? activeCls : inactiveCls;
  if (bArch) bArch.className = planSubTab === 'archived' ? activeCls : inactiveCls;
  document.getElementById('planAnnualPanel')?.classList.toggle('hidden', planSubTab !== 'annual');
  document.getElementById('planShortPanel')?.classList.toggle('hidden', planSubTab !== 'short');
  document.getElementById('planArchivedPanel')?.classList.toggle('hidden', planSubTab !== 'archived');
  renderPlanView();
  if (typeof saveNavState === 'function') saveNavState();
}

function shiftPlanYear(delta) {
  planSelectedYear += delta;
  renderPlanView();
}

function resetPlanYearToCurrent() {
  planSelectedYear = new Date().getFullYear();
  renderPlanView();
}

function getPlanGoalCategories() {
  const seen = new Set();
  const list = [];
  goals.forEach(g => {
    if (g.type === 'short' && !g.isArchived && g.category && g.category.trim()) {
      const cat = g.category.trim();
      if (!seen.has(cat)) { seen.add(cat); list.push(cat); }
    }
  });
  return list;
}

function renderPlanScopeTabs() {
  const container = document.getElementById('planShortScopeTabs');
  if (!container) return;
  container.innerHTML = '';
  const goalCats = getPlanGoalCategories();
  const allOptions = [
    ...PLAN_SCOPE_OPTIONS,
    ...goalCats.map(cat => ({ id: `CAT:${cat}`, label: cat }))
  ];
  if (planShortScopeFilter.startsWith('CAT:') && !goalCats.includes(planShortScopeFilter.slice(4))) {
    planShortScopeFilter = 'ALL';
  }
  allOptions.forEach(opt => {
    const isActive = planShortScopeFilter === opt.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `px-2.5 py-1 rounded-xl text-xs whitespace-nowrap transition flex-shrink-0 ${
      isActive
        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold shadow-xs'
        : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
    }`;
    btn.innerText = opt.label;
    btn.onclick = () => {
      planShortScopeFilter = opt.id;
      renderPlanView();
    };
    container.appendChild(btn);
  });
}

function syncDDayGridMaxHeight() {
  const wrap = document.getElementById('planDDayScrollWrap');
  const grid = document.getElementById('planDDayGrid');
  if (!wrap || !grid) return;
  const cards = Array.from(grid.children);
  if (cards.length <= 4) {
    wrap.style.maxHeight = '';
    return;
  }
  requestAnimationFrame(() => {
    const row1 = Math.max(cards[0]?.offsetHeight || 0, cards[1]?.offsetHeight || 0);
    const row2 = Math.max(cards[2]?.offsetHeight || 0, cards[3]?.offsetHeight || 0);
    if (row1 > 0 && row2 > 0) wrap.style.maxHeight = `${row1 + row2 + 10}px`;
  });
}

function renderDDayModalColorSwatches() {
  renderSharedColorSwatches(document.getElementById('ddayColorSwatches'), ddayModalState.color, (hex) => {
    ddayModalState.color = hex;
    renderDDayModalColorSwatches();
  });
}

function renderDDayModalPinButton() {
  const btn = document.getElementById('ddayPinToggleBtn');
  const icon = document.getElementById('ddayPinToggleIcon');
  const label = document.getElementById('ddayPinToggleLabel');
  if (!btn || !icon || !label) return;
  if (ddayModalState.isPinned) {
    btn.className = 'px-2.5 h-[34px] rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1 flex-shrink-0 active:scale-95 bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400';
    icon.className = 'ph-fill ph-push-pin text-sm';
    label.innerText = '釘選';
  } else {
    btn.className = 'px-2.5 h-[34px] rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1 flex-shrink-0 active:scale-95 bg-neutral-100 dark:bg-neutral-800 border-transparent text-neutral-500 dark:text-neutral-400';
    icon.className = 'ph ph-push-pin text-sm';
    label.innerText = '釘選';
  }
}

function toggleDDayModalPin() {
  ddayModalState.isPinned = !ddayModalState.isPinned;
  renderDDayModalPinButton();
}

function openDDayModal(ddayId = null, options = {}) {
  const existing = ddayId ? ddays.find(d => d.id === ddayId) : null;
  ddayModalState = {
    id: existing ? existing.id : null,
    color: existing ? (existing.color || '') : (options.presetColor || ''),
    isPinned: existing ? Boolean(existing.isPinned) : false,
    onSaved: typeof options.onSaved === 'function' ? options.onSaved : null
  };
  document.getElementById('ddayModalTitle').innerText = existing ? '編輯特別的日子' : '新增特別的日子';
  document.getElementById('ddayTitleInput').value = existing ? existing.title : (options.presetTitle || '');
  document.getElementById('ddayDateInput').value = existing ? existing.targetDate : (options.presetDate || getLocalDateYMD(new Date()));
  const noteInput = document.getElementById('ddayNoteInput');
  noteInput.value = existing ? (existing.note || '') : (options.presetNote || '');
  noteInput.style.height = 'auto';
  document.getElementById('ddayDeleteBtn')?.classList.toggle('hidden', !existing);
  renderDDayModalColorSwatches();
  renderDDayModalPinButton();
  document.getElementById('ddayModal')?.classList.remove('hidden');
  autoResizeTextarea(noteInput);
  setTimeout(() => document.getElementById('ddayTitleInput')?.focus(), 50);
}

function closeDDayModal() {
  ddayModalState = { id: null, color: '', isPinned: false, onSaved: null };
  document.getElementById('ddayModal')?.classList.add('hidden');
}

async function submitDDayModal() {
  const titleInput = document.getElementById('ddayTitleInput');
  const dateInput = document.getElementById('ddayDateInput');
  const title = titleInput ? titleInput.value.trim() : '';
  const targetDate = dateInput ? dateInput.value : '';
  const note = (document.getElementById('ddayNoteInput')?.value || '').trim();
  if (!title) { showToast('請輸入名稱', 'ph-warning'); titleInput?.focus(); return; }
  if (!targetDate) { showToast('請選擇日期', 'ph-warning'); return; }

  const callback = ddayModalState.onSaved;
  let savedObj = null;
  if (ddayModalState.id) {
    const existing = ddays.find(d => d.id === ddayModalState.id);
    if (existing) {
      existing.title = title;
      existing.targetDate = targetDate;
      existing.color = ddayModalState.color || '';
      existing.isPinned = Boolean(ddayModalState.isPinned);
      existing.note = note;
      savedObj = existing;
    }
    await saveDDays();
    closeDDayModal();
    showToast(`已更新「${title}」`);
  } else {
    savedObj = {
      id: 'dday-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      title, targetDate, color: ddayModalState.color || '',
      isPinned: Boolean(ddayModalState.isPinned), note, createdAt: Date.now()
    };
    ddays.push(savedObj);
    await saveDDays();
    closeDDayModal();
    showToast(`已新增「${title}」`);
  }
  if (callback && savedObj) callback(savedObj);
  renderPlanView();
  renderHomeGoalsRow();
}

function requestDeleteDDayFromModal() {
  const targetId = ddayModalState.id;
  if (!targetId) return;
  const target = ddays.find(d => d.id === targetId);
  if (!target) return;
  triggerConfirm('刪除特別的日子', `確定要刪除「${target.title}」嗎？（已連結的目標會自動解除連結）`, async () => {
    ddays = ddays.filter(d => d.id !== targetId);
    let goalsChanged = false;
    goals.forEach(g => { if (g.ddayId === targetId) { g.ddayId = null; goalsChanged = true; } });
    await saveDDays();
    if (goalsChanged) await saveGoals();
    closeDDayModal();
    renderPlanView();
    renderHomeGoalsRow();
    showToast(`已刪除「${target.title}」`);
  });
}

function addDDayFromWish(goalId) {
  const wish = goals.find(g => g.id === goalId);
  if (!wish) return;
  openDDayModal(null, {
    presetTitle: wish.title,
    presetDate: wish.completedDate || getLocalDateYMD(new Date()),
    presetNote: `${wish.year} 年新年新希望達成紀念`,
    onSaved: async (savedDDay) => {
      wish.ddayId = savedDDay.id;
      await saveGoals();
      renderPlanView();
    }
  });
}

function getSortedYearWishes(year, includeArchived = false) {
  return goals
    .filter(g => g.type === 'annual' && g.year === year && (includeArchived || !g.isArchived))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || (a.createdAt - b.createdAt));
}

async function addQuickWish() {
  const input = document.getElementById('quickWishInput');
  const title = input ? input.value.trim() : '';
  if (!title) { showToast('請先輸入新希望內容', 'ph-warning'); input?.focus(); return; }
  const existing = getSortedYearWishes(planSelectedYear, false);
  const nextSort = existing.length > 0 ? Math.max(...existing.map(w => w.sortOrder || 0)) + 1 : 0;
  goals.push({
    id: 'goal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    type: 'annual', title, year: planSelectedYear,
    startDate: '', endDate: '', targetCount: 1, countUnit: '次', countMode: 'logs',
    activityIds: [], activityTargets: [], ddayId: null, color: '', note: '',
    completionStatus: 'none', isCompleted: false, completedDate: '',
    isArchived: false, sortOrder: nextSort, createdAt: Date.now()
  });
  await saveGoals();
  if (input) { input.value = ''; input.focus(); }
  renderPlanView();
  showToast(`已新增 ${planSelectedYear} 新希望`);
}

function copyYearWishesText() {
  const yearWishes = getSortedYearWishes(planSelectedYear, false);
  if (yearWishes.length === 0) { showToast('目前年度尚無新希望可複製', 'ph-warning'); return; }
  const lines = [`${planSelectedYear}年新年新希望`, ...yearWishes.map((w, i) => `${i + 1}. ${w.title}`)];
  copyTextToClipboard(lines.join('\n'), `已複製 ${planSelectedYear} 年新希望清單`);
}

function openCompletionStatusPopover(goalId, anchorEl) {
  const popover = document.getElementById('completionStatusPopover');
  if (!popover || !anchorEl) return;
  if (activePopoverGoalId === goalId && !popover.classList.contains('hidden')) {
    closeCompletionStatusPopover();
    return;
  }
  activePopoverGoalId = goalId;
  popover.classList.remove('hidden');
  const rect = anchorEl.getBoundingClientRect();
  const popWidth = 128;
  const popHeight = popover.offsetHeight || 110;
  let left = rect.right - popWidth;
  if (left < 8) left = 8;
  if (left + popWidth > window.innerWidth - 8) left = window.innerWidth - popWidth - 8;
  let top = rect.bottom + 6;
  if (top + popHeight > window.innerHeight - 12) top = Math.max(8, rect.top - popHeight - 6);
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function closeCompletionStatusPopover() {
  activePopoverGoalId = null;
  document.getElementById('completionStatusPopover')?.classList.add('hidden');
}

async function applyPopoverCompletionStatus(status) {
  const goalId = activePopoverGoalId;
  closeCompletionStatusPopover();
  if (!goalId) return;
  const goal = goals.find(g => g.id === goalId);
  if (!goal || goal.type !== 'annual') return;
  const nextStatus = ['done', 'half', 'none'].includes(status) ? status : 'none';
  goal.completionStatus = nextStatus;
  goal.isCompleted = nextStatus === 'done';
  goal.completedDate = nextStatus === 'done' ? getLocalDateYMD(new Date()) : '';
  await saveGoals();
  renderPlanView();
  if (nextStatus === 'done') showToast('已標記完成');
  else if (nextStatus === 'half') showToast('已標記半完成');
  else showToast('已恢復未完成');
}

async function toggleGoalManualDone(goalId) {
  const goal = goals.find(g => g.id === goalId);
  if (!goal || goal.type !== 'short') return;
  const isCurrentlyDone = getGoalCompletionStatus(goal) === 'done';
  goal.completionStatus = isCurrentlyDone ? 'none' : 'done';
  goal.isCompleted = !isCurrentlyDone;
  goal.completedDate = !isCurrentlyDone ? getLocalDateYMD(new Date()) : '';
  await saveGoals();
  renderPlanView();
  renderHomeGoalsRow();
  showToast(!isCurrentlyDone ? '已標記完成' : '已恢復未完成');
}

function openWishModal(goalId) {
  const wish = goals.find(g => g.id === goalId && g.type === 'annual');
  if (!wish) return;
  wishModalState = { id: wish.id, completionStatus: getGoalCompletionStatus(wish) };
  document.getElementById('wishTitleInput').value = wish.title || '';
  const noteInput = document.getElementById('wishNoteInput');
  noteInput.value = wish.note || '';
  noteInput.style.height = 'auto';
  renderWishModalStatusButtons();
  document.getElementById('wishModal')?.classList.remove('hidden');
  autoResizeTextarea(noteInput);
  setTimeout(() => document.getElementById('wishTitleInput')?.focus(), 50);
}

function closeWishModal() {
  wishModalState = { id: null, completionStatus: 'none' };
  document.getElementById('wishModal')?.classList.add('hidden');
}

function setWishModalStatus(status) {
  wishModalState.completionStatus = ['done', 'half', 'none'].includes(status) ? status : 'none';
  renderWishModalStatusButtons();
}

function renderWishModalStatusButtons() {
  const activeCls = 'py-1.5 rounded-lg font-bold transition bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white shadow-xs';
  const inactiveCls = 'py-1.5 rounded-lg font-semibold transition text-neutral-500 dark:text-neutral-400';
  document.getElementById('wishStatusBtnNone').className = wishModalState.completionStatus === 'none' ? activeCls : inactiveCls;
  document.getElementById('wishStatusBtnHalf').className = wishModalState.completionStatus === 'half' ? activeCls : inactiveCls;
  document.getElementById('wishStatusBtnDone').className = wishModalState.completionStatus === 'done' ? activeCls : inactiveCls;
}

async function submitWishModal() {
  const titleInput = document.getElementById('wishTitleInput');
  const title = titleInput ? titleInput.value.trim() : '';
  if (!title) { showToast('請輸入內容', 'ph-warning'); titleInput?.focus(); return; }
  const wish = goals.find(g => g.id === wishModalState.id);
  if (!wish) return;
  wish.title = title;
  wish.note = (document.getElementById('wishNoteInput')?.value || '').trim();
  wish.completionStatus = wishModalState.completionStatus;
  wish.isCompleted = wishModalState.completionStatus === 'done';
  wish.completedDate = wish.isCompleted ? (wish.completedDate || getLocalDateYMD(new Date())) : '';
  await saveGoals();
  closeWishModal();
  renderPlanView();
  showToast('已更新新年新希望');
}

function updateWishSortNumbersLive(listEl) {
  Array.from(listEl.querySelectorAll('.wish-drag-row')).forEach((row, i) => {
    const numEl = row.querySelector('.wish-num-label');
    if (numEl) numEl.innerText = `${i + 1}.`;
  });
}

const wishDragSort = createVerticalDragSort({
  getDrag: () => wishSortDrag,
  setDrag: v => { wishSortDrag = v; },
  placeholderClass: 'wish-sort-placeholder',
  ghostClass: 'wish-sort-ghost',
  getScrollEl: () => document.getElementById('mainContainer'),
  scrollSpeed: 420,
  shouldIgnoreDown: e => Boolean(e.target.closest('button')),
  getDelayMs: e => e.target.closest('.wish-num-label') ? 90 : 280,
  onActivate: () => closeCompletionStatusPopover(),
  onOrderChange: listEl => updateWishSortNumbersLive(listEl),
  onFinish: async (drag, commit) => {
    if (!drag.active) return;
    suppressWishClickUntil = Date.now() + 260;
    if (commit) {
      [...drag.list.children].map(el => el.dataset.goalId).filter(Boolean).forEach((id, idx) => {
        const g = goals.find(x => x.id === id);
        if (g) g.sortOrder = idx;
      });
      await saveGoals();
    }
    renderPlanView();
  }
});

function setupWishRowDrag(rowEl, listEl) {
  wishDragSort.bindItem(rowEl, rowEl, listEl);
}

function getGoalDateWindow(goal) {
  const now = new Date();
  const sDate = parseLocalYMD(goal.startDate);
  const eDate = parseLocalYMD(goal.endDate);
  const start = sDate ? sDate.getTime() : 0;
  const end = eDate ? new Date(eDate.getFullYear(), eDate.getMonth(), eDate.getDate(), 23, 59, 59, 999).getTime() : Number.MAX_SAFE_INTEGER;
  let elapsedPct = null;
  if (sDate && eDate && end > start) elapsedPct = Math.min(100, Math.max(0, Math.round(((now.getTime() - start) / (end - start)) * 100)));
  const sLabel = goal.startDate ? goal.startDate.replace(/-/g, '/') : '';
  const eLabel = goal.endDate ? goal.endDate.replace(/-/g, '/') : '';
  let label = '不限區間';
  if (sLabel && eLabel) label = `${sLabel}~${eLabel}`;
  else if (sLabel) label = `${sLabel} 起`;
  else if (eLabel) label = `至 ${eLabel}`;
  return { start, end, elapsedPct, label };
}

function getElapsedRemainingLabel(windowInfo) {
  if (!windowInfo || windowInfo.end === Number.MAX_SAFE_INTEGER) return '';
  const nowMs = Date.now();
  if (windowInfo.start > 0 && nowMs < windowInfo.start) return `${Math.max(1, Math.ceil((windowInfo.start - nowMs) / (1000 * 60 * 60 * 24)))} 天後開始`;
  const remMs = windowInfo.end - nowMs;
  if (remMs <= 0) return '已結束';
  const remHours = Math.ceil(remMs / (1000 * 60 * 60));
  if (remHours < 24) return `剩 ${remHours} 小時`;
  return `剩 ${Math.ceil(remMs / (1000 * 60 * 60 * 24))} 天`;
}

function getNormalizedActivityTargets(goal) {
  if (Array.isArray(goal.activityTargets) && goal.activityTargets.length > 0) return goal.activityTargets;
  if (Array.isArray(goal.activityIds) && goal.activityIds.length > 0) {
    return goal.activityIds.map(id => ({
      activityId: id,
      targetCount: Math.max(1, parseInt(goal.targetCount, 10) || 1),
      countUnit: goal.countUnit || '次',
      countMode: goal.countMode === 'days' ? 'days' : 'logs'
    }));
  }
  return [];
}

function computeGoalProgress(goal) {
  const validConfigs = getNormalizedActivityTargets(goal)
    .map(cfg => ({ cfg, activity: activities.find(a => a.id === cfg.activityId) }))
    .filter(pair => Boolean(pair.activity));
  const windowInfo = getGoalDateWindow(goal);
  if (validConfigs.length === 0) {
    const done = getGoalCompletionStatus(goal) === 'done';
    return { isManual: true, percent: done ? 100 : 0, isAchieved: done, achievedItemsCount: done ? 1 : 0, totalItemsCount: 1, hasActionableUnachievedToday: !done, windowInfo, perActivity: [] };
  }
  const todayStr = getLocalDateYMD(new Date());
  let ratioSum = 0, achievedItemsCount = 0, hasActionableUnachievedToday = false;
  const perActivity = validConfigs.map(({ cfg, activity }) => {
    const target = Math.max(1, parseInt(cfg.targetCount, 10) || 1);
    const unit = (cfg.countUnit || '次').trim() || '次';
    const mode = cfg.countMode === 'days' ? 'days' : 'logs';
    const actDays = new Set();
    let actLogs = 0;
    (activity.history || []).forEach(h => {
      if (h.timestamp >= windowInfo.start && h.timestamp <= windowInfo.end) {
        actLogs++;
        actDays.add(getLocalDateYMD(new Date(h.timestamp)));
      }
    });
    const current = mode === 'days' ? actDays.size : actLogs;
    const ratio = Math.min(1, current / target);
    const percent = Math.round(ratio * 100);
    const isAchieved = current >= target;
    const hasLoggedToday = actDays.has(todayStr);
    ratioSum += ratio;
    if (isAchieved) achievedItemsCount++;
    if (!activity.isArchived && !isAchieved && !(mode === 'days' && hasLoggedToday)) hasActionableUnachievedToday = true;
    return { activity, current, target, unit, mode, percent, isAchieved, hasLoggedToday };
  });
  return {
    isManual: false,
    percent: Math.min(100, Math.round((ratioSum / perActivity.length) * 100)),
    isAchieved: achievedItemsCount === perActivity.length,
    achievedItemsCount, totalItemsCount: perActivity.length, hasActionableUnachievedToday, windowInfo, perActivity
  };
}

function isGoalRelatedToToday(goal) {
  if (!goal || goal.isArchived || goal.type !== 'short') return false;
  const todayStr = getLocalDateYMD(new Date());
  if (goal.startDate && todayStr < goal.startDate) return false;
  if (goal.endDate && todayStr > goal.endDate) return false;
  const prog = computeGoalProgress(goal);
  if (prog.isAchieved) return false;
  if (!prog.isManual && !prog.hasActionableUnachievedToday) return false;
  return true;
}

function renderHomeGoalsRow() {
  const rowEl = document.getElementById('homeGoalsRow');
  if (!rowEl) return;
  const relevant = goals.filter(isGoalRelatedToToday);
  if (relevant.length === 0) { rowEl.classList.add('hidden'); rowEl.innerHTML = ''; return; }
  rowEl.classList.remove('hidden');
  rowEl.innerHTML = `<i class="ph ph-target text-sm text-neutral-500 dark:text-neutral-400 flex-shrink-0" title="進行中的計畫目標" aria-hidden="true"></i>
    <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x flex-1 min-w-0">
      ${relevant.map(g => {
        const bgColor = g.color || '#2563EB';
        return `<button type="button" onclick="jumpToPlanGoal('${g.id}')" style="background-color:${bgColor}; color:${getContrastTextColor(bgColor)};" class="px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap shadow-xs active:scale-95 transition flex-shrink-0">${escapeHTML(g.title)}</button>`;
      }).join('')}
    </div>`;
}

function jumpToPlanGoal(goalId, isArchived = false) {
  const targetTab = isArchived ? 'archived' : 'short';
  planShortScopeFilter = 'ALL';
  if (currentView !== 'plan') { planSubTab = targetTab; switchView('plan'); }
  switchPlanSubTab(targetTab);
  setTimeout(() => {
    const card = document.getElementById(`plan-goal-card-${goalId}`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('goal-jump-highlight');
      setTimeout(() => card.classList.remove('goal-jump-highlight'), 1700);
    }
  }, 90);
}

function createShortGoalCard(goal) {
  const progress = computeGoalProgress(goal);
  const linkedDDay = goal.ddayId ? ddays.find(d => d.id === goal.ddayId) : null;
  const customColor = goal.color || '';
  const card = document.createElement('div');
  card.id = `plan-goal-card-${goal.id}`;
  card.className = 'p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 space-y-2 transition-all duration-200';
  const rangeTag = `<span class="text-[10px] font-mono leading-none px-1.5 py-[2px] rounded bg-neutral-200/70 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-semibold whitespace-nowrap">${escapeHTML(progress.windowInfo.label)}</span>`;
  const achievedTag = progress.isAchieved ? `<span class="text-[10px] leading-none px-1.5 py-[2px] rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold whitespace-nowrap">達成</span>` : '';
  let ddayTag = '';
  if (linkedDDay) {
    const info = getDDayInfo(linkedDDay.targetDate);
    const styleAttr = linkedDDay.color ? `style="background-color:${hexToRgba(linkedDDay.color, 0.14)}; color:${linkedDDay.color};"` : '';
    const cls = linkedDDay.color ? '' : 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400';
    ddayTag = `<button type="button" onclick="openDDayModal('${linkedDDay.id}')" ${styleAttr} class="text-[10px] font-mono leading-none font-bold px-1.5 py-[2px] rounded ${cls} hover:opacity-80 transition whitespace-nowrap">${escapeHTML(linkedDDay.title)} ${escapeHTML(info.badge)}</button>`;
  }
  const barFillStyle = progress.isAchieved ? 'background-color: #10b981;' : (customColor ? `background-color: ${customColor};` : '');
  const barFillCls = (!progress.isAchieved && !customColor) ? 'bg-blue-600 dark:bg-blue-400' : '';
  const showElapsedBar = progress.windowInfo.elapsedPct !== null && !goal.isArchived;
  const clampedElapsedPct = showElapsedBar ? Math.min(99, Math.max(1, progress.windowInfo.elapsedPct)) : 0;
  const elapsedMarkerHTML = showElapsedBar ? `<div class="absolute top-0 bottom-0 w-0.5 bg-neutral-900/60 dark:bg-white/80 rounded-full pointer-events-none z-10" style="left: ${clampedElapsedPct}%;" title="時間進度：已過 ${progress.windowInfo.elapsedPct}%"></div>` : '';
  const remainingLabel = !goal.isArchived ? getElapsedRemainingLabel(progress.windowInfo) : '';
  const elapsedLegendHTML = (showElapsedBar || remainingLabel)
    ? `<div class="flex items-center justify-between text-[10px] font-mono text-neutral-400 leading-none pt-0.5">${showElapsedBar ? `<span>時間已過 ${progress.windowInfo.elapsedPct}%</span>` : '<span></span>'}${remainingLabel ? `<span>${escapeHTML(remainingLabel)}</span>` : ''}</div>`
    : '';

  let bodyHTML = '';
  if (progress.isManual) {
    const done = progress.isAchieved;
    const manualBtn = !goal.isArchived
      ? `<button type="button" onclick="toggleGoalManualDone('${goal.id}')" class="px-2.5 py-1 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-700 dark:text-neutral-300'}"><i class="ph${done ? '-fill' : ''} ph-check-circle text-sm"></i><span>${done ? '已完成' : '標記完成'}</span></button>`
      : `<span class="text-[11px] font-semibold ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400'}">${done ? '已完成' : '未完成'}</span>`;
    bodyHTML = `<div class="flex items-center justify-end gap-2 pt-0.5">${manualBtn}</div>`;
  } else {
    const overallSummaryLabel = progress.totalItemsCount === 1
      ? `${progress.perActivity[0].current} / ${progress.perActivity[0].target} ${escapeHTML(progress.perActivity[0].unit)}`
      : `已達標 ${progress.achievedItemsCount} / ${progress.totalItemsCount} 項`;
    const linkedRowsHTML = progress.perActivity.map(item => {
      const { activity, current, target, unit, mode, percent, isAchieved } = item;
      const dot = activity.color ? `<span class="w-1.5 h-1.5 rounded-full flex-shrink-0" style="background-color:${activity.color}"></span>` : `<span class="w-1.5 h-1.5 rounded-full bg-neutral-400 flex-shrink-0"></span>`;
      const itemBarStyle = isAchieved ? 'background-color: #10b981;' : (activity.color ? `background-color: ${activity.color};` : '');
      const itemBarCls = (!isAchieved && !activity.color) ? 'bg-neutral-700 dark:bg-neutral-300' : '';
      const modeBadge = mode === 'days' ? `<span class="text-[9px] px-1 py-0.2 rounded bg-neutral-100 dark:bg-neutral-700/80 text-neutral-500 dark:text-neutral-400 flex-shrink-0">天數</span>` : '';
      const checkIcon = isAchieved ? `<i class="ph-fill ph-check-circle text-xs text-emerald-600 dark:text-emerald-400 flex-shrink-0"></i>` : '';
      const quickBtn = !goal.isArchived ? `<button type="button" onclick="quickReLog('${activity.id}')" class="w-5 h-5 rounded-md bg-neutral-100 dark:bg-neutral-700/80 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 text-neutral-700 dark:text-neutral-300 flex items-center justify-center transition active:scale-90 flex-shrink-0" title="快速打卡「${escapeHTML(activity.name)}」"><i class="ph ph-plus text-[11px] font-bold"></i></button>` : '';
      return `<div class="p-2 rounded-xl bg-white dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/70 space-y-1">
        <div class="flex items-center justify-between gap-2 text-[11px]"><div class="flex items-center gap-1.5 min-w-0">${dot}<span class="font-semibold text-neutral-800 dark:text-neutral-200 truncate">${escapeHTML(activity.name)}</span>${modeBadge}${checkIcon}</div><div class="flex items-center gap-1.5 flex-shrink-0"><span class="font-mono text-[11px] font-bold ${isAchieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-600 dark:text-neutral-300'}">${current}/${target} ${escapeHTML(unit)}</span>${quickBtn}</div></div>
        <div class="w-full h-1.5 rounded-full bg-neutral-200/80 dark:bg-neutral-700 overflow-hidden"><div class="h-full rounded-full transition-all duration-300 ${itemBarCls}" style="width: ${percent}%; ${itemBarStyle}"></div></div>
      </div>`;
    }).join('');
    bodyHTML = `<div class="space-y-1.5">
      <div class="flex items-center justify-between text-[11px] font-mono"><span class="font-bold text-neutral-800 dark:text-neutral-200">${overallSummaryLabel}</span><span class="font-bold ${progress.isAchieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-500 dark:text-neutral-400'}">${progress.percent}%</span></div>
      <div class="relative w-full h-2 rounded-full bg-neutral-200/90 dark:bg-neutral-800 overflow-hidden"><div class="h-full rounded-full transition-all duration-300 ${barFillCls}" style="width: ${progress.percent}%; ${barFillStyle}"></div>${elapsedMarkerHTML}</div>
      ${elapsedLegendHTML}
      <div class="space-y-1.5 pt-1">${linkedRowsHTML}</div>
    </div>`;
  }

  const catTag = goal.category ? `<span class="text-[10px] leading-none px-1.5 py-[2px] rounded bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold whitespace-nowrap">${escapeHTML(goal.category)}</span>` : '';
  const archiveIcon = goal.isArchived ? 'ph-arrow-counter-clockwise' : 'ph-archive-box';
  card.innerHTML = `<div class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-1.5 flex-wrap min-w-0 flex-1 min-h-[18px]"><span class="font-bold text-xs text-neutral-900 dark:text-neutral-100 break-words leading-[18px]">${escapeHTML(goal.title)}</span>${catTag}${rangeTag}${achievedTag}${ddayTag}</div>
      <div class="flex items-center gap-1 flex-shrink-0 h-[18px]">
        <button type="button" onclick="openGoalModal('${goal.id}')" class="w-[18px] h-[18px] rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center" title="編輯"><i class="ph ph-pencil-simple text-xs"></i></button>
        <button type="button" onclick="toggleArchiveGoal('${goal.id}')" class="w-[18px] h-[18px] rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center" title="${goal.isArchived ? '解除封存' : '封存'}"><i class="ph ${archiveIcon} text-xs"></i></button>
        <button type="button" onclick="requestDeleteGoal('${goal.id}')" class="w-[18px] h-[18px] rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 hover:text-red-500 flex items-center justify-center" title="刪除"><i class="ph ph-trash text-xs"></i></button>
      </div>
    </div>${bodyHTML}${goal.note ? `<p class="text-[11px] text-neutral-400 dark:text-neutral-500 whitespace-pre-line break-words leading-snug pt-0.5">${linkifyText(goal.note)}</p>` : ''}`;
  return card;
}

async function toggleArchiveGoal(goalId) {
  const g = goals.find(x => x.id === goalId);
  if (!g) return;
  g.isArchived = !g.isArchived;
  await saveGoals();
  renderPlanView();
  renderHomeGoalsRow();
  showToast(g.isArchived ? `已封存「${g.title}」` : `已解除封存「${g.title}」`);
}

function requestDeleteGoal(goalId) {
  const g = goals.find(x => x.id === goalId);
  if (!g) return;
  triggerConfirm('刪除確認', `確定要刪除「${g.title}」嗎？`, async () => {
    goals = goals.filter(x => x.id !== goalId);
    await saveGoals();
    renderPlanView();
    renderHomeGoalsRow();
    showToast(`已刪除「${g.title}」`);
  });
}

function renderPlanSearchResults(query = '') {
  const box = document.getElementById('planSearchResultBox');
  const titleEl = document.getElementById('planSearchResultTitle');
  const badgeEl = document.getElementById('planSearchResultBadge');
  const listEl = document.getElementById('planSearchResultList');
  const clearBtn = document.getElementById('clearPlanSearchBtn');
  if (!box || !listEl) return;
  const q = query.trim().toLowerCase();
  if (!q) { box.classList.add('hidden'); clearBtn?.classList.add('hidden'); listEl.innerHTML = ''; return; }
  clearBtn?.classList.remove('hidden');
  box.classList.remove('hidden');
  listEl.innerHTML = '';

  const matchedDDays = ddays.filter(item =>
    (item.title || '').toLowerCase().includes(q) || (item.note || '').toLowerCase().includes(q) ||
    (item.targetDate || '').toLowerCase().includes(q) || (item.targetDate || '').replace(/-/g, '/').toLowerCase().includes(q)
  ).sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
    const ia = getDDayInfo(a.targetDate), ib = getDDayInfo(b.targetDate);
    const rank = s => s === 'today' ? 0 : (s === 'future' ? 1 : 2);
    if (rank(ia.state) !== rank(ib.state)) return rank(ia.state) - rank(ib.state);
    return ia.state === 'future' ? ia.diffDays - ib.diffDays : ib.diffDays - ia.diffDays;
  });

  const matchedWishes = goals.filter(g => g.type === 'annual').filter(wish => {
    const linkedDDay = wish.ddayId ? ddays.find(d => d.id === wish.ddayId) : null;
    return (wish.title || '').toLowerCase().includes(q) || (wish.note || '').toLowerCase().includes(q) ||
      String(wish.year || '').includes(q) || Boolean(linkedDDay && (linkedDDay.title || '').toLowerCase().includes(q));
  }).sort((a, b) => ((b.year || 0) - (a.year || 0)) || (a.sortOrder - b.sortOrder) || (a.createdAt - b.createdAt));

  const matchedShortGoals = goals.filter(g => g.type === 'short').filter(goal => {
    const linkedDDay = goal.ddayId ? ddays.find(d => d.id === goal.ddayId) : null;
    const actMatch = getNormalizedActivityTargets(goal).some(t => {
      const act = activities.find(a => a.id === t.activityId);
      return act && ((act.name || '').toLowerCase().includes(q) || (act.categories || []).some(c => c.toLowerCase().includes(q)));
    });
    return (goal.title || '').toLowerCase().includes(q) || (goal.note || '').toLowerCase().includes(q) ||
      (goal.startDate || '').includes(q) || (goal.endDate || '').includes(q) ||
      Boolean(linkedDDay && (linkedDDay.title || '').toLowerCase().includes(q)) || actMatch;
  }).sort((a, b) => (Boolean(a.isArchived) !== Boolean(b.isArchived) ? (a.isArchived ? 1 : -1) : (b.createdAt || 0) - (a.createdAt || 0)));

  const totalCount = matchedDDays.length + matchedWishes.length + matchedShortGoals.length;
  if (titleEl) titleEl.innerText = `「${query.trim()}」搜尋結果`;
  if (badgeEl) badgeEl.innerText = `${totalCount} 項`;
  if (totalCount === 0) { listEl.innerHTML = '<div class="py-4 text-center text-xs text-neutral-400">找不到相符的特別日子、新希望或計畫目標</div>'; return; }

  if (matchedDDays.length > 0) {
    const group = document.createElement('div');
    group.className = 'space-y-1';
    group.innerHTML = `<div class="text-[10px] font-bold text-neutral-500 px-0.5">特別的日子 (${matchedDDays.length})</div>`;
    matchedDDays.forEach(item => {
      const info = getDDayInfo(item.targetDate);
      const card = document.createElement('button');
      card.type = 'button';
      card.onclick = () => openDDayModal(item.id);
      card.className = 'w-full p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-left space-y-0.5';
      if (item.color) card.style.borderLeft = `3px solid ${item.color}`;
      card.innerHTML = `<div class="flex items-center justify-between gap-2 text-xs"><div class="flex items-center gap-1 min-w-0"><span class="font-bold truncate">${escapeHTML(item.title)}</span>${item.isPinned ? '<i class="ph-fill ph-push-pin text-[11px] text-blue-600"></i>' : ''}</div><div class="flex items-baseline gap-1.5 font-mono"><span class="text-xs font-black" style="${item.color ? `color:${item.color}` : ''}">${escapeHTML(info.badge)}</span><span class="text-[10px] text-neutral-400">${escapeHTML(item.targetDate.replace(/-/g, '/'))}</span></div></div>${item.note ? `<p class="text-[11px] text-neutral-500 line-clamp-2 break-words">${linkifyText(item.note)}</p>` : ''}`;
      group.appendChild(card);
    });
    listEl.appendChild(group);
  }

  if (matchedWishes.length > 0) {
    const group = document.createElement('div');
    group.className = 'space-y-1';
    group.innerHTML = `<div class="text-[10px] font-bold text-neutral-500 px-0.5">新年新希望 (${matchedWishes.length})</div>`;
    matchedWishes.forEach(wish => {
      const st = getGoalCompletionStatus(wish);
      const iconHTML = st === 'done' ? '<i class="ph-fill ph-check-circle text-sm"></i>' : (st === 'half' ? getHalfCircleIconHTML('w-3.5 h-3.5') : '<i class="ph ph-circle text-sm text-neutral-400"></i>');
      const card = document.createElement('button');
      card.type = 'button';
      card.onclick = () => openWishModal(wish.id);
      card.className = 'w-full p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-left space-y-0.5';
      card.innerHTML = `<div class="flex items-center justify-between gap-2 text-xs"><div class="flex items-center gap-1.5 min-w-0 flex-1">${iconHTML}<span class="font-bold truncate">${escapeHTML(wish.title)}</span>${wish.isArchived ? '<span class="text-[9px] px-1.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400">已封存</span>' : ''}</div><span class="text-[10px] font-mono text-neutral-400">${wish.year} 年</span></div>`;
      group.appendChild(card);
    });
    listEl.appendChild(group);
  }

  if (matchedShortGoals.length > 0) {
    const group = document.createElement('div');
    group.className = 'space-y-1';
    group.innerHTML = `<div class="text-[10px] font-bold text-neutral-500 px-0.5">計畫目標 (${matchedShortGoals.length})</div>`;
    matchedShortGoals.forEach(goal => {
      const progress = computeGoalProgress(goal);
      const card = document.createElement('button');
      card.type = 'button';
      card.onclick = () => jumpToPlanGoal(goal.id, Boolean(goal.isArchived));
      card.className = 'w-full p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-left space-y-1';
      card.innerHTML = `<div class="flex items-center justify-between gap-2 text-xs"><span class="font-bold truncate">${escapeHTML(goal.title)}</span><span class="text-[10px] font-mono font-bold ${progress.isAchieved ? 'text-emerald-600' : 'text-neutral-500'}">${progress.isAchieved ? '達成' : `${progress.percent}%`}</span></div><div class="text-[10px] text-neutral-400 font-mono">${escapeHTML(progress.windowInfo.label)}</div>`;
      group.appendChild(card);
    });
    listEl.appendChild(group);
  }
}

function renderPlanView() {
  renderPlanSearchResults(document.getElementById('planSearchInput')?.value || '');
  const ddayCountBadge = document.getElementById('planDDayCountBadge');
  const ddayEmpty = document.getElementById('planDDayEmpty');
  const ddayWrap = document.getElementById('planDDayScrollWrap');
  const ddayGrid = document.getElementById('planDDayGrid');
  if (ddayCountBadge) ddayCountBadge.innerText = String(ddays.length);

  const sortedDDays = [...ddays].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
    const ia = getDDayInfo(a.targetDate), ib = getDDayInfo(b.targetDate);
    const rank = s => s === 'today' ? 0 : (s === 'future' ? 1 : 2);
    if (rank(ia.state) !== rank(ib.state)) return rank(ia.state) - rank(ib.state);
    return ia.state === 'future' ? ia.diffDays - ib.diffDays : ib.diffDays - ia.diffDays;
  });

  if (ddays.length === 0) {
    ddayEmpty?.classList.remove('hidden');
    ddayWrap?.classList.add('hidden');
  } else {
    ddayEmpty?.classList.add('hidden');
    ddayWrap?.classList.remove('hidden');
    if (ddayGrid) {
      ddayGrid.innerHTML = '';
      sortedDDays.forEach(item => {
        const info = getDDayInfo(item.targetDate);
        const card = document.createElement('button');
        card.type = 'button';
        card.onclick = () => openDDayModal(item.id);
        card.className = 'p-2.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 text-left space-y-1 transition active:scale-[0.98] min-w-0';
        if (item.color) card.style.borderLeft = `3px solid ${item.color}`;
        const badgeColorStyle = item.color ? `style="color:${item.color};"` : '';
        const badgeColorCls = item.color ? '' : (info.state === 'today' ? 'text-blue-600 dark:text-blue-400' : (info.state === 'future' ? 'text-neutral-950 dark:text-white' : 'text-neutral-500 dark:text-neutral-400'));
        card.innerHTML = `<div class="w-full flex items-center justify-between gap-1"><span class="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">${escapeHTML(item.title)}</span>${item.isPinned ? '<i class="ph-fill ph-push-pin text-[11px] text-blue-600 dark:text-blue-400 flex-shrink-0"></i>' : ''}</div>
          <div class="w-full flex items-baseline justify-between gap-1"><span class="text-base font-black font-mono leading-tight ${badgeColorCls}" ${badgeColorStyle}>${escapeHTML(info.badge)}</span><span class="text-[10px] font-mono text-neutral-400 truncate">${escapeHTML(item.targetDate.replace(/-/g, '/'))}</span></div>`;
        ddayGrid.appendChild(card);
      });
    }
    syncDDayGridMaxHeight();
  }

  const yearWishes = getSortedYearWishes(planSelectedYear, false);
  const wishScore = yearWishes.reduce((sum, w) => { const st = getGoalCompletionStatus(w); return sum + (st === 'done' ? 1 : (st === 'half' ? 0.5 : 0)); }, 0);
  const wishScoreStr = Number.isInteger(wishScore) ? String(wishScore) : wishScore.toFixed(1);
  const wishPct = yearWishes.length > 0 ? Math.round((wishScore / yearWishes.length) * 100) : 0;
  const sumAnnualLabel = document.getElementById('planSummaryAnnualLabel');
  const sumAnnualVal = document.getElementById('planSummaryAnnualVal');
  const sumAnnualPct = document.getElementById('planSummaryAnnualPct');
  if (sumAnnualLabel) sumAnnualLabel.innerText = `${planSelectedYear} 新希望達標率`;
  if (sumAnnualVal) sumAnnualVal.innerText = `${wishScoreStr}/${yearWishes.length}`;
  if (sumAnnualPct) {
    sumAnnualPct.innerText = `${wishPct}%`;
    sumAnnualPct.className = (wishPct === 100 && yearWishes.length > 0) ? 'text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 flex-shrink-0' : 'text-xs font-mono font-bold text-blue-600 dark:text-blue-400 flex-shrink-0';
  }

  const activeShortGoals = goals.filter(g => g.type === 'short' && !g.isArchived);
  const achievedShortCount = activeShortGoals.filter(g => computeGoalProgress(g).isAchieved).length;
  const shortPct = activeShortGoals.length > 0 ? Math.round((achievedShortCount / activeShortGoals.length) * 100) : 0;
  if (document.getElementById('planSummaryShortVal')) document.getElementById('planSummaryShortVal').innerText = `${achievedShortCount}/${activeShortGoals.length}`;
  if (document.getElementById('planSummaryShortPct')) document.getElementById('planSummaryShortPct').innerText = `${shortPct}%`;

  const thisYear = new Date().getFullYear();
  const yearLabelBtn = document.getElementById('planYearLabelBtn');
  if (yearLabelBtn) {
    yearLabelBtn.innerText = String(planSelectedYear);
    yearLabelBtn.className = planSelectedYear !== thisYear ? 'px-1 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 transition whitespace-nowrap' : 'px-1 text-xs font-mono font-bold text-neutral-900 dark:text-neutral-100 transition whitespace-nowrap';
  }
  const wishInput = document.getElementById('quickWishInput');
  if (wishInput) wishInput.placeholder = `新增 ${planSelectedYear} 新希望...`;

  const annualList = document.getElementById('planAnnualList');
  if (planSubTab === 'annual' && annualList) {
    annualList.innerHTML = '';
    if (yearWishes.length === 0) {
      annualList.innerHTML = `<div class="py-8 text-center text-xs text-neutral-400">${planSelectedYear} 年尚未設定新年新希望</div>`;
    } else {
      yearWishes.forEach((wish, idx) => {
        const st = getGoalCompletionStatus(wish);
        const linkedDDay = wish.ddayId ? ddays.find(d => d.id === wish.ddayId) : null;
        const row = document.createElement('div');
        row.className = 'wish-drag-row flex items-start justify-between gap-2 px-3 py-1.5 hover:bg-neutral-100/60 dark:hover:bg-neutral-800/40 transition select-none touch-pan-y';
        row.dataset.goalId = wish.id;
        const statusIconHTML = st === 'done' ? '<i class="ph-fill ph-check-circle text-sm text-neutral-900 dark:text-white"></i>' : (st === 'half' ? getHalfCircleIconHTML('w-3.5 h-3.5') : '<i class="ph ph-circle text-sm text-neutral-400"></i>');
        let ddayChipHTML = '';
        if (linkedDDay) ddayChipHTML = `<button type="button" onclick="event.stopPropagation(); openDDayModal('${linkedDDay.id}')" class="inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap flex-shrink-0"><i class="ph ph-calendar-star text-[11px]"></i>${escapeHTML(getDDayInfo(linkedDDay.targetDate).badge)}</button>`;
        else if (st === 'done') ddayChipHTML = `<button type="button" onclick="event.stopPropagation(); addDDayFromWish('${wish.id}')" class="inline-flex items-center gap-0.5 text-[10px] text-neutral-400 hover:text-blue-600 transition whitespace-nowrap flex-shrink-0"><i class="ph ph-calendar-plus text-[11px]"></i>紀念日</button>`;
        row.innerHTML = `<div class="flex items-start gap-1.5 min-w-0 flex-1 cursor-pointer" onclick="if(Date.now() > suppressWishClickUntil) openWishModal('${wish.id}')">
            <span class="wish-num-label inline-flex items-center justify-end min-w-[1.4rem] h-[22px] text-xs font-bold text-neutral-900 dark:text-neutral-100 leading-[22px] flex-shrink-0 cursor-grab font-mono tabular-nums">${idx + 1}.</span>
            <div class="min-w-0 flex-1"><div class="flex items-center gap-1.5 flex-wrap min-h-[22px] leading-[22px]"><span class="text-xs font-bold text-neutral-900 dark:text-neutral-100 break-words leading-[22px]">${escapeHTML(wish.title)}</span>${ddayChipHTML}</div>${wish.note ? `<div class="text-[11px] text-neutral-400 leading-snug whitespace-pre-line break-words mt-0.5">${escapeHTML(wish.note)}</div>` : ''}</div>
          </div>
          <div class="flex items-center gap-1 flex-shrink-0 h-[22px]">
            <button type="button" onclick="event.stopPropagation(); openCompletionStatusPopover('${wish.id}', this)" class="w-6 h-6 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center" title="切換完成狀態">${statusIconHTML}</button>
            <button type="button" onclick="event.stopPropagation(); requestDeleteGoal('${wish.id}')" class="w-6 h-6 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 hover:text-red-500 flex items-center justify-center" title="刪除"><i class="ph ph-trash text-sm"></i></button>
          </div>`;
        setupWishRowDrag(row, annualList);
        annualList.appendChild(row);
      });
    }
  }

  const shortList = document.getElementById('planShortList');
  if (planSubTab === 'short' && shortList) {
    renderPlanScopeTabs();
    shortList.innerHTML = '';
    let filteredShort = [...activeShortGoals];
    if (planShortScopeFilter === 'DONE') filteredShort = filteredShort.filter(g => computeGoalProgress(g).isAchieved);
    else if (planShortScopeFilter.startsWith('CAT:')) {
      const targetCat = planShortScopeFilter.slice(4);
      filteredShort = filteredShort.filter(g => (g.category || '').trim() === targetCat);
    }
    if (filteredShort.length === 0) {
      shortList.innerHTML = `<div class="py-10 px-4 text-center space-y-1 rounded-2xl bg-neutral-50/70 dark:bg-neutral-900/40 border border-dashed border-neutral-200 dark:border-neutral-800">
        <p class="text-xs font-medium text-neutral-500">${planShortScopeFilter === 'DONE' ? '尚無已完成的計畫目標' : '尚無符合條件的計畫目標'}</p>
        <p class="text-[11px] text-neutral-400">${planShortScopeFilter === 'DONE' ? '達成目標後會自動出現在這裡' : '點擊右上方「新增目標」開始追蹤'}</p>
      </div>`;
    } else filteredShort.forEach(g => shortList.appendChild(createShortGoalCard(g)));
  }

  const archivedList = document.getElementById('planArchivedList');
  if (planSubTab === 'archived' && archivedList) {
    const archivedWishes = goals.filter(g => g.isArchived && g.type === 'annual').sort((a, b) => (b.year || 0) - (a.year || 0));
    const archivedShorts = goals.filter(g => g.isArchived && g.type === 'short');
    archivedList.innerHTML = '';
    if (archivedWishes.length === 0 && archivedShorts.length === 0) {
      archivedList.innerHTML = '<div class="py-10 text-center text-xs text-neutral-400">目前沒有已封存的項目</div>';
    } else {
      if (archivedWishes.length > 0) {
        const title = document.createElement('div');
        title.className = 'text-[11px] font-bold text-neutral-400 px-1 pt-0.5';
        title.innerText = `已封存新年新希望 (${archivedWishes.length})`;
        archivedList.appendChild(title);
        archivedWishes.forEach(w => {
          const row = document.createElement('div');
          row.className = 'p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 opacity-85';
          row.innerHTML = `<div class="min-w-0 flex-1"><div class="text-xs font-bold truncate">${escapeHTML(w.title)}</div><div class="text-[10px] font-mono text-neutral-400">${w.year} 年</div></div>
            <div class="flex items-center gap-1"><button type="button" onclick="toggleArchiveGoal('${w.id}')" class="px-2 py-1 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-[11px] font-bold">解封</button><button type="button" onclick="requestDeleteGoal('${w.id}')" class="p-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-red-500"><i class="ph ph-trash text-xs"></i></button></div>`;
          archivedList.appendChild(row);
        });
      }
      if (archivedShorts.length > 0) {
        const title = document.createElement('div');
        title.className = 'text-[11px] font-bold text-neutral-400 px-1 pt-1.5';
        title.innerText = `已封存計畫目標 (${archivedShorts.length})`;
        archivedList.appendChild(title);
        archivedShorts.forEach(g => { const card = createShortGoalCard(g); card.classList.add('opacity-85'); archivedList.appendChild(card); });
      }
    }
  }
}

function renderGoalModalDDaySelect() {
  const sel = document.getElementById('goalDDaySelect');
  if (!sel) return;
  sel.innerHTML = `<option value="">無相關日子</option>` + ddays.map(d => `<option value="${d.id}" ${goalModalState.ddayId === d.id ? 'selected' : ''}>${escapeHTML(d.title)} (${d.targetDate.replace(/-/g, '/')})</option>`).join('');
}

function updateGoalFillDDayBtn() { document.getElementById('goalFillEndFromDDayBtn')?.classList.toggle('hidden', !goalModalState.ddayId); }

function fillGoalEndDateFromDDay() {
  if (!goalModalState.ddayId) return;
  const d = ddays.find(x => x.id === goalModalState.ddayId);
  if (d) { document.getElementById('goalEndDateInput').value = d.targetDate; showToast(`已套用「${d.title}」日期`); }
}

function renderGoalModalColorSwatches() {
  renderSharedColorSwatches(document.getElementById('goalColorSwatches'), goalModalState.color, (hex) => {
    goalModalState.color = hex;
    renderGoalModalColorSwatches();
  });
}

function renderGoalModalActivityChips() {
  const container = document.getElementById('goalActivitiesChips');
  if (!container) return;
  container.innerHTML = '';
  const available = activities.filter(a => !a.isArchived);
  if (available.length === 0) { container.innerHTML = '<span class="text-[11px] text-neutral-400 py-1">尚無追蹤項目（可先手動檢核）</span>'; return; }
  available.forEach(act => {
    const isSelected = goalModalState.activityTargets.some(t => t.activityId === act.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `text-xs px-2.5 py-1 rounded-xl border transition flex items-center gap-1 ${isSelected ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-neutral-900 dark:border-white font-bold shadow-xs' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'}`;
    btn.innerHTML = `${act.color ? `<span class="w-1.5 h-1.5 rounded-full" style="background-color:${act.color}"></span>` : ''}<span>${escapeHTML(act.name)}</span>${isSelected ? '<i class="ph ph-check text-[11px]"></i>' : ''}`;
    btn.onclick = () => {
      const idx = goalModalState.activityTargets.findIndex(t => t.activityId === act.id);
      if (idx >= 0) goalModalState.activityTargets.splice(idx, 1);
      else goalModalState.activityTargets.push({ activityId: act.id, targetCount: 1, countUnit: '次', countMode: 'logs' });
      renderGoalModalActivityChips();
      renderGoalModalLinkedTargets();
    };
    container.appendChild(btn);
  });
}

function renderGoalModalLinkedTargets() {
  const container = document.getElementById('goalLinkedTargetsContainer');
  if (!container) return;
  container.innerHTML = '';
  goalModalState.activityTargets.forEach((cfg, idx) => {
    const act = activities.find(a => a.id === cfg.activityId);
    if (!act) return;
    const activeModeCls = 'flex-1 py-1 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-bold transition';
    const inactiveModeCls = 'flex-1 py-1 rounded-lg bg-white dark:bg-neutral-900 text-neutral-500 font-semibold border border-neutral-200 dark:border-neutral-700 transition';
    const card = document.createElement('div');
    card.className = 'p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/80 dark:border-neutral-700/80 space-y-2';
    card.innerHTML = `<div class="flex items-center justify-between gap-2"><div class="flex items-center gap-1.5 min-w-0">${act.color ? `<span class="w-2 h-2 rounded-full" style="background-color:${act.color}"></span>` : '<span class="w-2 h-2 rounded-full bg-neutral-400"></span>'}<span class="text-xs font-bold truncate">${escapeHTML(act.name)}</span></div><button type="button" onclick="removeGoalModalTarget(${idx})" class="w-5 h-5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-400 hover:text-red-500 flex items-center justify-center"><i class="ph ph-x text-xs"></i></button></div>
      <div class="grid grid-cols-2 gap-1.5">
        <div><span class="text-[10px] text-neutral-400 block mb-0.5">目標數量</span><input type="number" min="1" step="1" value="${escapeHTML(String(cfg.targetCount || 1))}" oninput="updateGoalModalTargetField(${idx}, 'targetCount', this.value)" class="w-full bg-white dark:bg-neutral-900 text-xs font-mono px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700" /></div>
        <div><span class="text-[10px] text-neutral-400 block mb-0.5">單位</span><input type="text" value="${escapeHTML(cfg.countUnit || '次')}" placeholder="次 / 天 / 本" oninput="updateGoalModalTargetField(${idx}, 'countUnit', this.value)" class="w-full bg-white dark:bg-neutral-900 text-xs px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700" /></div>
      </div>
      <div class="flex items-center gap-1.5 text-[11px]"><button type="button" onclick="setGoalModalTargetMode(${idx}, 'logs')" class="${cfg.countMode !== 'days' ? activeModeCls : inactiveModeCls}">依打卡次數</button><button type="button" onclick="setGoalModalTargetMode(${idx}, 'days')" class="${cfg.countMode === 'days' ? activeModeCls : inactiveModeCls}">依不重複天數</button></div>`;
    container.appendChild(card);
  });
}

function updateGoalModalTargetField(idx, field, val) {
  const cfg = goalModalState.activityTargets[idx];
  if (!cfg) return;
  if (field === 'targetCount') { const p = parseInt(val, 10); cfg.targetCount = (!isNaN(p) && p >= 1) ? p : 1; }
  else if (field === 'countUnit') cfg.countUnit = val;
}

function setGoalModalTargetMode(idx, mode) {
  const cfg = goalModalState.activityTargets[idx];
  if (!cfg) return;
  const nextMode = mode === 'days' ? 'days' : 'logs';
  if (cfg.countMode !== nextMode) {
    if (nextMode === 'days' && (cfg.countUnit === '次' || !cfg.countUnit.trim())) cfg.countUnit = '天';
    if (nextMode === 'logs' && (cfg.countUnit === '天' || !cfg.countUnit.trim())) cfg.countUnit = '次';
    cfg.countMode = nextMode;
  }
  renderGoalModalLinkedTargets();
}

function removeGoalModalTarget(idx) {
  goalModalState.activityTargets.splice(idx, 1);
  renderGoalModalActivityChips();
  renderGoalModalLinkedTargets();
}

function clearGoalDateInput(which) {
  const el = document.getElementById(which === 'start' ? 'goalStartDateInput' : 'goalEndDateInput');
  if (el) el.value = '';
}

function quickCreateDDayFromGoalModal() {
  openDDayModal(null, { onSaved: (savedDDay) => { goalModalState.ddayId = savedDDay.id; renderGoalModalDDaySelect(); updateGoalFillDDayBtn(); } });
}

function renderGoalModalCategoryChips() {
  const box = document.getElementById('goalCategoryChips');
  if (!box) return;
  const cats = getPlanGoalCategories();
  if (cats.length === 0) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  const cur = (document.getElementById('goalCategoryInput')?.value || '').trim();
  box.innerHTML = cats.map(c => `<button type="button" onclick="selectGoalModalCategory('${escapeInlineArg(c)}')" class="text-[11px] px-2 py-0.5 rounded-lg border transition ${cur === c ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-neutral-900 dark:border-white font-bold' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'}">${escapeHTML(c)}</button>`).join('');
}

function selectGoalModalCategory(cat) {
  const inp = document.getElementById('goalCategoryInput');
  if (inp) inp.value = (inp.value.trim() === cat) ? '' : cat;
  renderGoalModalCategoryChips();
}

function openGoalModal(goalId = null) {
  const existing = goalId ? goals.find(g => g.id === goalId && g.type === 'short') : null;
  goalModalState = {
    id: existing ? existing.id : null,
    ddayId: existing ? (existing.ddayId || null) : null,
    color: existing ? (existing.color || '') : '',
    activityTargets: existing ? getNormalizedActivityTargets(existing).map(t => ({ ...t })) : []
  };
  document.getElementById('goalModalTitle').innerText = existing ? '編輯計畫目標' : '新增計畫目標';
  document.getElementById('goalTitleInput').value = existing ? existing.title : '';
  const catInput = document.getElementById('goalCategoryInput');
  if (catInput) catInput.value = existing ? (existing.category || '') : (planShortScopeFilter.startsWith('CAT:') ? planShortScopeFilter.slice(4) : '');
  const todayStr = getLocalDateYMD(new Date()), plus30 = new Date(); plus30.setDate(plus30.getDate() + 30);
  document.getElementById('goalStartDateInput').value = existing ? (existing.startDate || '') : todayStr;
  document.getElementById('goalEndDateInput').value = existing ? (existing.endDate || '') : getLocalDateYMD(plus30);
  const noteInput = document.getElementById('goalNoteInput');
  if (noteInput) { noteInput.value = existing ? (existing.note || '') : ''; noteInput.style.height = 'auto'; }
  renderGoalModalCategoryChips();
  renderGoalModalDDaySelect();
  updateGoalFillDDayBtn();
  renderGoalModalColorSwatches();
  renderGoalModalActivityChips();
  renderGoalModalLinkedTargets();
  document.getElementById('goalModal')?.classList.remove('hidden');
  if (noteInput) autoResizeTextarea(noteInput);
  setTimeout(() => document.getElementById('goalTitleInput')?.focus(), 50);
}

function closeGoalModal() {
  goalModalState = { id: null, ddayId: null, color: '', activityTargets: [] };
  document.getElementById('goalModal')?.classList.add('hidden');
}

async function submitGoalModal() {
  const titleInput = document.getElementById('goalTitleInput');
  const title = titleInput ? titleInput.value.trim() : '';
  if (!title) { showToast('請輸入目標名稱', 'ph-warning'); titleInput?.focus(); return; }
  const category = (document.getElementById('goalCategoryInput')?.value || '').trim();
  const startDate = document.getElementById('goalStartDateInput')?.value || '';
  const endDate = document.getElementById('goalEndDateInput')?.value || '';
  if (startDate && endDate && startDate > endDate) { showToast('開始日期不能晚於結束日期', 'ph-warning'); return; }

  const cleanedTargets = goalModalState.activityTargets.filter(t => t && t.activityId).map(t => ({
    activityId: t.activityId,
    targetCount: Math.max(1, parseInt(t.targetCount, 10) || 1),
    countUnit: (t.countUnit || '').trim() || (t.countMode === 'days' ? '天' : '次'),
    countMode: t.countMode === 'days' ? 'days' : 'logs'
  }));
  const syncedActivityIds = cleanedTargets.map(t => t.activityId);
  const firstTarget = cleanedTargets[0] || null;
  const note = (document.getElementById('goalNoteInput')?.value || '').trim();

  if (goalModalState.id) {
    const existing = goals.find(g => g.id === goalModalState.id);
    if (existing) {
      Object.assign(existing, {
        title, category, startDate, endDate, activityTargets: cleanedTargets, activityIds: syncedActivityIds,
        targetCount: firstTarget ? firstTarget.targetCount : 1,
        countUnit: firstTarget ? firstTarget.countUnit : '次',
        countMode: firstTarget ? firstTarget.countMode : 'logs',
        ddayId: goalModalState.ddayId || null, color: goalModalState.color || '', note
      });
    }
    await saveGoals(); closeGoalModal(); renderPlanView(); renderHomeGoalsRow(); showToast(`已更新「${title}」`);
  } else {
    goals.push({
      id: 'goal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      type: 'short', title, category, year: new Date().getFullYear(), startDate, endDate,
      targetCount: firstTarget ? firstTarget.targetCount : 1,
      countUnit: firstTarget ? firstTarget.countUnit : '次',
      countMode: firstTarget ? firstTarget.countMode : 'logs',
      activityIds: syncedActivityIds, activityTargets: cleanedTargets,
      ddayId: goalModalState.ddayId || null, color: goalModalState.color || '', note,
      completionStatus: 'none', isCompleted: false, completedDate: '',
      isArchived: false, sortOrder: 0, createdAt: Date.now()
    });
    await saveGoals(); closeGoalModal(); renderPlanView(); renderHomeGoalsRow(); showToast(`已新增計畫目標「${title}」`);
  }
}
