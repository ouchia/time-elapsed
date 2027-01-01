// --- Quick Record Modal (首頁打卡自動彈出填寫辭典設定的細項與自定義欄位) ---
function openQuickRecordModal(activityId, imageBase64 = '') {
  const act = activities.find(a => a.id === activityId); if (!act) return;
  const activeSubItems = getAvailableSubItemsForDate(act, new Date());
  const categoryFields = getCategoryCustomFieldsForActivity(act);
  const initialFieldVals = {};
  categoryFields.forEach(f => {
    if (act.fieldValues && act.fieldValues[f.id] !== undefined) {
      const v = act.fieldValues[f.id];
      initialFieldVals[f.id] = (v && typeof v === 'object') ? { ...v } : v;
    } else initialFieldVals[f.id] = '';
  });
  quickRecordState = { activityId: act.id, image: imageBase64 || '', selectedSubItemIds: [], fieldValues: initialFieldVals, categoryFields };
  document.getElementById('quickRecordModalTitle').innerText = act.name;
  document.getElementById('quickRecordModalSub').innerText = `${formatPreciseDate(Date.now())} 打卡記錄`;
  const extraNoteInput = document.getElementById('quickRecordExtraNoteInput');
  if (extraNoteInput) { extraNoteInput.value = ''; extraNoteInput.style.height = 'auto'; }
  const imgBox = document.getElementById('quickRecordImagePreviewBox');
  const imgEl = document.getElementById('quickRecordImagePreview');
  if (imgBox && imgEl) {
    if (quickRecordState.image) { imgEl.src = quickRecordState.image; imgBox.classList.remove('hidden'); imgBox.classList.add('flex'); }
    else { imgEl.src = ''; imgBox.classList.add('hidden'); imgBox.classList.remove('flex'); }
  }
  renderQuickRecordSubItems(activeSubItems);
  renderQuickRecordCustomFields();
  document.getElementById('quickRecordModal')?.classList.remove('hidden');
}
function clearQuickRecordImage() {
  quickRecordState.image = '';
  const imgBox = document.getElementById('quickRecordImagePreviewBox'), imgEl = document.getElementById('quickRecordImagePreview');
  if (imgEl) imgEl.src = '';
  if (imgBox) { imgBox.classList.add('hidden'); imgBox.classList.remove('flex'); }
}
function toggleQuickRecordSubItem(subId) {
  const idx = quickRecordState.selectedSubItemIds.indexOf(subId);
  if (idx >= 0) quickRecordState.selectedSubItemIds.splice(idx, 1); else quickRecordState.selectedSubItemIds.push(subId);
  const act = activities.find(a => a.id === quickRecordState.activityId);
  renderQuickRecordSubItems(act ? getAvailableSubItemsForDate(act, new Date()) : []);
}
function renderQuickRecordSubItems(activeSubItems) {
  const section = document.getElementById('quickRecordSubItemsSection'), container = document.getElementById('quickRecordSubItemsContainer');
  if (!section || !container) return;
  if (!activeSubItems || activeSubItems.length === 0) { section.classList.add('hidden'); container.innerHTML = ''; return; }
  section.classList.remove('hidden'); container.innerHTML = '';
  activeSubItems.forEach(sub => {
    const isSelected = quickRecordState.selectedSubItemIds.includes(sub.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `text-xs px-2.5 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 text-left ${isSelected ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-xs' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'}`;
    btn.innerHTML = `<i class="ph ${isSelected ? 'ph-check-square' : 'ph-square'} text-sm flex-shrink-0"></i><span class="break-words">${escapeHTML(sub.content)}</span>`;
    btn.onclick = () => toggleQuickRecordSubItem(sub.id);
    container.appendChild(btn);
  });
}
function setQuickRecordRating(fieldId, val) { quickRecordState.fieldValues[fieldId] = val; renderQuickRecordCustomFields(); }
function updateQuickRecordFieldText(fieldId, val) { quickRecordState.fieldValues[fieldId] = val; }
function updateQuickRecordCurrencyField(fieldId, newAmount, newCurrency) {
  const prev = parseCurrencyFieldValue(quickRecordState.fieldValues[fieldId]);
  const updated = { amount: newAmount !== null ? newAmount : prev.amount, currency: newCurrency !== null ? newCurrency : prev.currency };
  quickRecordState.fieldValues[fieldId] = updated;
  refreshCurrencyPreviewElement(`quick-rec-curr-prev-${fieldId}`, updated);
}
function renderQuickRecordCustomFields() {
  const section = document.getElementById('quickRecordCustomFieldsSection'), container = document.getElementById('quickRecordCustomFieldsContainer');
  if (!section || !container) return;
  const fields = quickRecordState.categoryFields || [];
  if (fields.length === 0) { section.classList.add('hidden'); container.innerHTML = ''; return; }
  section.classList.remove('hidden'); container.innerHTML = '';
  fields.forEach(field => {
    const curVal = quickRecordState.fieldValues[field.id] !== undefined ? quickRecordState.fieldValues[field.id] : '';
    const box = document.createElement('div');
    box.className = 'p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/80 dark:border-neutral-700/80 space-y-1';
    let inputHTML = '';
    if (field.type === 'rating') inputHTML = renderStarRatingHTML(curVal, 'setQuickRecordRating', field.id);
    else if (field.type === 'currency') inputHTML = buildCurrencyInputControlHTML(field.id, curVal, `updateQuickRecordCurrencyField('${field.id}', this.value, null)`, `updateQuickRecordCurrencyField('${field.id}', null, this.value)`, `quick-rec-curr-prev-${field.id}`);
    else if (field.type === 'number') inputHTML = `<input type="number" step="any" value="${escapeHTML(String(curVal))}" placeholder="輸入數字..." oninput="updateQuickRecordFieldText('${field.id}', this.value)" class="w-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs font-mono px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 focus:outline-none" />`;
    else inputHTML = `<input type="text" value="${escapeHTML(String(curVal))}" placeholder="輸入${escapeHTML(field.name)}..." oninput="updateQuickRecordFieldText('${field.id}', this.value)" class="w-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 focus:outline-none" />`;
    box.innerHTML = `<div class="flex items-center justify-between text-[11px]"><span class="font-bold text-neutral-800 dark:text-neutral-200">${escapeHTML(field.name)}</span><span class="text-[10px] text-neutral-400">${escapeHTML(field.categoryName)}</span></div>${inputHTML}`;
    container.appendChild(box);
  });
}
async function submitQuickRecordModal() {
  const act = activities.find(a => a.id === quickRecordState.activityId); if (!act) return;
  const extraText = (document.getElementById('quickRecordExtraNoteInput')?.value || '').trim();
  if (!act.fieldValues || typeof act.fieldValues !== 'object') act.fieldValues = {};
  Object.assign(act.fieldValues, quickRecordState.fieldValues);
  const storedImg = quickRecordState.image ? await storeImageDataUrlAsBlob(quickRecordState.image) : '';
  act.history.unshift({
    id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    timestamp: Date.now(),
    note: composeFullRecordNote(act, quickRecordState.categoryFields, quickRecordState.fieldValues, quickRecordState.selectedSubItemIds, extraText),
    customFieldValues: { ...quickRecordState.fieldValues },
    selectedSubItemIds: [...quickRecordState.selectedSubItemIds],
    image: storedImg
  });
  await saveData();
  closeQuickRecordModal();
  refreshAll();
  showToast(`已記錄「${act.name}」`);
}

// Navigation & Swipe
function toggleNavMenu() { isNavMenuOpen = !isNavMenuOpen; document.getElementById('navDropdownMenu')?.classList.toggle('hidden', !isNavMenuOpen); }
function closeNavMenu() { isNavMenuOpen = false; document.getElementById('navDropdownMenu')?.classList.add('hidden'); }
function switchView(v) {
  document.getElementById('completionStatusPopover')?.classList.add('hidden');
  currentView = v;
  ['viewHome', 'viewPlan', 'viewDictionary', 'viewReport', 'viewGrid', 'viewNiance'].forEach(id => document.getElementById(id)?.classList.add('hidden'));
  const activeM = 'w-full flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl transition bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400';
  const normalM = 'w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl transition text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800';
  const activeD = 'w-2.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-200';
  const normalD = 'w-1.5 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 transition-all duration-200';
  ['Home', 'Plan', 'Dict', 'Report', 'Grid', 'Niance'].forEach(k => { const m = document.getElementById('menuItem' + k), d = document.getElementById('dot' + k); if (m) m.className = normalM; if (d) d.className = normalD; });
  const titles = { home: '歷時', plan: '計畫', dictionary: '辭典', report: '報告', grid: '格子', niance: '年冊' };
  const keys = { home: 'Home', plan: 'Plan', dictionary: 'Dict', report: 'Report', grid: 'Grid', niance: 'Niance' };
  const secs = { home: 'viewHome', plan: 'viewPlan', dictionary: 'viewDictionary', report: 'viewReport', grid: 'viewGrid', niance: 'viewNiance' };
  document.getElementById(secs[v])?.classList.remove('hidden');
  document.getElementById('viewTitle').innerText = titles[v] || '歷時';
  const m = document.getElementById('menuItem' + keys[v]), d = document.getElementById('dot' + keys[v]);
  if (m) m.className = activeM; if (d) d.className = activeD;
  if (v === 'home') { renderHomeGoalsRow(); renderHomeCategoryTabs(); renderHomeView(document.getElementById('homeSearchInput')?.value || ''); }
  else if (v === 'plan') renderPlanView();
  else if (v === 'dictionary') renderDictionaryView(document.getElementById('dictSearchInput')?.value || '');
  else if (v === 'report') renderReportView();
  else if (v === 'grid') renderYearGridView();
  else if (v === 'niance') renderNianceView();
  if (typeof nianceReviewMonthClicked !== 'undefined') nianceReviewMonthClicked = false;
  document.getElementById('mainContainer').scrollTop = 0;
  if (typeof saveNavState === 'function') saveNavState();
  if (typeof updateScrollToTopBtn === 'function') updateScrollToTopBtn();
}
function initSwipeGestures() {
  const c = document.getElementById('mainContainer'); if (!c) return;
  let sx = 0, sy = 0, st = 0;
  c.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || wishSortDrag || categorySortDrag || e.target.closest('.overflow-x-auto, input, textarea, select, .wish-drag-row')) { sx = 0; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  c.addEventListener('touchend', e => {
    if (!sx) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - st < 700) {
      const i = VIEW_ORDER.indexOf(currentView);
      switchView(VIEW_ORDER[(i + (dx < 0 ? 1 : -1) + VIEW_ORDER.length) % VIEW_ORDER.length]);
    }
    sx = 0;
  }, { passive: true });
}

// --- Home Helpers ---
function getLatestTimestamp(a) { return a?.history?.length ? a.history[0].timestamp : 0; }
function formatPreciseDate(ts) { if (!ts) return '-'; const d = new Date(ts); return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function formatTimeOnly(ts) { if (!ts) return '-'; const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function calculateTotalSpanDays(a) { if (!a.history?.length) return 0; const earliest = Math.min(...a.history.map(h => h.timestamp)); return Math.max(0, Math.floor((Date.now() - earliest) / 86400000)); }
function getElapsedTimeBreakdown(ts) {
  if (!ts) return { text: '尚未記錄' };
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return { text: '剛剛' };
  if (min < 60) return { text: `${min} 分鐘前` };
  const h = Math.floor(min / 60);
  if (h < 24) return { text: `${h} 小時前` };
  const d = Math.floor(h / 24);
  if (d < 30) return { text: `${d} 天前` };
  if (d < 365) return { text: `${Math.floor(d / 30)} 個月前` };
  const y = Math.floor(d / 365);
  const remM = Math.floor((d % 365) / 30);
  return { text: remM > 0 ? `${y} 年 ${remM} 個月前` : `${y} 年前` };
}
function compressImageToThumbnail(file, maxDim = 400, q = 0.65) {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onerror = () => rej(new Error('Read error'));
    reader.onload = e => {
      const img = new Image();
      img.onerror = () => rej(new Error('Img error'));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > h && w > maxDim) { h = Math.round(h * maxDim / w); w = maxDim; }
        else if (h >= w && h > maxDim) { w = Math.round(w * maxDim / h); h = maxDim; }
        const canvas = document.createElement('canvas'); canvas.width = Math.max(1, w); canvas.height = Math.max(1, h);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        res(canvas.toDataURL('image/jpeg', q));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
function openImagePreviewModal(src) { if (!src) return; const m = document.getElementById('imagePreviewModal'), t = document.getElementById('imagePreviewTarget'); if (m && t) { t.src = src; m.classList.remove('hidden'); } }
function getActivityCalendarDate(id) { if (!calendarDateMap[id]) { const n = new Date(); calendarDateMap[id] = { year: n.getFullYear(), month: n.getMonth() }; } return calendarDateMap[id]; }
function shiftActivityCalendarMonth(id, d) { const s = getActivityCalendarDate(id); let m = s.month + d, y = s.year; if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; } calendarDateMap[id] = { year: y, month: m }; renderHomeView(document.getElementById('homeSearchInput')?.value || ''); }
function shiftActivityCalendarYear(id, d) { const s = getActivityCalendarDate(id); calendarDateMap[id] = { year: s.year + d, month: s.month }; renderHomeView(document.getElementById('homeSearchInput')?.value || ''); }
function resetActivityCalendarToCurrent(id) { const n = new Date(); calendarDateMap[id] = { year: n.getFullYear(), month: n.getMonth() }; renderHomeView(document.getElementById('homeSearchInput')?.value || ''); }
function toggleItemExpand(id) { expandedItemId = expandedItemId === id ? null : id; renderHomeView(document.getElementById('homeSearchInput')?.value || ''); }
function toggleBadgeInfoDisplay(id) {
  const el = document.getElementById(`badge-text-${id}`), a = activities.find(x => x.id === id); if (!el || !a) return;
  const lt = getLatestTimestamp(a), elapsed = getElapsedTimeBreakdown(lt);
  el.innerText = el.innerText === elapsed.text ? `${a.history.length}次 • 歷時${calculateTotalSpanDays(a)}天` : elapsed.text;
}
function generateMiniCalendarHTML(a) {
  const { year, month } = getActivityCalendarDate(a.id);
  const first = new Date(year, month, 1).getDay(), days = new Date(year, month + 1, 0).getDate();
  const map = {}; (a.history || []).forEach(r => { const d = new Date(r.timestamp); if (d.getFullYear() === year && d.getMonth() === month) map[d.getDate()] = (map[d.getDate()] || 0) + 1; });
  const today = new Date(), isCur = today.getFullYear() === year && today.getMonth() === month;
  const cColor = a.color || '', cText = cColor ? getContrastTextColor(cColor) : '';
  let cells = '<div class="h-7"></div>'.repeat(first);
  for (let day = 1; day <= days; day++) {
    const done = map[day] > 0, isT = isCur && day === today.getDate();
    if (done) cells += `<div class="h-7 flex items-center justify-center"><button type="button" onclick="event.stopPropagation();openDateActionModal('${a.id}',${year},${month},${day})" style="${cColor ? `background:${cColor};color:${cText}` : ''}" class="w-6 h-6 rounded-full ${cColor ? '' : 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'} font-bold text-xs shadow-sm">${day}</button></div>`;
    else cells += `<div class="h-7 flex items-center justify-center"><button type="button" onclick="event.stopPropagation();openDateActionModal('${a.id}',${year},${month},${day})" class="w-6 h-6 rounded-full text-xs ${isT ? 'border border-neutral-400 font-bold' : 'text-neutral-400 hover:bg-neutral-200/50 dark:hover:bg-neutral-800'}">${day}</button></div>`;
  }
  return `<div class="pt-2 space-y-2 border-t border-neutral-200/60 dark:border-neutral-800" onclick="event.stopPropagation()"><div class="flex items-center justify-between text-xs"><div class="flex items-center gap-1.5"><span class="font-bold">${year}年 ${month + 1}月</span><button type="button" onclick="resetActivityCalendarToCurrent('${a.id}')" class="px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800 text-[10px]">今月</button></div><div class="flex items-center gap-1"><button type="button" onclick="shiftActivityCalendarYear('${a.id}',-1)" class="px-1 text-[10px]">«</button><button type="button" onclick="shiftActivityCalendarMonth('${a.id}',-1)" class="p-0.5"><i class="ph ph-caret-left"></i></button><button type="button" onclick="shiftActivityCalendarMonth('${a.id}',1)" class="p-0.5"><i class="ph ph-caret-right"></i></button><button type="button" onclick="shiftActivityCalendarYear('${a.id}',1)" class="px-1 text-[10px]">»</button></div></div><div class="grid grid-cols-7 gap-1 text-center text-[10px] text-neutral-400">${['日','一','二','三','四','五','六'].map(w=>`<div>${w}</div>`).join('')}</div><div class="grid grid-cols-7 gap-1">${cells}</div><div class="flex justify-between text-[11px] text-neutral-400"><span>點擊日期補登或編輯</span><span>當月 <strong class="text-neutral-900 dark:text-white">${Object.keys(map).length}</strong> 天</span></div></div>`;
}
function renderHomeCategoryTabs() { const c = document.getElementById('homeCategoryTabs'); if (!c) return; const tabs = [{ id: 'ALL', label: '全部' }, ...categories.map(x => ({ id: x, label: x })), { id: 'UNCATEGORIZED', label: '未分類' }]; c.innerHTML = tabs.map(t => `<button type="button" onclick="selectedHomeCategory='${escapeInlineArg(t.id)}';renderHomeCategoryTabs();renderHomeView(document.getElementById('homeSearchInput')?.value||'');" class="px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition ${selectedHomeCategory === t.id ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold' : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-500'}">${escapeHTML(t.label)}</button>`).join(''); }
async function createItemFromQueryDirect(name) {
  const clean = name.trim(); if (!clean) return;
  if (activities.some(a => a.name.toLowerCase() === clean.toLowerCase())) { showToast(`「${clean}」已存在`, 'ph-warning'); return; }
  activities.unshift({ id: 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), name: clean, categories: (selectedHomeCategory !== 'ALL' && selectedHomeCategory !== 'UNCATEGORIZED') ? [selectedHomeCategory] : [], color: '', fieldValues: {}, subItems: [], isArchived: false, isHiddenOnHome: false, history: [{ id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), timestamp: Date.now(), note: '', customFieldValues: {}, selectedSubItemIds: [], image: '' }] });
  await saveData();
  const searchEl = document.getElementById('homeSearchInput');
  if (searchEl) searchEl.value = '';
  refreshAll();
  showToast(`已建立「${clean}」`);
}
async function quickReLog(id) {
  const a = activities.find(x => x.id === id); if (!a) return;
  if (shouldTriggerQuickRecordPopup(a)) { openQuickRecordModal(id, ''); return; }
  a.history.unshift({ id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), timestamp: Date.now(), note: '', customFieldValues: {}, selectedSubItemIds: [], image: '' });
  await saveData(); refreshAll(); showToast(`已記錄「${a.name}」`);
}
async function quickReLogWithImage(e, id) {
  const f = e.target.files?.[0]; if (!f) return; const a = activities.find(x => x.id === id); if (!a) return;
  try {
    const imgDataUrl = await compressImageToThumbnail(f);
    if (shouldTriggerQuickRecordPopup(a)) { openQuickRecordModal(id, imgDataUrl); return; }
    const imgRef = await storeImageDataUrlAsBlob(imgDataUrl);
    a.history.unshift({ id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), timestamp: Date.now(), note: '', customFieldValues: {}, selectedSubItemIds: [], image: imgRef });
    await saveData(); refreshAll(); showToast(`已附圖打卡「${a.name}」`);
  } catch (err) { showToast('圖片上傳失敗', 'ph-warning'); } finally { e.target.value = ''; }
}
function refreshHomeElapsedBadges() {
  activities.forEach(a => {
    if (a.isArchived) return;
    const el = document.getElementById(`badge-text-${a.id}`);
    if (!el || el.innerText.includes('•')) return;
    el.innerText = getElapsedTimeBreakdown(getLatestTimestamp(a)).text;
  });
}
function renderHomeView(q = '') {
  const list = document.getElementById('homeList'), empty = document.getElementById('homeEmptyState'); if (!list) return;
  const unarch = activities.filter(a => !a.isArchived);
  let items = [...unarch].sort((a, b) => getLatestTimestamp(b) - getLatestTimestamp(a));
  if (selectedHomeCategory === 'UNCATEGORIZED') items = items.filter(a => !a.categories?.length);
  else if (selectedHomeCategory !== 'ALL') items = items.filter(a => a.categories?.includes(selectedHomeCategory));
  const qt = q.trim().toLowerCase();
  document.getElementById('clearSearchBtn')?.classList.toggle('hidden', !qt);
  if (qt) items = items.filter(a => a.name.toLowerCase().includes(qt) || a.categories?.some(c => c.toLowerCase().includes(qt)) || (a.history || []).some(h => (h.note || '').toLowerCase().includes(qt)));
  else items = items.filter(a => !a.isHiddenOnHome);
  document.getElementById('totalItemsCount').innerText = unarch.length;
  const ts = new Date(); ts.setHours(0, 0, 0, 0);
  const td = unarch.filter(a => getLatestTimestamp(a) >= ts.getTime()).length;
  document.getElementById('todayDoneCount').innerText = td;
  const chunks = [];
  if (qt && !activities.some(a => a.name.toLowerCase() === qt)) {
    chunks.push(`<div onclick="createItemFromQueryDirect('${escapeInlineArg(q.trim())}')" class="py-3 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 flex items-center justify-between cursor-pointer mb-2"><div class="text-sm font-semibold">新增「${escapeHTML(q.trim())}」</div><i class="ph ph-plus"></i></div>`);
  }
  if (!items.length && !qt) { list.innerHTML = ''; empty?.classList.remove('hidden'); return; }
  empty?.classList.add('hidden');
  const now = new Date(), cd = now.getDay() || 7, ws = new Date(now); ws.setDate(now.getDate() - cd + 1); ws.setHours(0,0,0,0);
  items.forEach((a, idx) => {
    const lt = getLatestTimestamp(a), el = getElapsedTimeBreakdown(lt), isDone = lt >= ts.getTime(), exp = expandedItemId === a.id;
    const latestRec = a.history?.[0], latestNote = latestRec?.note?.trim() || '';
    const latestCustomFieldsHTML = formatCustomFieldBadgesHTML(a, latestRec, 'mt-1');
    const weekImgs = (a.history || []).filter(h => h.timestamp >= ws.getTime() && hasRecordImage(h.image));
    const dotColor = a.color ? `background:${a.color}` : (isDone ? 'background:#2563eb' : 'background:#a3a3a3');
    const imgsHTML = weekImgs.length ? `<div class="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar" onclick="event.stopPropagation()">${weekImgs.map(h => renderLazyImageTag(h.image, '縮圖', 'w-11 h-11 object-cover rounded-xl border border-neutral-200 dark:border-neutral-700 cursor-pointer shrink-0')).join('')}</div>` : '';
    const safeId = escapeInlineArg(a.id);
    chunks.push(`<div class="relative pl-6 select-none">${idx < items.length - 1 ? '<div class="absolute left-2.5 top-5 bottom-0 w-px bg-neutral-200 dark:bg-neutral-800"></div>' : ''}<div class="absolute left-1.5 top-3.5 w-2.5 h-2.5 rounded-full" style="${dotColor}"></div><div onclick="toggleItemExpand('${safeId}')" class="cursor-pointer rounded-2xl p-3 border ${isDone ? 'border-blue-200/70 dark:border-blue-900/50' : 'border-neutral-200/80 dark:border-neutral-800'} bg-neutral-50/80 dark:bg-neutral-900/50 space-y-2"><div class="flex items-start justify-between gap-2"><div class="min-w-0 flex-1"><div class="flex items-center gap-1.5 flex-wrap"><span class="font-bold text-sm break-words">${escapeHTML(a.name)}</span>${(a.categories || []).map(c => `<span class="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800">${escapeHTML(c)}</span>`).join('')}<button type="button" onclick="event.stopPropagation();openItemCategoryModal('${safeId}')" class="w-5 h-5 rounded-full bg-neutral-200/80 dark:bg-neutral-800 flex items-center justify-center"><i class="ph ph-plus text-[10px]"></i></button></div><div class="text-xs text-neutral-400 font-mono mt-0.5">${formatPreciseDate(lt)}</div>${latestCustomFieldsHTML}${latestNote ? `<div class="mt-1 text-xs text-neutral-500 dark:text-neutral-400 whitespace-pre-line break-words ${exp ? '' : 'line-clamp-2'}">${linkifyText(latestNote)}</div>` : ''}${imgsHTML}</div><div class="flex items-center gap-1.5 shrink-0"><button type="button" onclick="event.stopPropagation();toggleBadgeInfoDisplay('${safeId}')" class="text-xs font-mono font-bold px-2 py-1 rounded-lg ${isDone ? 'bg-blue-600 text-white' : 'bg-neutral-200/70 dark:bg-neutral-800'}"><span id="badge-text-${a.id}">${el.text}</span></button><label onclick="event.stopPropagation()" class="w-8 h-8 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center cursor-pointer"><i class="ph ph-camera text-sm"></i><input type="file" accept="image/*" class="hidden" onchange="quickReLogWithImage(event,'${safeId}')" /></label><button type="button" onclick="event.stopPropagation();quickReLog('${safeId}')" class="w-8 h-8 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center"><i class="ph ph-arrow-counter-clockwise text-sm font-bold"></i></button></div></div>${exp ? generateMiniCalendarHTML(a) : ''}</div></div>`);
  });
  list.innerHTML = chunks.join('');
  hydrateLazyImages(list);
}

// --- Date Action Modal (補登 / 編輯 / 刪單筆 / 附圖 / 自定義欄位與細項) ---
let dateModalEditDraft = { activityId: null, subItems: [], categoryFields: [], fieldValues: {}, selectedSubItemIds: [] };
let dateModalBacklogDraft = { activityId: null, subItems: [], categoryFields: [], fieldValues: {}, selectedSubItemIds: [] };

function cloneFieldValuesForModal(src, fields) {
  const out = {};
  (fields || []).forEach(f => {
    if (src && src[f.id] !== undefined) {
      const v = src[f.id];
      out[f.id] = (v && typeof v === 'object') ? { ...v } : v;
    } else out[f.id] = '';
  });
  return out;
}

function getDateModalDraft(mode) {
  return mode === 'edit' ? dateModalEditDraft : dateModalBacklogDraft;
}

function renderDateModalSubItemsHTML(mode) {
  const draft = getDateModalDraft(mode);
  if (!draft.subItems || !draft.subItems.length) return '';
  return `<div class="space-y-1">
    <div class="text-[10px] font-bold text-neutral-500">細項勾選</div>
    <div class="flex flex-wrap gap-1.5">${draft.subItems.map(sub => {
      const on = draft.selectedSubItemIds.includes(sub.id);
      return `<button type="button" onclick="toggleDateModalSubItem('${mode}','${escapeInlineArg(sub.id)}')" class="text-[11px] px-2 py-1 rounded-lg border transition flex items-center gap-1 ${on ? 'bg-blue-600 text-white border-blue-600 font-bold' : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'}"><i class="ph ${on ? 'ph-check-square' : 'ph-square'} text-xs"></i><span>${escapeHTML(sub.content)}</span></button>`;
    }).join('')}</div>
  </div>`;
}

function renderDateModalFieldsHTML(mode) {
  const draft = getDateModalDraft(mode);
  if (!draft.categoryFields || !draft.categoryFields.length) return '';
  const ratingFn = mode === 'edit' ? 'setDateModalEditRating' : 'setDateModalBacklogRating';
  return `<div class="space-y-1.5">
    <div class="text-[10px] font-bold text-neutral-500">自定義欄位</div>
    ${draft.categoryFields.map(field => {
      const curVal = draft.fieldValues[field.id] !== undefined ? draft.fieldValues[field.id] : '';
      let inputHTML = '';
      if (field.type === 'rating') inputHTML = renderStarRatingHTML(curVal, ratingFn, field.id);
      else if (field.type === 'currency') inputHTML = buildCurrencyInputControlHTML(field.id, curVal, `updateDateModalCurrency('${mode}','${field.id}',this.value,null)`, `updateDateModalCurrency('${mode}','${field.id}',null,this.value)`, `dm-${mode}-curr-prev-${field.id}`);
      else if (field.type === 'number') inputHTML = `<input type="number" step="any" value="${escapeHTML(String(curVal))}" placeholder="輸入數字..." oninput="updateDateModalFieldText('${mode}','${field.id}',this.value)" class="w-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs font-mono px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 focus:outline-none" />`;
      else inputHTML = `<input type="text" value="${escapeHTML(String(curVal))}" placeholder="輸入${escapeHTML(field.name)}..." oninput="updateDateModalFieldText('${mode}','${field.id}',this.value)" class="w-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 focus:outline-none" />`;
      return `<div class="p-2 rounded-xl bg-white/80 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-700/80 space-y-1"><div class="flex items-center justify-between text-[10px]"><span class="font-bold text-neutral-700 dark:text-neutral-200">${escapeHTML(field.name)}</span><span class="text-neutral-400">${escapeHTML(field.categoryName)}</span></div>${inputHTML}</div>`;
    }).join('')}
  </div>`;
}

function toggleDateModalSubItem(mode, subId) {
  const draft = getDateModalDraft(mode);
  const idx = draft.selectedSubItemIds.indexOf(subId);
  if (idx >= 0) draft.selectedSubItemIds.splice(idx, 1);
  else draft.selectedSubItemIds.push(subId);
  const el = document.getElementById(`date-modal-${mode}-subitems`);
  if (el) el.innerHTML = renderDateModalSubItemsHTML(mode);
}

function setDateModalEditRating(fieldId, val) {
  dateModalEditDraft.fieldValues[fieldId] = val;
  const el = document.getElementById('date-modal-edit-fields');
  if (el) el.innerHTML = renderDateModalFieldsHTML('edit');
}

function setDateModalBacklogRating(fieldId, val) {
  dateModalBacklogDraft.fieldValues[fieldId] = val;
  const el = document.getElementById('date-modal-backlog-fields');
  if (el) el.innerHTML = renderDateModalFieldsHTML('backlog');
}

function updateDateModalFieldText(mode, fieldId, val) {
  getDateModalDraft(mode).fieldValues[fieldId] = val;
}

function updateDateModalCurrency(mode, fieldId, newAmount, newCurrency) {
  const draft = getDateModalDraft(mode);
  const prev = parseCurrencyFieldValue(draft.fieldValues[fieldId]);
  const updated = { amount: newAmount !== null ? newAmount : prev.amount, currency: newCurrency !== null ? newCurrency : prev.currency };
  draft.fieldValues[fieldId] = updated;
  refreshCurrencyPreviewElement(`dm-${mode}-curr-prev-${fieldId}`, updated);
}

function openDateActionModal(id, y, m, d, editRecordId = null) {
  const a = activities.find(x => x.id === id); if (!a) return;
  modalBacklogImage = '';
  editingDateRecordId = editRecordId;
  editingDateRecordImage = '';
  const targetDate = new Date(y, m, d);
  const activeSubItems = getAvailableSubItemsForDate(a, targetDate);
  const categoryFields = getCategoryCustomFieldsForActivity(a);
  dateModalBacklogDraft = {
    activityId: a.id,
    subItems: activeSubItems,
    categoryFields,
    fieldValues: cloneFieldValuesForModal(a.fieldValues, categoryFields),
    selectedSubItemIds: []
  };
  if (editRecordId) {
    const targetRec = (a.history || []).find(r => r.id === editRecordId);
    if (targetRec) {
      editingDateRecordImage = targetRec.image || '';
      dateModalEditDraft = {
        activityId: a.id,
        subItems: activeSubItems,
        categoryFields,
        fieldValues: cloneFieldValuesForModal(targetRec.customFieldValues || {}, categoryFields),
        selectedSubItemIds: Array.isArray(targetRec.selectedSubItemIds) ? [...targetRec.selectedSubItemIds] : []
      };
    }
  }
  const recs = (a.history || []).filter(r => { const dt = new Date(r.timestamp); return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d; }).sort((x, z) => x.timestamp - z.timestamp);
  document.getElementById('dateActionTitle').innerText = a.name;
  document.getElementById('dateActionSub').innerText = `${y}/${String(m + 1).padStart(2, '0')}/${String(d).padStart(2, '0')} (${recs.length} 筆)`;
  const list = document.getElementById('dateRecordsList');
  const safeAid = escapeInlineArg(a.id);
  const recsHTML = recs.map(r => {
    const safeRid = escapeInlineArg(r.id);
    const hasImg = hasRecordImage(r.image);
    if (editingDateRecordId === r.id) {
      const editTimeVal = formatTimeOnly(r.timestamp);
      const hasEditImg = hasRecordImage(editingDateRecordImage);
      const editImgHTML = hasEditImg ? renderLazyImageTag(editingDateRecordImage, '縮圖', 'w-12 h-12 object-cover rounded-lg cursor-pointer') : '<img src="" onclick="openImagePreviewModal(this.src)" class="w-12 h-12 object-cover rounded-lg cursor-pointer" />';
      return `<div class="p-2.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800 space-y-2">
        <div class="flex items-center justify-between text-xs"><span class="font-bold text-blue-700 dark:text-blue-300">編輯紀錄</span><input type="time" id="edit-rec-time" value="${editTimeVal}" class="text-xs font-mono bg-white dark:bg-neutral-900 px-2 py-0.5 rounded-lg border border-neutral-300 dark:border-neutral-700" /></div>
        ${activeSubItems.length ? `<div id="date-modal-edit-subitems">${renderDateModalSubItemsHTML('edit')}</div>` : ''}
        ${categoryFields.length ? `<div id="date-modal-edit-fields">${renderDateModalFieldsHTML('edit')}</div>` : ''}
        <textarea id="edit-rec-note" rows="2" placeholder="輸入備註..." oninput="autoResizeTextarea(this)" class="w-full text-xs bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 resize-none">${escapeHTML(r.note || '')}</textarea>
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <label class="text-[11px] px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 cursor-pointer flex items-center gap-1"><i class="ph ph-image"></i>${hasEditImg ? '更換照片' : '附圖'}<input type="file" accept="image/*" class="hidden" onchange="handleEditRecordImg(event)" /></label>
            ${hasEditImg ? `<button type="button" onclick="clearEditRecordImg()" class="text-[11px] text-red-500 px-1.5 py-1">移除照片</button>` : ''}
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="openDateActionModal('${safeAid}',${y},${m},${d},null)" class="px-2.5 py-1 rounded-lg bg-neutral-200 dark:bg-neutral-700 text-[11px] font-semibold">取消</button>
            <button type="button" onclick="saveEditedDateRecord('${safeAid}','${safeRid}',${y},${m},${d})" class="px-3 py-1 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-[11px] font-bold">儲存</button>
          </div>
        </div>
        <div id="edit-rec-img-preview" class="${hasEditImg ? '' : 'hidden'} pt-1">${editImgHTML}</div>
      </div>`;
    }
    const cfBadges = formatCustomFieldBadgesHTML(a, r, 'pt-0.5');
    return `<div class="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 space-y-1.5"><div class="flex items-center justify-between text-xs"><span class="font-mono font-bold">${formatTimeOnly(r.timestamp)}</span><div class="flex items-center gap-2"><button type="button" onclick="openDateActionModal('${safeAid}',${y},${m},${d},'${safeRid}')" class="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">編輯</button><button type="button" onclick="deleteSingleRecord('${safeAid}','${safeRid}',${y},${m},${d})" class="text-[11px] text-red-500">刪除</button></div></div>${cfBadges}${r.note ? `<div class="text-xs whitespace-pre-line break-words">${linkifyText(r.note)}</div>` : ''}${hasImg ? renderLazyImageTag(r.image, '縮圖', 'w-12 h-12 object-cover rounded-lg cursor-pointer') : ''}</div>`;
  }).join('');
  const now = new Date(), dtVal = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const backlogHTML = `<div class="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-800/60 border border-dashed border-neutral-300 dark:border-neutral-700 space-y-2"><div class="text-[11px] font-bold">補登新紀錄</div><input type="time" id="modal-backlog-time" value="${dtVal}" class="text-xs font-mono bg-white dark:bg-neutral-900 px-2 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700" />${activeSubItems.length ? `<div id="date-modal-backlog-subitems">${renderDateModalSubItemsHTML('backlog')}</div>` : ''}${categoryFields.length ? `<div id="date-modal-backlog-fields">${renderDateModalFieldsHTML('backlog')}</div>` : ''}<textarea id="modal-backlog-note" rows="2" placeholder="輸入備註..." class="w-full text-xs bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 resize-none"></textarea><div class="flex items-center justify-between"><label class="text-xs px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 cursor-pointer flex items-center gap-1"><i class="ph ph-image"></i>附圖<input type="file" accept="image/*" class="hidden" onchange="handleBacklogImg(event)" /></label><button type="button" onclick="submitBacklog('${safeAid}',${y},${m},${d})" class="px-3.5 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl">補登</button></div><div id="backlog-img-preview" class="hidden pt-1"><img src="" class="w-12 h-12 object-cover rounded-lg" /></div></div>`;
  list.innerHTML = recsHTML + backlogHTML;
  hydrateLazyImages(list);
  document.getElementById('dateActionModal')?.classList.remove('hidden');
  if (editingDateRecordId) {
    const editNoteEl = document.getElementById('edit-rec-note');
    if (editNoteEl) { autoResizeTextarea(editNoteEl); editNoteEl.focus(); }
  }
}
async function handleEditRecordImg(e) {
  const f = e.target.files?.[0]; if (!f) return;
  try {
    editingDateRecordImage = await compressImageToThumbnail(f);
    const p = document.getElementById('edit-rec-img-preview');
    if (p) {
      const img = p.querySelector('img');
      if (img) { img.removeAttribute('data-img-ref'); img.src = editingDateRecordImage; }
      p.classList.remove('hidden');
    }
    showToast('照片已更新，請點擊儲存');
  } catch (err) { showToast('圖片失敗', 'ph-warning'); }
}
function clearEditRecordImg() {
  editingDateRecordImage = '';
  const p = document.getElementById('edit-rec-img-preview');
  if (p) {
    const img = p.querySelector('img');
    if (img) { img.removeAttribute('data-img-ref'); img.src = ''; }
    p.classList.add('hidden');
  }
}
async function saveEditedDateRecord(aid, rid, y, m, d) {
  const a = activities.find(x => x.id === aid); if (!a) return;
  const rec = (a.history || []).find(r => r.id === rid); if (!rec) return;
  const [hh, mm] = (document.getElementById('edit-rec-time')?.value || formatTimeOnly(rec.timestamp)).split(':').map(Number);
  const nextNote = document.getElementById('edit-rec-note')?.value.trim() || '';
  const prevImg = rec.image || '';
  let nextImg = editingDateRecordImage || '';
  if (nextImg && nextImg.startsWith('data:image/')) nextImg = await storeImageDataUrlAsBlob(nextImg);
  if (prevImg && prevImg !== nextImg && isImageRef(prevImg)) await idbDeleteImageBlob(prevImg);
  rec.timestamp = new Date(y, m, d, hh || 0, mm || 0, 0).getTime();
  rec.note = syncCustomFieldsIntoNote(
    a,
    dateModalEditDraft.categoryFields,
    rec.customFieldValues || {},
    dateModalEditDraft.fieldValues,
    rec.selectedSubItemIds || [],
    dateModalEditDraft.selectedSubItemIds,
    nextNote
  );
  rec.customFieldValues = { ...dateModalEditDraft.fieldValues };
  rec.selectedSubItemIds = [...dateModalEditDraft.selectedSubItemIds];
  rec.image = nextImg;
  a.history.sort((x, z) => z.timestamp - x.timestamp);
  await saveData();
  refreshAll();
  openDateActionModal(aid, y, m, d, null);
  showToast('已更新紀錄');
}
async function handleBacklogImg(e) { const f = e.target.files?.[0]; if (!f) return; try { modalBacklogImage = await compressImageToThumbnail(f); const p = document.getElementById('backlog-img-preview'); p.querySelector('img').src = modalBacklogImage; p.classList.remove('hidden'); showToast('照片已就緒'); } catch (err) { showToast('圖片失敗', 'ph-warning'); } }
async function submitBacklog(id, y, m, d) {
  const a = activities.find(x => x.id === id); if (!a) return;
  const [hh, mm] = (document.getElementById('modal-backlog-time')?.value || '12:00').split(':').map(Number);
  const note = document.getElementById('modal-backlog-note')?.value.trim() || '';
  const storedImg = modalBacklogImage ? await storeImageDataUrlAsBlob(modalBacklogImage) : '';
  if (!a.fieldValues || typeof a.fieldValues !== 'object') a.fieldValues = {};
  Object.assign(a.fieldValues, dateModalBacklogDraft.fieldValues);
  const composedNote = composeFullRecordNote(a, dateModalBacklogDraft.categoryFields, dateModalBacklogDraft.fieldValues, dateModalBacklogDraft.selectedSubItemIds, note);
  a.history.push({
    id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    timestamp: new Date(y, m, d, hh || 0, mm || 0, 0).getTime(),
    note: composedNote,
    customFieldValues: { ...dateModalBacklogDraft.fieldValues },
    selectedSubItemIds: [...dateModalBacklogDraft.selectedSubItemIds],
    image: storedImg
  });
  a.history.sort((x, z) => z.timestamp - x.timestamp);
  await saveData(); modalBacklogImage = ''; refreshAll(); openDateActionModal(id, y, m, d); showToast('補登成功');
}
async function deleteSingleRecord(aid, rid, y, m, d) {
  const a = activities.find(x => x.id === aid); if (!a) return;
  const target = (a.history || []).find(r => r.id === rid);
  if (target?.image && isImageRef(target.image)) await idbDeleteImageBlob(target.image);
  a.history = a.history.filter(r => r.id !== rid);
  await saveData(); refreshAll(); openDateActionModal(aid, y, m, d); showToast('已刪除紀錄');
}

// --- Item Category & Edit Modal ---
function openItemCategoryModal(id) {
  activeCatModalActivityId = id; const a = activities.find(x => x.id === id); if (!a) return;
  document.getElementById('catModalTitle').innerText = a.name;
  const c = document.getElementById('catModalChipsContainer');
  c.innerHTML = categories.map(cat => `<button type="button" onclick="toggleCat('${id}','${escapeInlineArg(cat)}')" class="text-xs px-3 py-1.5 rounded-xl border ${(a.categories || []).includes(cat) ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold' : 'bg-neutral-100 dark:bg-neutral-800'}">${escapeHTML(cat)}</button>`).join('');
  document.getElementById('itemCategoryModal')?.classList.remove('hidden');
}
async function toggleCat(id, cat) { const a = activities.find(x => x.id === id); if (!a) return; a.categories = a.categories || []; const i = a.categories.indexOf(cat); if (i >= 0) a.categories.splice(i, 1); else a.categories.push(cat); await saveData(); openItemCategoryModal(id); refreshAll(); }
async function addCategoryFromModal() { const inp = document.getElementById('catModalNewInput'), v = inp.value.trim(); if (!v) return; if (!categories.includes(v)) { categories.push(v); await saveCategories(); } if (activeCatModalActivityId) await toggleCat(activeCatModalActivityId, v); inp.value = ''; }

function openEditItemNameModal(id) {
  const a = activities.find(x => x.id === id); if (!a) return;
  const clonedFieldValues = {};
  if (a.fieldValues && typeof a.fieldValues === 'object') {
    Object.keys(a.fieldValues).forEach(k => {
      const v = a.fieldValues[k];
      clonedFieldValues[k] = (v && typeof v === 'object') ? { ...v } : v;
    });
  }
  editNameState = {
    type: 'item', id, color: a.color || '', isHiddenOnHome: Boolean(a.isHiddenOnHome),
    targetIntervalDays: a.targetIntervalDays || null,
    customFields: [], editingFieldId: null, fieldValues: clonedFieldValues,
    subItems: Array.isArray(a.subItems) ? a.subItems.map(s => ({ ...s })) : [], editingSubItemId: null
  };
  document.getElementById('editNameModalTitle').innerText = '編輯項目設定';
  document.getElementById('editNameModalLabel').innerText = '追蹤項目名稱';
  document.getElementById('editCategoryCustomFieldsSection')?.classList.add('hidden');
  document.getElementById('editItemColorSection')?.classList.remove('hidden');
  const intervalInp = document.getElementById('editItemIntervalInput');
  if (intervalInp) intervalInp.value = a.targetIntervalDays ? String(a.targetIntervalDays) : '';
  toggleAddSubItemForm(false);
  renderEditItemVisibilityToggle();
  renderEditItemColorSwatches(true);
  renderEditItemSubItemsList();
  const inp = document.getElementById('editNameInput');
  if (inp) { inp.value = a.name; inp.focus(); }
  document.getElementById('editNameModal')?.classList.remove('hidden');
}

function normalizeHexColor(raw) {
  if (!raw) return null;
  let val = raw.trim();
  if (!val.startsWith('#')) val = '#' + val;
  if (/^#[0-9A-Fa-f]{3}$/.test(val)) val = '#' + val[1] + val[1] + val[2] + val[2] + val[3] + val[3];
  return /^#[0-9A-Fa-f]{6}$/.test(val) ? val.toUpperCase() : null;
}

function renderEditItemVisibilityToggle() {
  const btn = document.getElementById('editItemVisibilityToggleBtn');
  const icon = document.getElementById('editItemVisibilityIcon');
  const label = document.getElementById('editItemVisibilityLabel');
  const hint = document.getElementById('editItemVisibilityHint');
  if (!btn || !icon || !label) return;
  const isHidden = Boolean(editNameState.isHiddenOnHome);
  if (isHidden) {
    btn.className = 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-dashed transition active:scale-95 flex items-center gap-1 whitespace-nowrap flex-shrink-0 bg-white hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700';
    icon.className = 'ph ph-eye-slash text-sm';
    label.innerText = '已隱藏';
    if (hint) hint.innerText = '不顯示於首頁河道（辭典與報告保留）';
  } else {
    btn.className = 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition active:scale-95 flex items-center gap-1 whitespace-nowrap flex-shrink-0 bg-white hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700';
    icon.className = 'ph ph-eye text-sm';
    label.innerText = '顯示中';
    if (hint) hint.innerText = '目前於首頁河道正常顯示';
  }
}

function toggleEditItemVisibilityInModal() {
  editNameState.isHiddenOnHome = !editNameState.isHiddenOnHome;
  renderEditItemVisibilityToggle();
}

function renderEditItemColorSwatches(syncHexInput = true) {
  const container = document.getElementById('editItemColorSwatches');
  const picker = document.getElementById('editItemCustomColorPicker');
  const hexInput = document.getElementById('editItemHexInput');
  const previewText = document.getElementById('editItemColorPreviewText');
  const deleteBtn = document.getElementById('deleteCustomColorBtn');
  if (!container) return;
  const currentColor = editNameState.color || '';
  renderSharedColorSwatches(container, currentColor, selectItemColorPreset);
  if (picker && /^#[0-9A-Fa-f]{6}$/.test(currentColor)) picker.value = currentColor;
  if (hexInput && syncHexInput) hexInput.value = currentColor ? currentColor.toUpperCase() : '';
  deleteBtn?.classList.toggle('hidden', !(currentColor && customColors.some(c => c.toLowerCase() === currentColor.toLowerCase())));
  if (previewText) {
    if (currentColor) {
      const matchedGCal = GOOGLE_CALENDAR_COLORS.find(c => c.hex.toLowerCase() === currentColor.toLowerCase());
      previewText.innerHTML = `<span class="inline-block w-2 h-2 rounded-full align-middle mr-1" style="background-color:${currentColor}"></span>${matchedGCal ? matchedGCal.name : currentColor.toUpperCase()}`;
    } else previewText.innerText = '預設';
  }
}

function selectItemColorPreset(hex) { editNameState.color = hex ? hex.toUpperCase() : ''; renderEditItemColorSwatches(true); }
function handleColorPickerInput(hex) { editNameState.color = hex ? hex.toUpperCase() : ''; renderEditItemColorSwatches(true); }
function handleHexColorInput(raw) { const n = normalizeHexColor(raw); if (n) { editNameState.color = n; renderEditItemColorSwatches(false); } }

async function saveCustomColorSwatch() {
  const hexInput = document.getElementById('editItemHexInput');
  const normalized = normalizeHexColor(hexInput ? hexInput.value : editNameState.color);
  if (!normalized) { showToast('請輸入有效色號 (如 #3B82F6)', 'ph-warning'); return; }
  editNameState.color = normalized;
  if (GOOGLE_CALENDAR_COLORS.some(c => c.hex.toLowerCase() === normalized.toLowerCase()) || customColors.some(c => c.toLowerCase() === normalized.toLowerCase())) {
    renderEditItemColorSwatches(true);
    showToast('此色票已存在');
    return;
  }
  customColors.push(normalized);
  await saveCustomColors();
  renderEditItemColorSwatches(true);
  showToast(`已加入色票 ${normalized}`);
}

function deleteSelectedCustomColor() {
  const currentColor = editNameState.color || '';
  if (!currentColor) return;
  triggerConfirm('刪除自訂色票', `確定要刪除自訂色票「${currentColor}」嗎？`, async () => {
    customColors = customColors.filter(c => c.toLowerCase() !== currentColor.toLowerCase());
    await saveCustomColors();
    editNameState.color = '';
    renderEditItemColorSwatches(true);
    showToast('已刪除自訂色票');
  });
}

function resetCustomFieldForm() {
  editNameState.editingFieldId = null;
  const modeEl = document.getElementById('catFieldFormModeTitle');
  if (modeEl) modeEl.innerText = '新增自定義欄位';
  document.getElementById('cancelEditCatFieldBtn')?.classList.add('hidden');
  const nameInput = document.getElementById('newCatFieldNameInput');
  if (nameInput) { nameInput.value = ''; nameInput.placeholder = '輸入欄位名稱按 Enter 新增...'; }
  const typeSelect = document.getElementById('newCatFieldTypeSelect');
  if (typeSelect) typeSelect.value = 'text';
  renderEditCategoryFieldsList();
}

function startEditCustomFieldInCategory(fieldId) {
  const field = editNameState.customFields.find(f => f.id === fieldId);
  if (!field) return;
  editNameState.editingFieldId = fieldId;
  const modeEl = document.getElementById('catFieldFormModeTitle');
  if (modeEl) modeEl.innerText = '編輯自定義欄位（按 Enter 儲存）';
  document.getElementById('cancelEditCatFieldBtn')?.classList.remove('hidden');
  const nameInput = document.getElementById('newCatFieldNameInput');
  if (nameInput) { nameInput.value = field.name; nameInput.placeholder = '修改後按 Enter 儲存...'; nameInput.focus(); }
  const typeSelect = document.getElementById('newCatFieldTypeSelect');
  if (typeSelect) typeSelect.value = field.type || 'text';
  renderEditCategoryFieldsList();
}

function renderEditCategoryFieldsList() {
  const listEl = document.getElementById('editCategoryFieldsList');
  if (!listEl) return;
  listEl.innerHTML = '';
  if (editNameState.customFields.length === 0) {
    listEl.innerHTML = '<p class="text-[11px] text-neutral-400 text-center py-2">尚無自定義欄位</p>';
    return;
  }
  editNameState.customFields.forEach((field, idx) => {
    const isEditingThis = editNameState.editingFieldId === field.id;
    const row = document.createElement('div');
    row.className = `flex items-center justify-between p-2 rounded-xl border text-xs transition ${isEditingThis ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-400 dark:border-blue-600' : 'bg-white dark:bg-neutral-800 border-neutral-200/80 dark:border-neutral-700'}`;
    row.innerHTML = `
      <div class="flex items-center gap-1.5 min-w-0"><span class="font-bold text-neutral-900 dark:text-neutral-100 truncate">${escapeHTML(field.name)}</span><span class="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-semibold flex-shrink-0">${FIELD_TYPE_LABELS[field.type] || '文字'}</span></div>
      <div class="flex items-center gap-1 flex-shrink-0">
        <button type="button" onclick="startEditCustomFieldInCategory('${field.id}')" class="w-6 h-6 rounded-lg bg-neutral-100 dark:bg-neutral-700/80 hover:bg-neutral-200 dark:hover:bg-neutral-600 text-neutral-600 dark:text-neutral-300 transition flex items-center justify-center leading-none" title="編輯欄位"><i class="ph ph-pencil-simple text-xs leading-none"></i></button>
        <button type="button" onclick="removeCustomFieldFromEditingCategory(${idx})" class="w-6 h-6 rounded-lg bg-neutral-100 dark:bg-neutral-700/80 hover:bg-neutral-200 dark:hover:bg-neutral-600 text-neutral-400 hover:text-red-500 transition flex items-center justify-center leading-none" title="移除欄位"><i class="ph ph-trash text-xs leading-none"></i></button>
      </div>`;
    listEl.appendChild(row);
  });
}

function addCustomFieldToEditingCategory() {
  const nameInput = document.getElementById('newCatFieldNameInput');
  const nameVal = nameInput ? nameInput.value.trim() : '';
  const typeVal = document.getElementById('newCatFieldTypeSelect')?.value || 'text';
  if (!nameVal) { showToast('請輸入欄位名稱', 'ph-warning'); return; }
  if (editNameState.editingFieldId) {
    if (editNameState.customFields.some(f => f.id !== editNameState.editingFieldId && f.name.toLowerCase() === nameVal.toLowerCase())) { showToast('此欄位名稱已存在', 'ph-warning'); return; }
    const tf = editNameState.customFields.find(f => f.id === editNameState.editingFieldId);
    if (tf) { tf.name = nameVal; tf.type = typeVal; }
    resetCustomFieldForm();
    return;
  }
  if (editNameState.customFields.some(f => f.name.toLowerCase() === nameVal.toLowerCase())) { showToast('此欄位名稱已存在', 'ph-warning'); return; }
  editNameState.customFields.push({ id: 'cf-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), name: nameVal, type: typeVal });
  if (nameInput) nameInput.value = '';
  renderEditCategoryFieldsList();
}

function removeCustomFieldFromEditingCategory(idx) {
  const target = editNameState.customFields[idx];
  if (!target) return;
  triggerConfirm('刪除自定義欄位', `確定要刪除欄位「${target.name}」嗎？`, () => {
    if (editNameState.editingFieldId === target.id) resetCustomFieldForm();
    editNameState.customFields.splice(idx, 1);
    renderEditCategoryFieldsList();
    showToast('已刪除欄位');
  });
}

function openEditCategoryNameModal(catName) {
  if (!catName) return;
  const existingFields = Array.isArray(categoryConfigs[catName]?.customFields) ? categoryConfigs[catName].customFields.map(f => ({ ...f })) : [];
  editNameState = { type: 'category', id: catName, color: '', isHiddenOnHome: false, customFields: existingFields, editingFieldId: null, fieldValues: {}, subItems: [], editingSubItemId: null };
  document.getElementById('editNameModalTitle').innerText = '編輯分類設定';
  document.getElementById('editNameModalLabel').innerText = '分類名稱 (將同步更新所屬項目)';
  document.getElementById('editItemColorSection')?.classList.add('hidden');
  document.getElementById('editCategoryCustomFieldsSection')?.classList.remove('hidden');
  resetCustomFieldForm();
  const input = document.getElementById('editNameInput');
  if (input) { input.value = catName; input.focus(); }
  document.getElementById('editNameModal')?.classList.remove('hidden');
}

function toggleAddSubItemForm(forceState, editSubId = null) {
  const box = document.getElementById('addSubItemFormBox');
  const titleEl = document.getElementById('subItemFormModeTitle');
  const saveBtn = document.getElementById('saveSubItemFormBtn');
  const contentInput = document.getElementById('newSubItemContentInput');
  const startInput = document.getElementById('newSubItemStartInput');
  const endInput = document.getElementById('newSubItemEndInput');
  if (!box) return;
  if (editSubId) {
    const sub = editNameState.subItems.find(s => s.id === editSubId);
    if (!sub) return;
    editNameState.editingSubItemId = editSubId;
    titleEl.innerText = '編輯細項';
    saveBtn.innerText = '儲存修改';
    contentInput.value = sub.content || '';
    startInput.value = sub.startDate || '';
    endInput.value = sub.endDate || '';
    box.classList.remove('hidden');
    contentInput.focus();
    return;
  }
  const shouldShow = typeof forceState === 'boolean' ? forceState : (box.classList.contains('hidden') || editNameState.editingSubItemId !== null);
  editNameState.editingSubItemId = null;
  titleEl.innerText = '新增細項';
  saveBtn.innerText = '加入細項';
  contentInput.value = '';
  startInput.value = '';
  endInput.value = '';
  box.classList.toggle('hidden', !shouldShow);
  if (shouldShow) contentInput.focus();
}

function saveSubItemFromForm() {
  const content = document.getElementById('newSubItemContentInput')?.value.trim() || '';
  const startDate = document.getElementById('newSubItemStartInput')?.value || '';
  const endDate = document.getElementById('newSubItemEndInput')?.value || '';
  if (!content) { showToast('請輸入細項內容', 'ph-warning'); return; }
  if (editNameState.editingSubItemId) {
    const sub = editNameState.subItems.find(s => s.id === editNameState.editingSubItemId);
    if (sub) { sub.content = content; sub.startDate = startDate; sub.endDate = endDate; }
  } else {
    editNameState.subItems.push({ id: 'sub-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), content, startDate, endDate, isArchived: false });
  }
  toggleAddSubItemForm(false);
  renderEditItemSubItemsList();
}

async function toggleSubItemArchiveInModal(subId) {
  const sub = editNameState.subItems.find(s => s.id === subId);
  if (!sub) return;
  sub.isArchived = !sub.isArchived;
  if (editNameState.type === 'item' && editNameState.id) {
    const act = activities.find(a => a.id === editNameState.id);
    const target = act?.subItems?.find(s => s.id === subId);
    if (target) { target.isArchived = sub.isArchived; await saveData(); renderDictionaryView(document.getElementById('dictSearchInput')?.value || ''); }
  }
  renderEditItemSubItemsList();
  showToast(sub.isArchived ? `已封存細項「${sub.content}」` : `已解封細項「${sub.content}」`);
}

function removeSubItemInModal(subId) {
  const target = editNameState.subItems.find(s => s.id === subId);
  if (!target) return;
  triggerConfirm('刪除細項', `確定要刪除細項「${target.content}」嗎？`, () => {
    if (editNameState.editingSubItemId === subId) toggleAddSubItemForm(false);
    editNameState.subItems = editNameState.subItems.filter(s => s.id !== subId);
    renderEditItemSubItemsList();
    showToast('已刪除細項');
  });
}

function renderEditItemSubItemsList() {
  const listEl = document.getElementById('editItemSubItemsList');
  if (!listEl) return;
  listEl.innerHTML = '';
  const activeSubItems = editNameState.subItems.filter(s => !s.isArchived);
  if (activeSubItems.length === 0) {
    listEl.innerHTML = '<p class="text-[11px] text-neutral-400 text-center py-2">尚無細項</p>';
    return;
  }
  activeSubItems.forEach(sub => {
    const isEditing = editNameState.editingSubItemId === sub.id;
    const row = document.createElement('div');
    row.className = `p-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition ${isEditing ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-400 dark:border-blue-600' : 'bg-white dark:bg-neutral-800 border-neutral-200/80 dark:border-neutral-700'}`;
    const dateSpan = (sub.startDate || sub.endDate) ? `<div class="text-[10px] font-mono text-neutral-400 mt-0.5">${sub.startDate ? sub.startDate.replace(/-/g, '/') : '未設'} ~ ${sub.endDate ? sub.endDate.replace(/-/g, '/') : '進行中'}</div>` : '';
    row.innerHTML = `
      <div class="min-w-0 flex-1"><div class="font-semibold text-neutral-900 dark:text-neutral-100 break-words">${escapeHTML(sub.content)}</div>${dateSpan}</div>
      <div class="flex items-center gap-1 flex-shrink-0">
        <button type="button" onclick="toggleAddSubItemForm(true, '${sub.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-700/80 hover:bg-neutral-200 dark:hover:bg-neutral-600 text-neutral-600 dark:text-neutral-300 transition flex items-center justify-center leading-none" title="編輯細項"><i class="ph ph-pencil-simple text-xs leading-none"></i></button>
        <button type="button" onclick="toggleSubItemArchiveInModal('${sub.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-700/80 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-600 transition flex items-center justify-center leading-none" title="封存細項"><i class="ph ph-archive-box text-xs leading-none"></i></button>
        <button type="button" onclick="removeSubItemInModal('${sub.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-700/80 hover:bg-neutral-200 dark:hover:bg-neutral-600 text-neutral-400 hover:text-red-500 transition flex items-center justify-center leading-none" title="刪除細項"><i class="ph ph-trash text-xs leading-none"></i></button>
      </div>`;
    listEl.appendChild(row);
  });
}

async function submitEditName() {
  const newName = document.getElementById('editNameInput')?.value.trim() || '';
  if (!newName) { showToast('名稱不能為空', 'ph-warning'); return; }
  if (editNameState.type === 'item') {
    const act = activities.find(a => a.id === editNameState.id);
    if (!act) return;
    if (activities.some(a => a.id !== act.id && a.name.toLowerCase() === newName.toLowerCase())) { showToast('已有同名的追蹤事項', 'ph-warning'); return; }
    const prevSubItems = Array.isArray(act.subItems) ? act.subItems.map(s => ({ ...s })) : [];
    const nextSubItems = editNameState.subItems.map(s => ({ ...s }));
    act.name = newName;
    act.color = editNameState.color || '';
    act.isHiddenOnHome = Boolean(editNameState.isHiddenOnHome);
    const rawInterval = parseFloat(document.getElementById('editItemIntervalInput')?.value || '');
    act.targetIntervalDays = (!isNaN(rawInterval) && rawInterval > 0) ? rawInterval : null;
    act.fieldValues = { ...editNameState.fieldValues };
    act.subItems = nextSubItems;
    syncRenamedSubItemsInActivityNotes(act, prevSubItems, nextSubItems);
    if (act.isHiddenOnHome && expandedItemId === act.id) expandedItemId = null;
    await saveData();
    closeEditNameModal();
    refreshAll();
    showToast(`已更新「${newName}」設定`);
  } else if (editNameState.type === 'category') {
    const oldCatName = editNameState.id;
    if (oldCatName !== newName && categories.includes(newName)) { showToast('已存在相同名稱的分類', 'ph-warning'); return; }
    const oldFields = Array.isArray(categoryConfigs[oldCatName]?.customFields) ? categoryConfigs[oldCatName].customFields : [];
    const renamedFields = [];
    editNameState.customFields.forEach(nf => {
      const of = oldFields.find(x => x.id === nf.id);
      if (of && of.name && nf.name && of.name !== nf.name) {
        renamedFields.push({ oldName: of.name, newName: nf.name });
      }
    });
    const catIndex = categories.indexOf(oldCatName);
    if (catIndex >= 0) { categories[catIndex] = newName; await saveCategories(); }
    if (oldCatName !== newName) delete categoryConfigs[oldCatName];
    categoryConfigs[newName] = { customFields: editNameState.customFields.map(f => ({ ...f })) };
    await saveCategoryConfigs();
    let updatedActivities = false;
    if (oldCatName !== newName || renamedFields.length > 0) {
      activities.forEach(act => {
        const belongsToCat = Array.isArray(act.categories) && act.categories.includes(oldCatName);
        if (belongsToCat && oldCatName !== newName) {
          const idx = act.categories.indexOf(oldCatName);
          if (idx >= 0) { act.categories[idx] = newName; updatedActivities = true; }
        }
        if (belongsToCat && renamedFields.length > 0 && Array.isArray(act.history)) {
          act.history.forEach(rec => {
            if (!rec.note) return;
            let nextNote = rec.note;
            renamedFields.forEach(({ oldName, newName: nfName }) => {
              const re = new RegExp(`(^|\\n)${escapeRegExp(oldName)}(\\s*[:：])`, 'g');
              nextNote = nextNote.replace(re, `$1${nfName}$2`);
            });
            if (nextNote !== rec.note) {
              rec.note = nextNote;
              updatedActivities = true;
            }
          });
        }
      });
      if (updatedActivities) await saveData();
      if (oldCatName !== newName) {
        if (selectedHomeCategory === oldCatName) selectedHomeCategory = newName;
        if (reportSelectedCalCategory === oldCatName) reportSelectedCalCategory = newName;
      }
    }
    closeEditNameModal();
    refreshAll();
    showToast(`已更新分類「${newName}」設定`);
  }
}
