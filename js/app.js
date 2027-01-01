// 僅重繪當前作用中視圖，避免隱藏分頁的無謂 DOM 運算
function refreshAll() {
  if (currentView === 'home') {
    renderHomeGoalsRow();
    renderHomeCategoryTabs();
    renderHomeView(document.getElementById('homeSearchInput')?.value || '');
  } else if (currentView === 'plan') {
    renderPlanView();
  } else if (currentView === 'dictionary') {
    renderDictionaryView(document.getElementById('dictSearchInput')?.value || '');
  } else if (currentView === 'report') {
    renderReportView();
  } else if (currentView === 'grid') {
    renderYearGridView();
  } else if (currentView === 'niance') {
    renderNianceView();
  }
}
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}
function setBackupStatus(msg, isError = false) {
  const box = document.getElementById('backupStatusBox');
  if (!box) return;
  if (!msg) { box.classList.add('hidden'); box.innerText = ''; return; }
  box.className = `p-2.5 rounded-xl text-[11px] border ${isError ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400' : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'}`;
  box.innerText = msg;
  box.classList.remove('hidden');
}
async function updateStorageUsageUI() {
  const usageEl = document.getElementById('storageUsageText');
  const quotaEl = document.getElementById('storageQuotaText');
  const pctEl = document.getElementById('storageUsagePercent');
  const barEl = document.getElementById('storageUsageBar');
  if (!usageEl || !quotaEl || !pctEl || !barEl) return;
  try {
    let usage = 0, quota = 0;
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      usage = est.usage || 0;
      quota = est.quota || 0;
    }
    if (!usage) {
      const approxJson = new Blob([JSON.stringify({ activities, categories, categoryConfigs, customColors, ddays, goals, yearGridItems, nianceByYear })]).size;
      usage = approxJson;
    }
    usageEl.innerText = formatBytes(usage);
    quotaEl.innerText = quota ? `裝置配額：${formatBytes(quota)}` : '裝置配額：由瀏覽器動態管理';
    const pct = quota > 0 ? Math.min(100, Number(((usage / quota) * 100).toFixed(2))) : 0;
    pctEl.innerText = `${pct}%`;
    barEl.style.width = `${Math.max(pct, usage > 0 ? 2 : 0)}%`;
  } catch (_) {
    usageEl.innerText = '無法取得';
    quotaEl.innerText = '裝置配額：未知';
    pctEl.innerText = '0%';
    barEl.style.width = '0%';
  }
}
function openBackupModal() {
  setBackupStatus('');
  document.getElementById('backupModal')?.classList.remove('hidden');
  updateStorageUsageUI();
}
function closeBackupModal() { document.getElementById('backupModal')?.classList.add('hidden'); }
function closeEditNameModal() { document.getElementById('editNameModal')?.classList.add('hidden'); }
function closeQuickRecordModal() { document.getElementById('quickRecordModal')?.classList.add('hidden'); }
function closeDateActionModal() { editingDateRecordId = null; editingDateRecordImage = ''; document.getElementById('dateActionModal')?.classList.add('hidden'); }
function closeItemCategoryModal() { document.getElementById('itemCategoryModal')?.classList.add('hidden'); }
function closeImagePreviewModal() { document.getElementById('imagePreviewModal')?.classList.add('hidden'); }
function closeYearGridDayModal() { document.getElementById('yearGridDayModal')?.classList.add('hidden'); }

const NAV_STATE_KEY = 'time_elapsed_nav_state';
let nianceReviewMonthClicked = false;

function saveNavState() {
  try {
    localStorage.setItem(NAV_STATE_KEY, JSON.stringify({
      view: currentView,
      planSubTab,
      dictSubTab,
      gridSubTab,
      nianceCurrentTab
    }));
  } catch (_) {}
}
function loadNavState() {
  try {
    const raw = localStorage.getItem(NAV_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object') ? parsed : null;
  } catch (_) { return null; }
}

function updateScrollToTopBtn() {
  const main = document.getElementById('mainContainer');
  const btn = document.getElementById('scrollToTopBtn');
  if (!main || !btn) return;
  const scrollPos = Math.max(main.scrollTop || 0, window.scrollY || 0);
  const forceShowNianceReview = (currentView === 'niance' && nianceCurrentTab === 1 && nianceReviewMonthClicked);
  const show = scrollPos > 40 || forceShowNianceReview;
  btn.classList.toggle('opacity-0', !show);
  btn.classList.toggle('pointer-events-none', !show);
  btn.classList.toggle('translate-y-2', !show);
  btn.classList.toggle('opacity-100', show);
  btn.classList.toggle('pointer-events-auto', show);
  btn.classList.toggle('translate-y-0', show);
}
function scrollMainToTop() {
  nianceReviewMonthClicked = false;
  const main = document.getElementById('mainContainer');
  if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
  if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
  updateScrollToTopBtn();
}

function setupModalBackdropAndEscHandlers() {
  const modalClosers = [
    ['confirmDialog', closeConfirmDialog],
    ['imagePreviewModal', closeImagePreviewModal],
    ['ddayModal', closeDDayModal],
    ['wishModal', closeWishModal],
    ['goalModal', closeGoalModal],
    ['yearGridItemModal', closeYearGridItemModal],
    ['yearGridDayModal', saveAndCloseYearGridDayModal],
    ['editNameModal', closeEditNameModal],
    ['quickRecordModal', closeQuickRecordModal],
    ['categorySortModal', closeCategorySortModal],
    ['dateActionModal', closeDateActionModal],
    ['itemCategoryModal', closeItemCategoryModal],
    ['nianceEditTagModal', nianceCloseEditTagModal],
    ['nianceLinkCloseoutModal', nianceCloseLinkCloseoutModal],
    ['nianceImportReviewModal', nianceCloseImportReviewModal],
    ['backupModal', closeBackupModal]
  ];
  modalClosers.forEach(([id, closeFn]) => {
    const el = document.getElementById(id);
    if (!el || id === 'imagePreviewModal') return;
    el.addEventListener('click', (e) => { if (e.target === el) closeFn(); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeNavMenu();
    closeCompletionStatusPopover();
    for (const [id, closeFn] of modalClosers) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        e.preventDefault();
        closeFn();
        return;
      }
    }
  });
}

async function initApp() {
  await loadData();
  const initNow = new Date();
  gridSelectedDate = getLocalDateYMD(initNow);
  gridAnnualYear = initNow.getFullYear();
  gridAnnualMonth = initNow.getMonth();
  gridAnnualWeekAnchor = gridSelectedDate;
  nianceUpdateHeaderYear();
  if (yearGridItems.length > 0 && !gridAnnualItemId) gridAnnualItemId = yearGridItems[0].id;
  const headerDateEl = document.getElementById('headerDate');
  if (headerDateEl) headerDateEl.innerText = initNow.toLocaleDateString('zh-TW', { month: 'short', day: 'numeric', weekday: 'short' });
  initSwipeGestures();
  setupModalBackdropAndEscHandlers();
  try { if (localStorage.getItem(THEME_KEY) === 'dark') document.documentElement.classList.add('dark'); } catch (e) {}
  document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch (e) {}
  });
  try { applyFontSizeUI(localStorage.getItem(FONT_SIZE_KEY) === '1'); } catch (e) {}
  document.getElementById('fontSizeToggleBtn')?.addEventListener('click', () => {
    const lg = !document.documentElement.classList.contains('font-large');
    applyFontSizeUI(lg);
    try { localStorage.setItem(FONT_SIZE_KEY, lg ? '1' : '0'); } catch (e) {}
  });
  document.getElementById('navMenuBtn')?.addEventListener('click', e => { e.stopPropagation(); toggleNavMenu(); });
  document.addEventListener('click', e => {
    if (!e.target.closest('#navDropdownMenu') && !e.target.closest('#navMenuBtn')) closeNavMenu();
    if (!e.target.closest('#completionStatusPopover') && !e.target.closest('[title="切換完成狀態"]')) closeCompletionStatusPopover();
  });
  document.getElementById('mainContainer')?.addEventListener('scroll', () => {
    closeCompletionStatusPopover();
    updateScrollToTopBtn();
  }, { passive: true });
  window.addEventListener('scroll', updateScrollToTopBtn, { passive: true });
  window.addEventListener('resize', () => { if (currentView === 'plan') syncDDayGridMaxHeight(); });
  window.addEventListener('beforeunload', flushNianceSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNianceSave(); });
  document.getElementById('planSearchInput')?.addEventListener('input', e => renderPlanSearchResults(e.target.value));
  document.getElementById('clearPlanSearchBtn')?.addEventListener('click', () => { const i = document.getElementById('planSearchInput'); if (i) { i.value = ''; renderPlanSearchResults(''); i.focus(); } });
  document.getElementById('quickWishInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addQuickWish(); } });
  document.getElementById('wishTitleInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitWishModal(); } });
  document.getElementById('ddayTitleInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitDDayModal(); } });
  document.getElementById('goalTitleInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitGoalModal(); } });
  document.getElementById('homeSearchInput')?.addEventListener('input', e => renderHomeView(e.target.value));
  document.getElementById('homeSearchInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.value.trim()) { e.preventDefault(); createItemFromQueryDirect(e.target.value.trim()); } });
  document.getElementById('clearSearchBtn')?.addEventListener('click', () => { document.getElementById('homeSearchInput').value = ''; renderHomeView(''); });
  document.getElementById('dictSearchInput')?.addEventListener('input', e => renderDictionaryView(e.target.value));
  document.getElementById('clearDictSearchBtn')?.addEventListener('click', () => { const i = document.getElementById('dictSearchInput'); if (i) { i.value = ''; renderDictionaryView(''); i.focus(); } });
  document.getElementById('reportSearchInput')?.addEventListener('input', e => renderReportSearchResults(e.target.value));
  document.getElementById('clearReportSearchBtn')?.addEventListener('click', () => { const i = document.getElementById('reportSearchInput'); if (i) { i.value = ''; renderReportSearchResults(''); i.focus(); } });
  document.querySelectorAll('.report-period-tab').forEach(tab => tab.addEventListener('click', () => setReportPeriod(tab.dataset.period)));
  document.getElementById('gridSearchInput')?.addEventListener('input', e => renderYearGridSearchResults(e.target.value));
  document.getElementById('clearGridSearchBtn')?.addEventListener('click', () => { const i = document.getElementById('gridSearchInput'); if (i) { i.value = ''; renderYearGridSearchResults(''); i.focus(); } });
  document.getElementById('gridDailyDatePicker')?.addEventListener('change', e => { if (e.target.value) setGridDailyDate(e.target.value); });
  document.getElementById('ygItemTitleInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); document.getElementById('ygNewOptionInput')?.focus(); } });
  document.getElementById('ygNewOptionInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addOptionToYGModal(); } });
  document.getElementById('newCategoryInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) addNewCategory(); });
  document.getElementById('catModalNewInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) addCategoryFromModal(); });
  document.getElementById('editNameInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) submitEditName(); });
  document.getElementById('newCatFieldNameInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addCustomFieldToEditingCategory(); } });
  document.getElementById('newSubItemContentInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveSubItemFromForm(); } });
  document.getElementById('saveEditNameBtn')?.addEventListener('click', submitEditName);
  document.getElementById('closeDateActionBtn')?.addEventListener('click', closeDateActionModal);
  document.getElementById('addCategoryBtn')?.addEventListener('click', addNewCategory);
  document.getElementById('confirmCancelBtn')?.addEventListener('click', closeConfirmDialog);
  document.getElementById('confirmOkBtn')?.addEventListener('click', () => { if (pendingConfirmAction) pendingConfirmAction(); closeConfirmDialog(); });
  document.getElementById('backupModalBtn')?.addEventListener('click', openBackupModal);
  document.getElementById('closeBackupModalBtn')?.addEventListener('click', closeBackupModal);
  document.getElementById('exportDataBtn')?.addEventListener('click', async () => {
    try {
      flushNianceSave();
      const exportActivities = await Promise.all(activities.map(async act => ({
        ...act,
        history: await Promise.all((act.history || []).map(async rec => {
          if (!rec.image || !isImageRef(rec.image)) return rec;
          const blob = await idbGetImageBlob(rec.image);
          const dataUrl = blob ? await blobToDataUrl(blob) : '';
          return { ...rec, image: dataUrl };
        }))
      })));
      const json = JSON.stringify({ activities: exportActivities, categories, categoryConfigs, customColors, ddays, goals, yearGrid: yearGridItems, nianceByYear, exportedAt: new Date().toISOString() });
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `timeelapsed_backup_${getLocalDateYMD()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBackupStatus(`匯出完成（${formatBytes(new Blob([json]).size)}），含所有項目、附圖與年冊。`);
      showToast('已匯出全部備份檔 (含年冊)');
    } catch (err) {
      setBackupStatus('匯出失敗，請重試。', true);
      showToast('匯出失敗', 'ph-warning');
    }
  });
  const ifi = document.getElementById('importFileInput');
  document.getElementById('importDataTriggerBtn')?.addEventListener('click', () => { if (ifi) { ifi.value = ''; ifi.click(); } });
  ifi?.addEventListener('change', e => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      try {
        const imp = JSON.parse(String(ev.target.result).replace(/^\uFEFF/, '').trim());
        if (!imp || typeof imp !== 'object') throw new Error('Invalid JSON');
        const summaryParts = [];
        if (Array.isArray(imp.activities)) summaryParts.push(`${imp.activities.length} 事項`);
        if (Array.isArray(imp.goals)) summaryParts.push(`${imp.goals.length} 計畫`);
        if (Array.isArray(imp.yearGrid)) summaryParts.push(`${imp.yearGrid.length} 格子`);
        if (imp.nianceByYear && typeof imp.nianceByYear === 'object') summaryParts.push(`${Object.keys(imp.nianceByYear).length} 年冊年度`);
        const summaryText = summaryParts.length ? `（${summaryParts.join('、')}）` : '';
        triggerConfirm(
          '確認匯入備份',
          `即將匯入備份檔${summaryText}，此操作將覆蓋目前的本地資料與已儲存圖片。確定要繼續嗎？`,
          async () => {
            try {
              if (Array.isArray(imp.activities)) {
                await idbClearImages();
                activities = imp.activities.map(normalizeActivityItem).filter(Boolean);
              }
              if (Array.isArray(imp.categories)) categories = imp.categories.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim());
              if (imp.categoryConfigs) categoryConfigs = normalizeCategoryConfigs(imp.categoryConfigs);
              if (Array.isArray(imp.customColors)) customColors = imp.customColors.map(sanitizeHexColor).filter(Boolean);
              if (Array.isArray(imp.ddays)) ddays = imp.ddays.map(normalizeDDayItem).filter(Boolean);
              if (Array.isArray(imp.goals)) goals = imp.goals.map(normalizeGoalItem).filter(Boolean);
              if (Array.isArray(imp.yearGrid)) yearGridItems = imp.yearGrid.map(normalizeYearGridItem).filter(Boolean);
              if (imp.nianceByYear && typeof imp.nianceByYear === 'object') nianceByYear = normalizeNianceByYear(imp.nianceByYear);
              await preloadAndMigrateActivityImages();
              await Promise.all([saveData(), saveCategories(), saveCategoryConfigs(), saveCustomColors(), saveDDays(), saveGoals(), saveYearGrid(), nianceSave()]);
              refreshAll();
              updateStorageUsageUI();
              setBackupStatus(`匯入成功：${activities.length} 事項、${goals.length} 計畫、${yearGridItems.length} 格子。`);
              showToast('匯入成功！');
            } catch (err) {
              setBackupStatus('匯入過程發生錯誤，請重試。', true);
              showToast('匯入失敗', 'ph-warning');
            }
          }
        );
      } catch (err) {
        setBackupStatus('JSON 格式無效或解析失敗。', true);
        showToast('JSON 解析失敗', 'ph-warning');
      }
      e.target.value = '';
    };
    r.readAsText(f, 'UTF-8');
  });
  document.getElementById('clearAllDataBtn')?.addEventListener('click', () => {
    closeBackupModal();
    triggerConfirm('清除所有資料', '確定要清除所有資料（含年冊）嗎？', async () => {
      await idbClear();
      try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(CATEGORIES_KEY); } catch (e) {}
      activities = [];
      categories = [...DEFAULT_CATEGORIES];
      categoryConfigs = {};
      customColors = [];
      ddays = [];
      goals = [];
      yearGridItems = [];
      nianceByYear = {};
      gridAnnualItemId = null;
      gridAnnualHighlightOptId = null;
      expandedItemId = null;
      focusedHeatmapActivityId = null;
      historyLogEnsureDateKey = null;
      await Promise.all([saveData(), saveCategories(), saveCategoryConfigs(), saveCustomColors(), saveDDays(), saveGoals(), saveYearGrid(), nianceSave()]);
      refreshAll();
      showToast('已清空所有資料並重置', 'ph-trash');
    });
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const savedNav = loadNavState();
  const initialView = (savedNav && VIEW_ORDER.includes(savedNav.view)) ? savedNav.view : 'home';
  if (savedNav && Number.isInteger(savedNav.nianceCurrentTab) && savedNav.nianceCurrentTab >= 1 && savedNav.nianceCurrentTab <= 5) {
    nianceCurrentTab = savedNav.nianceCurrentTab;
  }
  switchView(initialView);
  if (initialView === 'plan' && savedNav?.planSubTab) switchPlanSubTab(savedNav.planSubTab);
  else if (initialView === 'dictionary' && savedNav?.dictSubTab) switchDictSubTab(savedNav.dictSubTab);
  else if (initialView === 'grid' && savedNav?.gridSubTab) switchGridSubTab(savedNav.gridSubTab);
  setInterval(() => {
    const now = new Date();
    const hd = document.getElementById('headerDate');
    if (hd) hd.innerText = now.toLocaleDateString('zh-TW', { month: 'short', day: 'numeric', weekday: 'short' });
    if (currentView === 'plan') renderPlanView();
    if (currentView === 'home') { renderHomeGoalsRow(); refreshHomeElapsedBadges(); }
    if (currentView === 'grid' && !ygEditingNoteItemId) renderYearGridView();
  }, 60000);
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initApp);
else initApp();
