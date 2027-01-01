// --- YEAR GRID (格子：每日記錄 / 檢視格子 - 週／月／年) ---
function getNextYearGridOptionColor(existingOptions = []) {
  const usedSet = new Set(existingOptions.map(o => (o.color || '').toUpperCase()));
  const available = YEAR_GRID_DEFAULT_COLORS.find(hex => !usedSet.has(hex.toUpperCase()));
  return available || YEAR_GRID_DEFAULT_COLORS[existingOptions.length % YEAR_GRID_DEFAULT_COLORS.length];
}

function formatYearGridDateLabel(ymdStr) {
  const d = parseLocalYMD(ymdStr);
  if (!d) return ymdStr || '-';
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} (週${weekdays[d.getDay()]})`;
}

function getWeekStartMonday(ymdStr) {
  const base = parseLocalYMD(ymdStr) || parseLocalYMD(getLocalDateYMD(new Date()));
  const day = base.getDay() || 7;
  base.setDate(base.getDate() - day + 1);
  return base;
}

function getISOWeekNumber(dateObj) {
  const temp = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayNum = (temp.getDay() + 6) % 7;
  temp.setDate(temp.getDate() - dayNum + 3);
  const firstThursday = new Date(temp.getFullYear(), 0, 4);
  const diff = temp - firstThursday;
  return 1 + Math.round(((diff / 86400000) - 3 + ((firstThursday.getDay() + 6) % 7)) / 7);
}

function syncGridAnnualPeriodToDate(ymdStr) {
  const d = parseLocalYMD(ymdStr);
  if (!d) return;
  gridAnnualYear = d.getFullYear();
  gridAnnualMonth = d.getMonth();
  gridAnnualWeekAnchor = ymdStr;
}

function switchGridSubTab(subTab) {
  gridSubTab = subTab === 'annual' ? 'annual' : 'daily';
  ygEditingNoteItemId = null;
  const activeCls = 'flex-1 py-1.5 rounded-lg text-center transition bg-white dark:bg-white text-neutral-950 dark:text-neutral-950 shadow-sm font-bold';
  const inactiveCls = 'flex-1 py-1.5 rounded-lg text-center transition text-neutral-500 dark:text-neutral-400 font-semibold';
  const bDaily = document.getElementById('gridSubTabDaily');
  const bAnn = document.getElementById('gridSubTabAnnual');
  if (bDaily) bDaily.className = gridSubTab === 'daily' ? activeCls : inactiveCls;
  if (bAnn) bAnn.className = gridSubTab === 'annual' ? activeCls : inactiveCls;
  document.getElementById('gridDailyPanel')?.classList.toggle('hidden', gridSubTab !== 'daily');
  document.getElementById('gridAnnualPanel')?.classList.toggle('hidden', gridSubTab !== 'annual');
  renderYearGridView();
  if (typeof saveNavState === 'function') saveNavState();
}

function switchYearGridViewMode(mode) {
  gridAnnualMode = ['week', 'month', 'year'].includes(mode) ? mode : 'year';
  renderYearGridAnnualView();
}

function shiftGridDailyDate(deltaDays) {
  const base = parseLocalYMD(gridSelectedDate) || new Date();
  base.setDate(base.getDate() + deltaDays);
  gridSelectedDate = getLocalDateYMD(base);
  ygEditingNoteItemId = null;
  renderYearGridDailyView();
}

function setGridDailyDate(ymdStr) {
  if (!ymdStr || !/^\d{4}-\d{2}-\d{2}$/.test(ymdStr)) return;
  gridSelectedDate = ymdStr;
  ygEditingNoteItemId = null;
  renderYearGridDailyView();
}

function resetGridDailyDateToToday() {
  gridSelectedDate = getLocalDateYMD(new Date());
  ygEditingNoteItemId = null;
  renderYearGridDailyView();
}

function openGridDailyDatePicker() {
  const picker = document.getElementById('gridDailyDatePicker');
  if (!picker) return;
  picker.value = gridSelectedDate || getLocalDateYMD(new Date());
  if (typeof picker.showPicker === 'function') {
    try { picker.showPicker(); return; } catch (_) {}
  }
  picker.click();
}

async function toggleGridDailyRecord(itemId, optionId) {
  const item = yearGridItems.find(i => i.id === itemId);
  if (!item) return;
  if (!item.records || typeof item.records !== 'object') item.records = {};
  if (!gridSelectedDate) gridSelectedDate = getLocalDateYMD(new Date());
  if (item.records[gridSelectedDate] === optionId) delete item.records[gridSelectedDate];
  else item.records[gridSelectedDate] = optionId;
  await saveYearGrid();
  renderYearGridView();
}

function toggleGridDailyNoteEditor(itemId) {
  if (ygEditingNoteItemId === itemId) { ygEditingNoteItemId = null; renderYearGridDailyView(); return; }
  ygEditingNoteItemId = itemId;
  renderYearGridDailyView();
  const ta = document.getElementById(`yg-daily-note-input-${itemId}`);
  if (ta) { autoResizeTextarea(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}

function cancelGridDailyNote() { ygEditingNoteItemId = null; renderYearGridDailyView(); }

async function saveGridDailyNote(itemId) {
  const item = yearGridItems.find(i => i.id === itemId);
  if (!item) return;
  if (!gridSelectedDate) gridSelectedDate = getLocalDateYMD(new Date());
  if (!item.notes || typeof item.notes !== 'object') item.notes = {};
  const ta = document.getElementById(`yg-daily-note-input-${itemId}`);
  const nextText = ta ? ta.value.trim() : '';
  if (nextText) item.notes[gridSelectedDate] = nextText;
  else delete item.notes[gridSelectedDate];
  ygEditingNoteItemId = null;
  await saveYearGrid();
  renderYearGridView();
  showToast(nextText ? '已儲存筆記' : '已清除筆記');
}

async function clearGridDailyNote(itemId) {
  const item = yearGridItems.find(i => i.id === itemId);
  if (!item || !item.notes) return;
  if (!gridSelectedDate) gridSelectedDate = getLocalDateYMD(new Date());
  delete item.notes[gridSelectedDate];
  ygEditingNoteItemId = null;
  await saveYearGrid();
  renderYearGridView();
  showToast('已清除筆記');
}

function jumpToYearGridAnnual(itemId, highlightOptId = null) {
  gridAnnualItemId = itemId;
  gridAnnualHighlightOptId = highlightOptId;
  syncGridAnnualPeriodToDate(gridSelectedDate || getLocalDateYMD(new Date()));
  switchGridSubTab('annual');
}

function shiftYearGridPeriod(delta) {
  if (gridAnnualMode === 'year') gridAnnualYear += delta;
  else if (gridAnnualMode === 'month') {
    gridAnnualMonth += delta;
    if (gridAnnualMonth < 0) { gridAnnualMonth = 11; gridAnnualYear -= 1; }
    else if (gridAnnualMonth > 11) { gridAnnualMonth = 0; gridAnnualYear += 1; }
  } else {
    const base = parseLocalYMD(gridAnnualWeekAnchor) || parseLocalYMD(getLocalDateYMD(new Date()));
    base.setDate(base.getDate() + (delta * 7));
    gridAnnualWeekAnchor = getLocalDateYMD(base);
  }
  renderYearGridAnnualView();
}

function resetYearGridPeriod() {
  const now = new Date();
  if (gridAnnualMode === 'year') gridAnnualYear = now.getFullYear();
  else if (gridAnnualMode === 'month') { gridAnnualYear = now.getFullYear(); gridAnnualMonth = now.getMonth(); }
  else gridAnnualWeekAnchor = getLocalDateYMD(now);
  renderYearGridAnnualView();
}

function shiftYearGridAnnualItem(delta) {
  if (yearGridItems.length === 0) return;
  let idx = yearGridItems.findIndex(i => i.id === gridAnnualItemId);
  if (idx === -1) idx = 0;
  gridAnnualItemId = yearGridItems[(idx + delta + yearGridItems.length) % yearGridItems.length].id;
  gridAnnualHighlightOptId = null;
  renderYearGridAnnualView();
}

function toggleYearGridLegendHighlight(optionId) {
  gridAnnualHighlightOptId = (gridAnnualHighlightOptId === optionId) ? null : optionId;
  renderYearGridAnnualView();
}

function renderYearGridSearchResults(query = '') {
  const box = document.getElementById('gridSearchResultBox');
  const titleEl = document.getElementById('gridSearchResultTitle');
  const badgeEl = document.getElementById('gridSearchResultBadge');
  const matchedItemsEl = document.getElementById('gridSearchMatchedItems');
  const listEl = document.getElementById('gridSearchResultList');
  const clearBtn = document.getElementById('clearGridSearchBtn');
  if (!box || !listEl) return;
  const q = query.trim().toLowerCase();
  if (!q) {
    box.classList.add('hidden');
    clearBtn?.classList.add('hidden');
    if (matchedItemsEl) { matchedItemsEl.classList.add('hidden'); matchedItemsEl.innerHTML = ''; }
    listEl.innerHTML = '';
    return;
  }
  clearBtn?.classList.remove('hidden');
  box.classList.remove('hidden');
  listEl.innerHTML = '';

  const matchedItems = [], dayGroups = {};
  yearGridItems.forEach(item => {
    const titleMatch = (item.title || '').toLowerCase().includes(q);
    const itemNoteMatch = (item.note || '').toLowerCase().includes(q);
    const matchedOptions = (item.options || []).filter(o => (o.label || '').toLowerCase().includes(q));
    if (titleMatch || itemNoteMatch || matchedOptions.length > 0) {
      matchedItems.push({ item, matchedOption: (!titleMatch && matchedOptions.length === 1) ? matchedOptions[0] : null });
    }
    const optMap = new Map((item.options || []).map(o => [o.id, o]));
    const dateKeys = new Set([...Object.keys(item.records || {}), ...Object.keys(item.notes || {})]);
    dateKeys.forEach(dateStr => {
      const optId = item.records ? item.records[dateStr] : null;
      const opt = optId ? optMap.get(optId) : null;
      const noteText = (item.notes && item.notes[dateStr]) ? item.notes[dateStr] : '';
      if (!opt && !noteText) return;
      if (titleMatch || itemNoteMatch || Boolean(opt && (opt.label || '').toLowerCase().includes(q)) || noteText.toLowerCase().includes(q)) {
        if (!dayGroups[dateStr]) dayGroups[dateStr] = [];
        dayGroups[dateStr].push({ itemId: item.id, itemTitle: item.title, opt, noteText, dateStr });
      }
    });
  });

  if (matchedItemsEl) {
    if (matchedItems.length > 0) {
      matchedItemsEl.classList.remove('hidden');
      matchedItemsEl.innerHTML = matchedItems.map(({ item, matchedOption }) => {
        const hlArg = matchedOption ? `'${escapeInlineArg(matchedOption.id)}'` : 'null';
        const optChip = matchedOption ? `<span class="w-1.5 h-1.5 rounded-full" style="background-color:${matchedOption.color};"></span><span class="text-[10px] text-neutral-500">${escapeHTML(matchedOption.label)}</span>` : '';
        return `<button type="button" onclick="jumpToYearGridAnnual('${escapeInlineArg(item.id)}', ${hlArg})" class="px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-700 text-[11px] font-bold inline-flex items-center gap-1 hover:border-blue-400"><i class="ph ph-squares-four text-xs text-blue-600"></i><span>${escapeHTML(item.title)}</span>${optChip}</button>`;
      }).join('');
    } else { matchedItemsEl.classList.add('hidden'); matchedItemsEl.innerHTML = ''; }
  }

  const sortedDateKeys = Object.keys(dayGroups).sort((a, b) => b.localeCompare(a));
  if (titleEl) titleEl.innerText = `「${query.trim()}」相關日子`;
  if (badgeEl) badgeEl.innerText = `${sortedDateKeys.length} 天`;
  if (sortedDateKeys.length === 0) {
    listEl.innerHTML = `<div class="py-4 text-center text-xs text-neutral-400">${matchedItems.length > 0 ? '符合的項目尚無相關日期紀錄' : '找不到相符的項目或紀錄'}</div>`;
    return;
  }

  sortedDateKeys.slice(0, 60).forEach(dateStr => {
    const records = dayGroups[dateStr];
    const dayCard = document.createElement('div');
    dayCard.className = 'p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 space-y-1.5';
    dayCard.innerHTML = `<div class="flex items-center justify-between text-[11px] font-bold text-blue-600 dark:text-blue-400 pb-0.5"><span class="font-mono">${escapeHTML(formatYearGridDateLabel(dateStr))}</span><span class="font-mono text-[10px] text-neutral-400">${records.length} 筆</span></div>
      <div class="space-y-1.5">${records.map(rec => {
        const pillHTML = rec.opt ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap" style="background-color:${rec.opt.color}; color:${getContrastTextColor(rec.opt.color)};">${escapeHTML(rec.opt.label)}</span>` : '<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-400">未記錄</span>';
        return `<div onclick="openYearGridDayModal('${escapeInlineArg(rec.itemId)}', '${escapeInlineArg(rec.dateStr)}')" class="pt-1.5 first:pt-0 border-t first:border-t-0 border-neutral-100 dark:border-neutral-800/80 cursor-pointer hover:opacity-80 space-y-0.5">
          <div class="flex items-center justify-between gap-2 text-xs"><span class="font-bold truncate">${escapeHTML(rec.itemTitle)}</span>${pillHTML}</div>
          ${rec.noteText ? `<p class="text-[11px] text-neutral-500 whitespace-pre-line break-words leading-snug">${linkifyText(rec.noteText)}</p>` : ''}
        </div>`;
      }).join('')}</div>`;
    listEl.appendChild(dayCard);
  });
}

function renderYearGridView() {
  const todayStr = getLocalDateYMD(new Date());
  if (!gridSelectedDate) gridSelectedDate = todayStr;
  if (!gridAnnualWeekAnchor) gridAnnualWeekAnchor = todayStr;
  if (!gridAnnualItemId && yearGridItems.length > 0) gridAnnualItemId = yearGridItems[0].id;
  renderYearGridSearchResults(document.getElementById('gridSearchInput')?.value || '');
  if (gridSubTab === 'daily') renderYearGridDailyView();
  else renderYearGridAnnualView();
}

function renderYearGridDailyView() {
  const todayStr = getLocalDateYMD(new Date());
  if (!gridSelectedDate) gridSelectedDate = todayStr;
  const dateLabelEl = document.getElementById('gridDailyDateLabel');
  const todayBtn = document.getElementById('gridDailyTodayBtn');
  const picker = document.getElementById('gridDailyDatePicker');
  const countBadge = document.getElementById('gridItemCountBadge');
  const listEl = document.getElementById('gridDailyList');
  if (dateLabelEl) dateLabelEl.innerText = formatYearGridDateLabel(gridSelectedDate);
  todayBtn?.classList.toggle('hidden', gridSelectedDate === todayStr);
  if (picker) picker.value = gridSelectedDate;
  if (countBadge) countBadge.innerText = String(yearGridItems.length);
  if (!listEl) return;

  listEl.innerHTML = '';
  if (yearGridItems.length === 0) {
    listEl.innerHTML = `<button type="button" onclick="openYearGridItemModal()" class="w-full py-10 px-4 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 text-center space-y-1 hover:border-neutral-300 transition"><div class="inline-flex p-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 mb-1"><i class="ph ph-squares-four text-xl"></i></div><p class="text-xs font-medium text-neutral-500">尚未建立任何格子項目</p></button>`;
    return;
  }

  const sqBtnCls = 'w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition flex items-center justify-center leading-none flex-shrink-0 active:scale-90';
  yearGridItems.forEach(item => {
    const selectedOptId = (item.records && item.records[gridSelectedDate]) || null;
    const selectedOpt = selectedOptId ? item.options.find(o => o.id === selectedOptId) : null;
    const dayNote = (item.notes && item.notes[gridSelectedDate]) || '';
    const isEditingNote = ygEditingNoteItemId === item.id;
    const card = document.createElement('div');
    card.className = 'p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 space-y-2.5';
    const statusBadge = selectedOpt ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap" style="background-color:${selectedOpt.color}; color:${getContrastTextColor(selectedOpt.color)};">${escapeHTML(selectedOpt.label)}</span>` : '<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-neutral-200/70 dark:bg-neutral-800 text-neutral-400 whitespace-nowrap">未記錄</span>';
    const optionsHTML = item.options.length > 0
      ? item.options.map(opt => selectedOptId === opt.id
          ? `<button type="button" onclick="toggleGridDailyRecord('${item.id}', '${opt.id}')" style="background-color:${opt.color}; color:${getContrastTextColor(opt.color)}; border-color:${opt.color};" class="px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 shadow-xs active:scale-95 transition"><i class="ph-bold ph-check text-[11px]"></i><span>${escapeHTML(opt.label)}</span></button>`
          : `<button type="button" onclick="toggleGridDailyRecord('${item.id}', '${opt.id}')" class="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/80 hover:border-neutral-400 text-xs font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 active:scale-95 transition"><span class="w-2.5 h-2.5 rounded-full" style="background-color:${opt.color};"></span><span>${escapeHTML(opt.label)}</span></button>`
        ).join('')
      : '<span class="text-[11px] text-neutral-400">尚未設定選項，請點右側編輯加入</span>';
    const dailyNoteSectionHTML = isEditingNote
      ? `<div class="pt-1.5 space-y-1.5"><textarea id="yg-daily-note-input-${item.id}" rows="2" placeholder="輸入當日備註..." oninput="autoResizeTextarea(this)" class="w-full bg-white dark:bg-neutral-900 text-[11px] px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 focus:outline-none resize-none leading-relaxed">${escapeHTML(dayNote)}</textarea>
          <div class="flex items-center justify-between gap-1.5">${dayNote ? `<button type="button" onclick="clearGridDailyNote('${item.id}')" class="text-[11px] text-red-500 hover:underline px-1">清除</button>` : '<span></span>'}<div class="flex items-center gap-1.5"><button type="button" onclick="cancelGridDailyNote()" class="px-2.5 py-1 rounded-lg bg-neutral-200 dark:bg-neutral-700 text-[11px] font-semibold">取消</button><button type="button" onclick="saveGridDailyNote('${item.id}')" class="px-2.5 py-1 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-[11px] font-bold">儲存</button></div></div></div>`
      : `<div onclick="toggleGridDailyNoteEditor('${item.id}')" class="text-[11px] ${dayNote ? 'text-neutral-500 dark:text-neutral-400' : 'text-neutral-400/70'} whitespace-pre-line break-words leading-snug cursor-pointer hover:text-neutral-700 pt-0.5 select-text">${dayNote ? linkifyText(dayNote) : '點擊新增備註...'}</div>`;

    card.innerHTML = `<div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0 flex-1"><span class="text-xs font-bold truncate">${escapeHTML(item.title)}</span>${statusBadge}</div>
        <div class="flex items-center gap-1 flex-shrink-0">
          <button type="button" onclick="jumpToYearGridAnnual('${item.id}')" class="${sqBtnCls}" title="檢視格子"><i class="ph ph-squares-four text-xs leading-none"></i></button>
          <button type="button" onclick="openYearGridItemModal('${item.id}')" class="${sqBtnCls}" title="編輯項目"><i class="ph ph-pencil-simple text-xs leading-none"></i></button>
          <button type="button" onclick="requestDeleteYearGridItem('${item.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 text-neutral-500 hover:text-red-500 transition flex items-center justify-center leading-none flex-shrink-0 active:scale-90" title="刪除項目"><i class="ph ph-trash text-xs leading-none"></i></button>
        </div>
      </div><div class="flex flex-wrap gap-1.5">${optionsHTML}</div>${dailyNoteSectionHTML}`;
    listEl.appendChild(card);
  });
}

function renderYearGridAnnualView() {
  const modeWeekBtn = document.getElementById('gridViewModeWeek');
  const modeMonthBtn = document.getElementById('gridViewModeMonth');
  const modeYearBtn = document.getElementById('gridViewModeYear');
  const activeModeCls = 'py-1 rounded-lg text-center transition bg-white dark:bg-white text-neutral-950 dark:text-neutral-950 shadow-sm font-bold';
  const inactiveModeCls = 'py-1 rounded-lg text-center transition text-neutral-500 dark:text-neutral-400';
  if (modeWeekBtn) modeWeekBtn.className = gridAnnualMode === 'week' ? activeModeCls : inactiveModeCls;
  if (modeMonthBtn) modeMonthBtn.className = gridAnnualMode === 'month' ? activeModeCls : inactiveModeCls;
  if (modeYearBtn) modeYearBtn.className = gridAnnualMode === 'year' ? activeModeCls : inactiveModeCls;

  const periodLabelBtn = document.getElementById('gridAnnualYearLabelBtn');
  const itemLabel = document.getElementById('gridAnnualItemLabel');
  const itemIndexBadge = document.getElementById('gridAnnualItemIndexBadge');
  const prevItemBtn = document.getElementById('gridAnnualPrevItemBtn');
  const nextItemBtn = document.getElementById('gridAnnualNextItemBtn');
  const matrixEl = document.getElementById('gridAnnualMatrix');
  const legendEl = document.getElementById('gridAnnualLegend');
  if (!matrixEl || !legendEl) return;

  const now = new Date(), todayStr = getLocalDateYMD(now);
  if (!gridAnnualWeekAnchor) gridAnnualWeekAnchor = todayStr;
  let periodLabelText = '', isCurrentPeriod = true, legendTitle = '', weekStartDate = null;

  if (gridAnnualMode === 'year') {
    periodLabelText = `${gridAnnualYear} 年`; isCurrentPeriod = gridAnnualYear === now.getFullYear(); legendTitle = `${gridAnnualYear} 年度累計`;
  } else if (gridAnnualMode === 'month') {
    periodLabelText = `${gridAnnualYear} 年 ${gridAnnualMonth + 1} 月`; isCurrentPeriod = gridAnnualYear === now.getFullYear() && gridAnnualMonth === now.getMonth(); legendTitle = `${gridAnnualYear} 年 ${gridAnnualMonth + 1} 月累計`;
  } else {
    weekStartDate = getWeekStartMonday(gridAnnualWeekAnchor);
    const weekEndDate = new Date(weekStartDate); weekEndDate.setDate(weekStartDate.getDate() + 6);
    const weekLabel = `W${String(getISOWeekNumber(weekStartDate)).padStart(2, '0')}`;
    periodLabelText = weekLabel;
    isCurrentPeriod = todayStr >= getLocalDateYMD(weekStartDate) && todayStr <= getLocalDateYMD(weekEndDate);
    legendTitle = isCurrentPeriod ? `本週累計 (${weekLabel})` : `${weekLabel} 累計`;
  }

  if (periodLabelBtn) {
    periodLabelBtn.innerText = periodLabelText;
    periodLabelBtn.className = !isCurrentPeriod ? 'flex-1 min-w-0 truncate text-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 transition' : 'flex-1 min-w-0 truncate text-center text-xs font-mono font-bold text-neutral-900 dark:text-neutral-100 hover:text-blue-600 transition';
  }

  if (yearGridItems.length === 0) {
    if (itemLabel) itemLabel.innerText = '尚未建立項目';
    if (itemIndexBadge) itemIndexBadge.innerText = '';
    if (prevItemBtn) prevItemBtn.disabled = true;
    if (nextItemBtn) nextItemBtn.disabled = true;
    matrixEl.innerHTML = `<div class="py-10 text-center space-y-1"><p class="text-xs text-neutral-400">尚無可檢視的格子項目</p><button type="button" onclick="switchGridSubTab('daily'); openYearGridItemModal();" class="mt-2 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold">新增第一個項目</button></div>`;
    legendEl.innerHTML = '';
    return;
  }

  let activeIdx = yearGridItems.findIndex(i => i.id === gridAnnualItemId);
  if (activeIdx === -1) { activeIdx = 0; gridAnnualItemId = yearGridItems[0].id; }
  const item = yearGridItems[activeIdx];
  if (itemLabel) itemLabel.innerText = item.title;
  if (itemIndexBadge) itemIndexBadge.innerText = yearGridItems.length > 1 ? `(${activeIdx + 1}/${yearGridItems.length})` : '';
  const disableNav = yearGridItems.length <= 1;
  if (prevItemBtn) { prevItemBtn.disabled = disableNav; prevItemBtn.classList.toggle('opacity-40', disableNav); }
  if (nextItemBtn) { nextItemBtn.disabled = disableNav; nextItemBtn.classList.toggle('opacity-40', disableNav); }

  const optMap = new Map(item.options.map(o => [o.id, o]));
  const notesMap = (item.notes && typeof item.notes === 'object') ? item.notes : {};
  const counts = {}; item.options.forEach(o => { counts[o.id] = 0; });
  let recordedTotal = 0, totalDaysInPeriod = 0, noteDaysCount = 0;

  if (gridAnnualMode === 'year') {
    const year = gridAnnualYear;
    const daysInMonths = Array.from({ length: 12 }, (_, m) => new Date(year, m + 1, 0).getDate());
    totalDaysInPeriod = daysInMonths.reduce((a, b) => a + b, 0);
    let html = '<div class="yg-matrix"><div class="h-4"></div>';
    for (let m = 1; m <= 12; m++) html += `<div class="h-4 flex items-center justify-center text-[9px] font-mono font-bold text-neutral-400">${m}</div>`;
    for (let day = 1; day <= 31; day++) {
      html += `<div class="h-3.5 flex items-center justify-end pr-0.5 text-[8px] font-mono text-neutral-400 leading-none">${day}</div>`;
      for (let m = 0; m < 12; m++) {
        if (day > daysInMonths[m]) { html += '<div class="h-3.5"></div>'; continue; }
        const dateStr = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const optId = item.records && item.records[dateStr], opt = optId ? optMap.get(optId) : null, noteText = notesMap[dateStr] || '';
        if (opt) { counts[opt.id] = (counts[opt.id] || 0) + 1; recordedTotal++; }
        if (noteText) noteDaysCount++;
        const isDimmed = gridAnnualHighlightOptId !== null && (gridAnnualHighlightOptId === '__EMPTY__' ? Boolean(opt) : optId !== gridAnnualHighlightOptId);
        const noteDot = noteText ? `<span class="absolute top-[1px] right-[1px] w-[3px] h-[3px] rounded-full pointer-events-none" style="background-color:${opt ? getContrastTextColor(opt.color) : '#737373'};"></span>` : '';
        html += `<button type="button" onclick="openYearGridDayModal('${item.id}', '${dateStr}')" ${opt ? `style="background-color:${opt.color};"` : ''} class="relative w-full h-3.5 rounded-[3px] transition active:scale-90 ${opt ? '' : 'bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200/70 dark:border-neutral-700/60'} ${dateStr === todayStr ? 'ring-1 ring-neutral-950 dark:ring-white z-10' : ''} ${isDimmed ? 'yg-cell-dimmed' : ''}">${noteDot}</button>`;
      }
    }
    matrixEl.innerHTML = html + '</div>';
  } else if (gridAnnualMode === 'month') {
    const year = gridAnnualYear, month = gridAnnualMonth;
    const firstDayOfWeek = new Date(year, month, 1).getDay(), daysInMonth = new Date(year, month + 1, 0).getDate();
    totalDaysInPeriod = daysInMonth;
    let cellsHTML = '<div class="h-11"></div>'.repeat(firstDayOfWeek);
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const optId = item.records && item.records[dateStr], opt = optId ? optMap.get(optId) : null, noteText = notesMap[dateStr] || '';
      if (opt) { counts[opt.id] = (counts[opt.id] || 0) + 1; recordedTotal++; }
      if (noteText) noteDaysCount++;
      const isDimmed = gridAnnualHighlightOptId !== null && (gridAnnualHighlightOptId === '__EMPTY__' ? Boolean(opt) : optId !== gridAnnualHighlightOptId);
      const textColor = opt ? getContrastTextColor(opt.color) : '';
      const noteDot = noteText ? `<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full pointer-events-none" style="background-color:${opt ? textColor : '#737373'};"></span>` : '';
      cellsHTML += `<button type="button" onclick="openYearGridDayModal('${item.id}', '${dateStr}')" ${opt ? `style="background-color:${opt.color}; color:${textColor};"` : ''} class="relative h-11 rounded-xl flex items-center justify-center transition active:scale-95 ${opt ? 'shadow-xs' : 'bg-neutral-100 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/60 text-neutral-500'} ${dateStr === todayStr ? 'ring-2 ring-neutral-950 dark:ring-white z-10' : ''} ${isDimmed ? 'yg-cell-dimmed' : ''}">${noteDot}<span class="text-xs font-mono font-bold">${day}</span></button>`;
    }
    matrixEl.innerHTML = `<div class="grid grid-cols-7 gap-1 text-center text-[10px] text-neutral-400 font-bold pb-1">${['日', '一', '二', '三', '四', '五', '六'].map(w => `<div>${w}</div>`).join('')}</div><div class="grid grid-cols-7 gap-1 select-none">${cellsHTML}</div>`;
  } else {
    totalDaysInPeriod = 7;
    const weekLabels = ['一', '二', '三', '四', '五', '六', '日'];
    let stripHTML = '', rowsHTML = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStartDate); d.setDate(weekStartDate.getDate() + i);
      const dateStr = getLocalDateYMD(d);
      const optId = item.records && item.records[dateStr], opt = optId ? optMap.get(optId) : null, noteText = notesMap[dateStr] || '';
      if (opt) { counts[opt.id] = (counts[opt.id] || 0) + 1; recordedTotal++; }
      if (noteText) noteDaysCount++;
      const isToday = dateStr === todayStr;
      const isDimmed = gridAnnualHighlightOptId !== null && (gridAnnualHighlightOptId === '__EMPTY__' ? Boolean(opt) : optId !== gridAnnualHighlightOptId);
      const textColor = opt ? getContrastTextColor(opt.color) : '';
      const noteDot = noteText ? `<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full pointer-events-none" style="background-color:${opt ? textColor : '#737373'};"></span>` : '';
      stripHTML += `<div class="flex flex-col items-center gap-1"><span class="text-[10px] font-bold ${isToday ? 'text-blue-600' : 'text-neutral-400'}">${weekLabels[i]}</span><button type="button" onclick="openYearGridDayModal('${item.id}', '${dateStr}')" ${opt ? `style="background-color:${opt.color}; color:${textColor};"` : ''} class="relative w-full h-10 rounded-xl flex items-center justify-center transition active:scale-95 ${opt ? 'shadow-xs' : 'bg-neutral-100 dark:bg-neutral-800/70 border border-neutral-200/70 text-neutral-500'} ${isToday ? 'ring-2 ring-neutral-950 dark:ring-white z-10' : ''} ${isDimmed ? 'yg-cell-dimmed' : ''}">${noteDot}<span class="text-xs font-mono font-bold">${d.getDate()}</span></button></div>`;
      const pillHTML = opt ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md" style="background-color:${opt.color}; color:${textColor};">${escapeHTML(opt.label)}</span>` : '<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-400">未記錄</span>';
      rowsHTML += `<button type="button" onclick="openYearGridDayModal('${item.id}', '${dateStr}')" class="w-full p-2 rounded-xl bg-white dark:bg-neutral-800/70 border ${isToday ? 'border-blue-300' : 'border-neutral-200/70 dark:border-neutral-700/70'} text-left space-y-1 ${isDimmed ? 'yg-cell-dimmed' : ''}"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-1.5"><span class="text-xs font-mono font-bold ${isToday ? 'text-blue-600' : ''}">${d.getMonth() + 1}/${d.getDate()}</span><span class="text-[10px] text-neutral-400">週${weekLabels[i]}</span></div>${pillHTML}</div>${noteText ? `<p class="text-[11px] text-neutral-500 line-clamp-2 break-words">${escapeHTML(noteText)}</p>` : ''}</button>`;
    }
    matrixEl.innerHTML = `<div class="space-y-2.5"><div class="grid grid-cols-7 gap-1.5 select-none">${stripHTML}</div><div class="space-y-1.5 pt-2 border-t border-neutral-200/60 dark:border-neutral-800/80">${rowsHTML}</div></div>`;
  }

  const unrecordedCount = Math.max(0, totalDaysInPeriod - recordedTotal);
  const optionLegendsHTML = item.options.map(opt => {
    const cnt = counts[opt.id] || 0, pct = recordedTotal > 0 ? Math.round((cnt / recordedTotal) * 100) : 0;
    const isActive = gridAnnualHighlightOptId === opt.id;
    return `<button type="button" onclick="toggleYearGridLegendHighlight('${opt.id}')" class="px-2 py-1 rounded-xl border text-[11px] inline-flex items-center gap-1.5 transition ${isActive ? 'bg-neutral-200/90 dark:bg-neutral-700 border-neutral-400 font-bold' : 'bg-white dark:bg-neutral-800/80 border-neutral-200/80 dark:border-neutral-700/80'}"><span class="w-2.5 h-2.5 rounded-[3px]" style="background-color:${opt.color};"></span><span class="font-semibold">${escapeHTML(opt.label)}</span><span class="font-mono font-bold">${cnt}</span>${recordedTotal > 0 ? `<span class="font-mono text-[10px] text-neutral-400">(${pct}%)</span>` : ''}</button>`;
  }).join('');
  const unrecordedPill = `<button type="button" onclick="toggleYearGridLegendHighlight('__EMPTY__')" class="px-2 py-1 rounded-xl border text-[11px] inline-flex items-center gap-1.5 transition ${gridAnnualHighlightOptId === '__EMPTY__' ? 'bg-neutral-200/90 dark:bg-neutral-700 border-neutral-400 font-bold' : 'bg-white dark:bg-neutral-800/80 border-neutral-200/80 dark:border-neutral-700/80'}"><span class="w-2.5 h-2.5 rounded-[3px] bg-neutral-100 dark:bg-neutral-800 border border-neutral-300"></span><span class="text-neutral-500">未記錄</span><span class="font-mono font-bold">${unrecordedCount}</span></button>`;
  legendEl.innerHTML = `<div class="flex items-center justify-between text-[11px]"><span class="font-bold text-neutral-600 dark:text-neutral-300">${legendTitle}</span><span class="font-mono text-neutral-400">已記錄 <strong class="text-neutral-900 dark:text-neutral-100">${recordedTotal}</strong> / ${totalDaysInPeriod} 天${noteDaysCount > 0 ? ` · 筆記 ${noteDaysCount}` : ''}</span></div><div class="flex flex-wrap gap-1.5">${optionLegendsHTML}${unrecordedPill}</div>`;
}

function openYearGridItemModal(itemId = null) {
  const existing = itemId ? yearGridItems.find(i => i.id === itemId) : null;
  ygModalState = { id: existing ? existing.id : null, options: existing ? existing.options.map(o => ({ ...o })) : [], openColorOptionId: null };
  document.getElementById('ygItemModalTitle').innerText = existing ? '編輯記錄項目' : '新增記錄項目';
  document.getElementById('ygItemTitleInput').value = existing ? existing.title : '';
  const noteInp = document.getElementById('ygItemNoteInput');
  if (noteInp) { noteInp.value = existing ? (existing.note || '') : ''; noteInp.style.height = 'auto'; }
  document.getElementById('ygNewOptionInput').value = '';
  document.getElementById('ygItemDeleteBtn')?.classList.toggle('hidden', !existing);
  renderYGOptionDraftList();
  document.getElementById('yearGridItemModal')?.classList.remove('hidden');
  if (noteInp) autoResizeTextarea(noteInp);
  setTimeout(() => document.getElementById('ygItemTitleInput')?.focus(), 50);
}

function closeYearGridItemModal() {
  ygModalState = { id: null, options: [], openColorOptionId: null };
  document.getElementById('yearGridItemModal')?.classList.add('hidden');
}

function addOptionToYGModal() {
  const input = document.getElementById('ygNewOptionInput'), label = input ? input.value.trim() : '';
  if (!label) { showToast('請輸入選項名稱', 'ph-warning'); input?.focus(); return; }
  if (ygModalState.options.some(o => o.label === label)) { showToast('此選項名稱已存在', 'ph-warning'); return; }
  ygModalState.options.push({ id: 'ygo-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), label, color: getNextYearGridOptionColor(ygModalState.options) });
  if (input) { input.value = ''; input.focus(); }
  renderYGOptionDraftList();
}

function toggleYGOptionColorPicker(optionId) {
  ygModalState.openColorOptionId = (ygModalState.openColorOptionId === optionId) ? null : optionId;
  renderYGOptionDraftList();
}

function setYGOptionColor(optionId, hex) {
  const opt = ygModalState.options.find(o => o.id === optionId);
  if (!opt || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
  opt.color = hex.toUpperCase();
  renderYGOptionDraftList();
}

function updateYGOptionLabel(optionId, nextLabel) {
  const opt = ygModalState.options.find(o => o.id === optionId);
  if (opt) opt.label = nextLabel;
}

function removeYGOptionFromModal(optionId) {
  ygModalState.options = ygModalState.options.filter(o => o.id !== optionId);
  if (ygModalState.openColorOptionId === optionId) ygModalState.openColorOptionId = null;
  renderYGOptionDraftList();
}

function renderYGOptionDraftList() {
  const listEl = document.getElementById('ygOptionsDraftList');
  if (!listEl) return;
  listEl.innerHTML = '';
  if (ygModalState.options.length === 0) return;
  const allSwatches = [...YEAR_GRID_DEFAULT_COLORS, ...customColors.filter(c => !YEAR_GRID_DEFAULT_COLORS.some(d => d.toLowerCase() === c.toLowerCase()))];
  ygModalState.options.forEach(opt => {
    const isPickerOpen = ygModalState.openColorOptionId === opt.id;
    const wrap = document.createElement('div');
    wrap.className = 'p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/80 dark:border-neutral-700/80 space-y-2';
    const swatchPanelHTML = isPickerOpen
      ? `<div class="flex items-center gap-1.5 flex-wrap pt-1 border-t border-neutral-200/70 dark:border-neutral-700/70">${allSwatches.map(hex => {
          const sel = (opt.color || '').toLowerCase() === hex.toLowerCase();
          return `<button type="button" onclick="setYGOptionColor('${opt.id}', '${hex}')" style="background-color:${hex};" class="w-5 h-5 rounded-full flex items-center justify-center ${sel ? 'ring-2 ring-offset-2 ring-neutral-900 dark:ring-white scale-110' : 'hover:scale-105'}">${sel ? `<i class="ph ph-check text-[10px]" style="color:${getContrastTextColor(hex)}"></i>` : ''}</button>`;
        }).join('')}<label class="relative w-5 h-5 rounded-full overflow-hidden border border-neutral-300 shrink-0 cursor-pointer"><input type="color" value="${escapeHTML(opt.color)}" oninput="setYGOptionColor('${opt.id}', this.value)" class="absolute -inset-2 w-9 h-9 cursor-pointer border-0 p-0" /></label></div>`
      : '';
    wrap.innerHTML = `<div class="flex items-center gap-2"><button type="button" onclick="toggleYGOptionColorPicker('${opt.id}')" style="background-color:${opt.color};" class="w-6 h-6 rounded-full border border-black/10 shrink-0 active:scale-90 transition" title="更改顏色"></button><input type="text" value="${escapeHTML(opt.label)}" oninput="updateYGOptionLabel('${opt.id}', this.value)" class="flex-1 min-w-0 bg-white dark:bg-neutral-900 text-xs px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700" /><button type="button" onclick="removeYGOptionFromModal('${opt.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-400 hover:text-red-500 flex items-center justify-center shrink-0"><i class="ph ph-trash text-xs"></i></button></div>${swatchPanelHTML}`;
    listEl.appendChild(wrap);
  });
}

async function submitYearGridItemModal() {
  const titleInput = document.getElementById('ygItemTitleInput'), title = titleInput ? titleInput.value.trim() : '';
  if (!title) { showToast('請輸入項目名稱', 'ph-warning'); titleInput?.focus(); return; }
  const note = (document.getElementById('ygItemNoteInput')?.value || '').trim();
  const pendingOptText = (document.getElementById('ygNewOptionInput')?.value || '').trim();
  if (pendingOptText && !ygModalState.options.some(o => o.label === pendingOptText)) {
    ygModalState.options.push({ id: 'ygo-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), label: pendingOptText, color: getNextYearGridOptionColor(ygModalState.options) });
  }
  const cleanedOptions = ygModalState.options.map(o => ({ ...o, label: (o.label || '').trim() })).filter(o => o.label.length > 0);
  if (cleanedOptions.length === 0) { showToast('請至少新增一個選項', 'ph-warning'); document.getElementById('ygNewOptionInput')?.focus(); return; }
  if (ygModalState.id) {
    const existing = yearGridItems.find(i => i.id === ygModalState.id);
    if (existing) {
      existing.title = title; existing.note = note; existing.options = cleanedOptions;
      const validIds = new Set(cleanedOptions.map(o => o.id));
      Object.keys(existing.records || {}).forEach(dk => { if (!validIds.has(existing.records[dk])) delete existing.records[dk]; });
      if (gridAnnualHighlightOptId && gridAnnualHighlightOptId !== '__EMPTY__' && !validIds.has(gridAnnualHighlightOptId)) gridAnnualHighlightOptId = null;
    }
    await saveYearGrid(); closeYearGridItemModal(); renderYearGridView(); showToast(`已更新「${title}」`);
  } else {
    const newItem = { id: 'yg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), title, note, options: cleanedOptions, records: {}, notes: {}, sortOrder: yearGridItems.length, createdAt: Date.now() };
    yearGridItems.push(newItem); gridAnnualItemId = newItem.id;
    await saveYearGrid(); closeYearGridItemModal(); renderYearGridView(); showToast(`已新增「${title}」`);
  }
}

function requestDeleteYGItemFromModal() {
  const targetId = ygModalState.id, target = targetId ? yearGridItems.find(i => i.id === targetId) : null;
  if (!target) return;
  triggerConfirm('刪除記錄項目', `確定要刪除「${target.title}」及其所有紀錄嗎？`, async () => {
    yearGridItems = yearGridItems.filter(i => i.id !== targetId);
    if (gridAnnualItemId === targetId) { gridAnnualItemId = yearGridItems[0]?.id || null; gridAnnualHighlightOptId = null; }
    await saveYearGrid(); closeYearGridItemModal(); renderYearGridView(); showToast(`已刪除「${target.title}」`);
  });
}

function requestDeleteYearGridItem(itemId) {
  const target = yearGridItems.find(i => i.id === itemId);
  if (!target) return;
  triggerConfirm('刪除記錄項目', `確定要刪除「${target.title}」及其所有紀錄嗎？`, async () => {
    yearGridItems = yearGridItems.filter(i => i.id !== itemId);
    if (gridAnnualItemId === itemId) { gridAnnualItemId = yearGridItems[0]?.id || null; gridAnnualHighlightOptId = null; }
    await saveYearGrid(); renderYearGridView(); showToast(`已刪除「${target.title}」`);
  });
}

function openYearGridDayModal(itemId, dateStr) {
  const item = yearGridItems.find(i => i.id === itemId);
  if (!item) return;
  ygDayModalState = { itemId, dateStr };
  document.getElementById('ygDayModalTitle').innerText = item.title;
  document.getElementById('ygDayModalDate').innerText = formatYearGridDateLabel(dateStr);
  const itemNoteEl = document.getElementById('ygDayModalItemNote');
  if (itemNoteEl) { itemNoteEl.innerText = item.note || ''; itemNoteEl.classList.toggle('hidden', !item.note); }
  const noteInput = document.getElementById('ygDayModalNoteInput');
  if (noteInput) { noteInput.value = (item.notes && item.notes[dateStr]) || ''; noteInput.style.height = 'auto'; }
  const historyBtn = document.getElementById('ygDayModalHistoryBtn'), historyLabel = document.getElementById('ygDayModalHistoryBtnLabel');
  const actCount = countActivityRecordsOnDate(dateStr);
  if (historyBtn && historyLabel) {
    if (actCount > 0) {
      historyLabel.innerText = `查看當日歷史明細 (${actCount} 筆)`;
      historyBtn.className = 'w-full py-2 px-3 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center gap-1.5';
    } else {
      historyLabel.innerText = '當日無歷史明細紀錄';
      historyBtn.className = 'w-full py-2 px-3 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-neutral-50 dark:bg-neutral-800/50 text-neutral-400 text-xs font-semibold flex items-center justify-center gap-1.5';
    }
  }
  renderYearGridDayModalOptions();
  document.getElementById('yearGridDayModal')?.classList.remove('hidden');
  if (noteInput) autoResizeTextarea(noteInput);
}

async function persistDayModalNote() {
  const item = yearGridItems.find(i => i.id === ygDayModalState.itemId), dateStr = ygDayModalState.dateStr;
  if (!item || !dateStr) return;
  if (!item.notes || typeof item.notes !== 'object') item.notes = {};
  const nextText = (document.getElementById('ygDayModalNoteInput')?.value || '').trim();
  if (nextText === (item.notes[dateStr] || '')) return;
  if (nextText) item.notes[dateStr] = nextText; else delete item.notes[dateStr];
  await saveYearGrid();
}

async function saveAndCloseYearGridDayModal() { await persistDayModalNote(); closeYearGridDayModal(); renderYearGridView(); }

function renderYearGridDayModalOptions() {
  const container = document.getElementById('ygDayModalOptions');
  const item = yearGridItems.find(i => i.id === ygDayModalState.itemId);
  if (!container || !item) return;
  const currentOptId = (item.records && item.records[ygDayModalState.dateStr]) || null;
  container.innerHTML = item.options.map(opt => currentOptId === opt.id
    ? `<button type="button" onclick="setYearGridDayOption('${opt.id}')" style="background-color:${opt.color}; color:${getContrastTextColor(opt.color)}; border-color:${opt.color};" class="px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 shadow-xs active:scale-95 transition"><i class="ph-bold ph-check text-[11px]"></i><span>${escapeHTML(opt.label)}</span></button>`
    : `<button type="button" onclick="setYearGridDayOption('${opt.id}')" class="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition"><span class="w-2.5 h-2.5 rounded-full" style="background-color:${opt.color};"></span><span>${escapeHTML(opt.label)}</span></button>`
  ).join('');
}

async function setYearGridDayOption(optionId) {
  const item = yearGridItems.find(i => i.id === ygDayModalState.itemId);
  if (!item || !ygDayModalState.dateStr) return;
  if (!item.records || typeof item.records !== 'object') item.records = {};
  if (item.records[ygDayModalState.dateStr] === optionId) delete item.records[ygDayModalState.dateStr];
  else item.records[ygDayModalState.dateStr] = optionId;
  await saveYearGrid();
  renderYearGridDayModalOptions();
  renderYearGridView();
}

async function jumpToDailyFromDayModal() {
  await persistDayModalNote();
  const targetDate = ygDayModalState.dateStr;
  closeYearGridDayModal();
  if (targetDate) gridSelectedDate = targetDate;
  switchGridSubTab('daily');
}

async function jumpToHistoryFromDayModal() {
  await persistDayModalNote();
  const targetDate = ygDayModalState.dateStr;
  if (!targetDate) return;
  if (countActivityRecordsOnDate(targetDate) === 0) { showToast(`${targetDate.replace(/-/g, '/')} 尚無歷史明細紀錄`, 'ph-magnifying-glass'); return; }
  closeYearGridDayModal();
  historyLogEnsureDateKey = targetDate.replace(/-/g, '/');
  if (!isHistoryLogExpanded) {
    isHistoryLogExpanded = true;
    document.getElementById('reportHistoryLogContainer')?.classList.remove('hidden');
    const caret = document.getElementById('historyLogCaret');
    if (caret) caret.className = 'ph ph-caret-up text-neutral-400 transition-transform duration-200 text-sm';
  }
  const picker = document.getElementById('historyJumpDatePicker');
  if (picker) picker.value = targetDate;
  switchView('report');
  setTimeout(() => jumpToHistoryDate(targetDate), 120);
}
