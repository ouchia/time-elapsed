// --- Report & Year Grid ---
function calculateAverageCycleDays(activity) {
  if (!activity.history || activity.history.length < 2) return null;
  const sorted = [...activity.history].sort((a, b) => b.timestamp - a.timestamp);
  let totalDiff = 0;
  for (let i = 0; i < sorted.length - 1; i++) totalDiff += (sorted[i].timestamp - sorted[i + 1].timestamp);
  return ((totalDiff / (sorted.length - 1)) / (1000 * 60 * 60 * 24)).toFixed(1);
}

function calculateRegularityScore(activity) {
  if (!activity.history || activity.history.length < 2) return null;
  const sorted = [...activity.history].sort((a, b) => b.timestamp - a.timestamp);
  const intervals = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    intervals.push((sorted[i].timestamp - sorted[i + 1].timestamp) / (1000 * 60 * 60 * 24));
  }
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  if (intervals.length === 1) return { avg: avg.toFixed(1), score: 85, stdDev: 0 };
  const variance = intervals.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);
  const cv = avg > 0 ? (stdDev / avg) : 0;
  return {
    avg: avg.toFixed(1),
    score: Math.max(10, Math.min(100, Math.round(100 - (cv * 60)))),
    stdDev: stdDev.toFixed(1)
  };
}

function getCustomFieldsSearchableText(activity, record) {
  if (!activity || !record || !record.customFieldValues) return '';
  const fields = getCategoryCustomFieldsForActivity(activity);
  const parts = [];
  fields.forEach(f => {
    const v = record.customFieldValues[f.id];
    if (v !== undefined && v !== '' && v !== 0) {
      if (f.type === 'currency') {
        const formatted = formatCurrencyDisplay(v);
        if (formatted) parts.push(`${f.name} ${formatted} ${formatted.replace(/,/g, '')}`);
      } else {
        parts.push(`${f.name} ${v}`);
      }
    }
  });
  return parts.join(' ').toLowerCase();
}

function countActivityRecordsOnDate(ymdStr) {
  const target = parseLocalYMD(ymdStr);
  if (!target) return 0;
  const ty = target.getFullYear(), tm = target.getMonth(), td = target.getDate();
  let count = 0;
  activities.forEach(act => {
    (act.history || []).forEach(h => {
      const d = new Date(h.timestamp);
      if (d.getFullYear() === ty && d.getMonth() === tm && d.getDate() === td) count++;
    });
  });
  return count;
}

function renderReportSearchResults(query = '') {
  const box = document.getElementById('reportSearchResultBox');
  const titleEl = document.getElementById('reportSearchResultTitle');
  const badgeEl = document.getElementById('reportSearchResultBadge');
  const listEl = document.getElementById('reportSearchResultList');
  const clearBtn = document.getElementById('clearReportSearchBtn');
  if (!box || !listEl) return;

  const q = query.trim().toLowerCase();
  if (!q) {
    box.classList.add('hidden');
    clearBtn?.classList.add('hidden');
    listEl.innerHTML = '';
    return;
  }

  clearBtn?.classList.remove('hidden');
  box.classList.remove('hidden');
  listEl.innerHTML = '';

  const dayGroups = {};
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  activities.forEach(act => {
    const nameMatch = act.name.toLowerCase().includes(q);
    const catMatch = (act.categories || []).some(c => c.toLowerCase().includes(q));
    (act.history || []).forEach(h => {
      const noteMatch = (h.note || '').toLowerCase().includes(q) || getCustomFieldsSearchableText(act, h).includes(q);
      if (nameMatch || catMatch || noteMatch) {
        const d = new Date(h.timestamp);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateKey = `${y}/${m}/${day}`;
        if (!dayGroups[dateKey]) {
          dayGroups[dateKey] = {
            dateKey, year: y, month: d.getMonth(), day: d.getDate(),
            dateLabel: `${dateKey} (週${weekdays[d.getDay()]})`,
            latestTs: h.timestamp, records: []
          };
        }
        if (h.timestamp > dayGroups[dateKey].latestTs) dayGroups[dateKey].latestTs = h.timestamp;
        dayGroups[dateKey].records.push({
          activityObj: act, recordObj: h, activityId: act.id,
          activityName: act.name, activityColor: act.color || '',
          isArchived: !!act.isArchived, timestamp: h.timestamp,
          note: h.note || '', image: h.image || ''
        });
      }
    });
  });

  const sortedDateKeys = Object.keys(dayGroups).sort((a, b) => b.localeCompare(a));
  if (titleEl) titleEl.innerText = `「${query.trim()}」相關日子`;
  if (badgeEl) badgeEl.innerText = `${sortedDateKeys.length} 天`;

  if (sortedDateKeys.length === 0) {
    listEl.innerHTML = '<div class="py-4 text-center text-xs text-neutral-400">找不到相符的執行紀錄</div>';
    return;
  }

  sortedDateKeys.forEach(dateKey => {
    const group = dayGroups[dateKey];
    group.records.sort((a, b) => a.timestamp - b.timestamp);
    const dayCard = document.createElement('div');
    dayCard.className = 'p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 space-y-1.5';
    const recordsHTML = group.records.map(rec => {
      const archivedBadge = rec.isArchived ? '<span class="text-[9px] px-1.5 py-0.2 rounded bg-neutral-100/80 dark:bg-neutral-800/50 text-neutral-400 font-medium">已封存</span>' : '';
      const dotStyle = rec.activityColor ? `style="background-color:${rec.activityColor}"` : '';
      const dotCls = rec.activityColor ? '' : 'bg-blue-600 dark:bg-blue-400';
      const cfBadges = formatCustomFieldBadgesHTML(rec.activityObj, rec.recordObj, 'pl-3 pt-0.5');
      return `<div onclick="openDateActionModal('${rec.activityId}', ${group.year}, ${group.month}, ${group.day})" class="pt-1.5 first:pt-0 border-t first:border-t-0 border-neutral-100 dark:border-neutral-800/80 cursor-pointer hover:opacity-80 transition space-y-0.5">
        <div class="flex items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-1.5 min-w-0"><span class="w-1.5 h-1.5 rounded-full ${dotCls} flex-shrink-0" ${dotStyle}></span><span class="font-bold text-neutral-900 dark:text-neutral-100 truncate">${escapeHTML(rec.activityName)}</span>${archivedBadge}</div>
          <span class="font-mono text-[11px] text-neutral-400 flex-shrink-0">${formatTimeOnly(rec.timestamp)}</span>
        </div>
        ${cfBadges}
        ${rec.note ? `<p class="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-pre-line break-words pl-3">${linkifyText(rec.note)}</p>` : ''}
        ${getRecordImageSrc(rec.image) ? `<div class="pl-3 pt-0.5" onclick="event.stopPropagation()"><img src="${getRecordImageSrc(rec.image)}" alt="縮圖" onclick="openImagePreviewModal(this.src)" class="w-10 h-10 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700 cursor-pointer shadow-xs" /></div>` : ''}
      </div>`;
    }).join('');
    dayCard.innerHTML = `<div class="flex items-center justify-between text-[11px] font-bold text-blue-600 dark:text-blue-400 pb-0.5"><span class="font-mono">${group.dateLabel}</span><span class="font-mono text-[10px] text-neutral-400">${group.records.length} 筆</span></div><div class="space-y-1.5">${recordsHTML}</div>`;
    listEl.appendChild(dayCard);
  });
}

function togglePeriodBarsAccordion() {
  isPeriodBarsExpanded = !isPeriodBarsExpanded;
  document.getElementById('periodBarsAccordionContainer')?.classList.toggle('hidden', !isPeriodBarsExpanded);
  const caret = document.getElementById('periodBarsAccordionCaret');
  if (caret) caret.className = `ph ph-caret-${isPeriodBarsExpanded ? 'up' : 'down'} text-neutral-400 transition-transform duration-200 text-sm`;
}

function clearReportCalDateDetail() {
  reportCalSelectedDate = null;
  reportCalSelectedDateKey = null;
  document.getElementById('reportCalDateDetailBox')?.classList.add('hidden');
  const listEl = document.getElementById('reportCalDateDetailList');
  if (listEl) listEl.innerHTML = '';
}

function switchReportCalendarMode(mode) {
  reportCalMode = mode;
  const catBtn = document.getElementById('calModeCategoryBtn');
  const itemBtn = document.getElementById('calModeItemBtn');
  const catTabs = document.getElementById('reportCalCategoryTabs');
  const itemBadgeBox = document.getElementById('calFocusItemBadgeContainer');
  const activeClass = 'px-2.5 py-1 rounded-md text-[11px] font-bold bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs transition';
  const inactiveClass = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition';
  if (mode === 'category') {
    if (catBtn) catBtn.className = activeClass;
    if (itemBtn) itemBtn.className = inactiveClass;
    catTabs?.classList.remove('hidden');
    itemBadgeBox?.classList.add('hidden');
  } else {
    if (itemBtn) itemBtn.className = activeClass;
    if (catBtn) catBtn.className = inactiveClass;
    catTabs?.classList.add('hidden');
    itemBadgeBox?.classList.remove('hidden');
  }
  renderReportCalendar();
  updateCalFocusItemBadge();
}

function renderReportCalCategoryTabs() {
  const container = document.getElementById('reportCalCategoryTabs');
  if (!container) return;
  container.innerHTML = '';
  const tabs = [{ id: 'ALL', label: '全部分類' }, ...categories.map(c => ({ id: c, label: c })), { id: 'UNCATEGORIZED', label: '未分類' }];
  tabs.forEach(tab => {
    const isActive = reportSelectedCalCategory === tab.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `px-2.5 py-1 rounded-lg text-xs whitespace-nowrap transition ${isActive ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold shadow-xs' : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'}`;
    btn.innerText = tab.label;
    btn.onclick = () => { reportSelectedCalCategory = tab.id; renderReportCalCategoryTabs(); renderReportCalendar(); };
    container.appendChild(btn);
  });
}

function setReportCalendarFocusItem(activityId) {
  focusedHeatmapActivityId = activityId;
  if (activityId) switchReportCalendarMode('item');
  updateCalFocusItemBadge();
  renderReportCalendar();
  renderReportView();
}

function updateCalFocusItemBadge() {
  const label = document.getElementById('calendarFocusItemLabel');
  const resetBtn = document.getElementById('resetCalendarFocusBtn');
  if (!label || !resetBtn) return;
  if (!focusedHeatmapActivityId) {
    label.innerText = '點長條圖選項目';
    resetBtn.classList.add('hidden');
  } else {
    const act = activities.find(a => a.id === focusedHeatmapActivityId);
    label.innerText = act ? act.name : '未知項目';
    resetBtn.classList.remove('hidden');
  }
}

function shiftReportCalendar(monthDelta) {
  reportCalendarState.month += monthDelta;
  if (reportCalendarState.month < 0) { reportCalendarState.month = 11; reportCalendarState.year -= 1; }
  else if (reportCalendarState.month > 11) { reportCalendarState.month = 0; reportCalendarState.year += 1; }
  renderReportCalendar();
}

function selectReportCalendarDate(year, month, day) {
  if (reportCalSelectedDate && reportCalSelectedDate.year === year && reportCalSelectedDate.month === month && reportCalSelectedDate.day === day) {
    clearReportCalDateDetail();
    renderReportCalendar();
    return;
  }
  reportCalSelectedDate = { year, month, day };
  reportCalSelectedDateKey = `${year}/${String(month + 1).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
  renderReportCalendar();
}

function updateReportCalDateDetailView(dayRecordsMap, year, month) {
  const detailBox = document.getElementById('reportCalDateDetailBox');
  const titleEl = document.getElementById('reportCalDateDetailTitle');
  const badgeEl = document.getElementById('reportCalDateDetailBadge');
  const listEl = document.getElementById('reportCalDateDetailList');
  if (!detailBox || !titleEl || !badgeEl || !listEl) return;
  if (!reportCalSelectedDate) { detailBox.classList.add('hidden'); listEl.innerHTML = ''; return; }
  const { year: sYear, month: sMonth, day: sDay } = reportCalSelectedDate;
  const dateKey = `${sYear}/${String(sMonth + 1).padStart(2, '0')}/${String(sDay).padStart(2, '0')}`;
  detailBox.classList.remove('hidden');
  titleEl.innerText = `${dateKey} 紀錄詳情`;
  const records = (sYear === year && sMonth === month) ? (dayRecordsMap[sDay] || []) : [];
  records.sort((a, b) => a.timestamp - b.timestamp);
  badgeEl.innerText = `${records.length} 筆`;
  listEl.innerHTML = '';
  if (records.length === 0) {
    listEl.innerHTML = '<div class="py-3 text-center text-xs text-neutral-400">此日於當前分類/項目下無任何紀錄</div>';
    return;
  }
  records.forEach(rec => {
    const row = document.createElement('div');
    row.className = 'py-1.5 px-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-xs space-y-1';
    const catBadge = rec.activityCategory ? `<span class="text-[10px] px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500">${escapeHTML(rec.activityCategory)}</span>` : '';
    const archivedBadge = rec.isArchived ? '<span class="text-[9px] px-1.5 py-0.2 rounded bg-neutral-100/80 dark:bg-neutral-800/50 text-neutral-400">已封存</span>' : '';
    const dotStyle = rec.activityColor ? `style="background-color:${rec.activityColor}"` : '';
    const dotCls = rec.activityColor ? '' : 'bg-blue-600 dark:bg-blue-400';
    const cfBadges = formatCustomFieldBadgesHTML(rec.activityObj, rec.recordObj, 'pl-3');
    const recImgSrc = getRecordImageSrc(rec.image);
    row.innerHTML = `<div class="flex items-center justify-between gap-1.5"><div class="flex items-center gap-1.5 min-w-0"><span class="w-1.5 h-1.5 rounded-full ${dotCls} flex-shrink-0" ${dotStyle}></span><span class="font-bold text-neutral-900 dark:text-neutral-100 truncate">${escapeHTML(rec.activityName)}</span>${catBadge}${archivedBadge}</div><span class="font-mono text-neutral-400 text-[11px] flex-shrink-0">${formatTimeOnly(rec.timestamp)}</span></div>${cfBadges}${rec.note ? `<p class="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-pre-line pl-3">${linkifyText(rec.note)}</p>` : ''}${recImgSrc ? `<div class="pl-3 pt-0.5"><img src="${recImgSrc}" alt="縮圖" onclick="openImagePreviewModal(this.src)" class="w-10 h-10 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700 cursor-pointer shadow-xs" /></div>` : ''}`;
    listEl.appendChild(row);
  });
}

function renderReportCalendar() {
  const container = document.getElementById('reportCalendarContainer');
  if (!container) return;
  const { year, month } = reportCalendarState;
  const firstDay = new Date(year, month, 1).getDay();
  const daysCount = new Date(year, month + 1, 0).getDate();

  let targetActivities = [...activities];
  if (reportCalMode === 'category') {
    if (reportSelectedCalCategory === 'UNCATEGORIZED') targetActivities = targetActivities.filter(a => !a.categories || a.categories.length === 0);
    else if (reportSelectedCalCategory !== 'ALL') targetActivities = targetActivities.filter(a => (a.categories || []).includes(reportSelectedCalCategory));
  } else if (focusedHeatmapActivityId) {
    targetActivities = targetActivities.filter(a => a.id === focusedHeatmapActivityId);
  }

  const dayRecordsMap = {};
  targetActivities.forEach(act => {
    (act.history || []).forEach(h => {
      const d = new Date(h.timestamp);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const dayNum = d.getDate();
        if (!dayRecordsMap[dayNum]) dayRecordsMap[dayNum] = [];
        dayRecordsMap[dayNum].push({
          activityObj: act, recordObj: h, activityName: act.name,
          activityCategory: (act.categories && act.categories.length > 0) ? act.categories[0] : '',
          activityColor: act.color || '', isArchived: !!act.isArchived,
          timestamp: h.timestamp, note: h.note || '', image: h.image || ''
        });
      }
    });
  });

  Object.keys(dayRecordsMap).forEach(d => dayRecordsMap[d].sort((a, b) => a.timestamp - b.timestamp));
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
  let cells = '<div class="h-9"></div>'.repeat(firstDay);

  for (let day = 1; day <= daysCount; day++) {
    const records = dayRecordsMap[day] || [];
    const hasRecord = records.length > 0;
    const isToday = isCurrentMonth && day === today.getDate();
    const dateKey = `${year}/${String(month + 1).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
    const isSelected = reportCalSelectedDate && reportCalSelectedDate.year === year && reportCalSelectedDate.month === month && reportCalSelectedDate.day === day;
    if (hasRecord) {
      const distinctColors = [];
      let hasUncolored = false;
      records.forEach(r => { if (r.activityColor) { if (!distinctColors.includes(r.activityColor)) distinctColors.push(r.activityColor); } else hasUncolored = true; });
      const useSingleSolidColor = distinctColors.length === 1 && !hasUncolored;
      const singleColor = useSingleSolidColor ? distinctColors[0] : '';
      const btnStyle = useSingleSolidColor ? `style="background-color:${singleColor};color:${getContrastTextColor(singleColor)};"` : '';
      const btnColorCls = useSingleSolidColor ? '' : 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950';
      const showSubDots = !useSingleSolidColor && distinctColors.length > 0;
      const subDotsHTML = showSubDots ? `<div class="flex items-center justify-center gap-0.5 mt-0.5 h-1.5">${distinctColors.slice(0, 4).map(c => `<span class="w-1 h-1 rounded-full" style="background-color:${c}"></span>`).join('')}</div>` : '<div class="h-1.5 mt-0.5"></div>';
      cells += `<div class="h-9 flex items-center justify-center"><div class="flex flex-col items-center justify-center"><button type="button" onclick="selectReportCalendarDate(${year}, ${month}, ${day})" ${btnStyle} class="relative w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition active:scale-95 ${btnColorCls} ${isSelected ? 'ring-2 ring-blue-500 shadow-md' : 'hover:opacity-90 shadow-xs'}" title="${dateKey} (${records.length} 筆)"><span>${day}</span></button>${subDotsHTML}</div></div>`;
    } else if (isToday) {
      cells += `<div class="h-9 flex items-center justify-center"><div class="flex flex-col items-center justify-center"><span class="w-6 h-6 rounded-full border border-blue-500 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center text-xs">${day}</span><div class="h-1.5 mt-0.5"></div></div></div>`;
    } else {
      cells += `<div class="h-9 flex items-center justify-center"><div class="flex flex-col items-center justify-center"><span class="w-6 h-6 flex items-center justify-center text-xs text-neutral-400 dark:text-neutral-600 font-medium">${day}</span><div class="h-1.5 mt-0.5"></div></div></div>`;
    }
  }

  const weekHeaders = ['日', '一', '二', '三', '四', '五', '六'];
  container.innerHTML = `<div class="flex items-center justify-between text-xs pb-1">
      <span class="font-bold text-neutral-900 dark:text-neutral-100">${year} 年 ${month + 1} 月</span>
      <div class="flex items-center gap-1 text-neutral-500">
        <button type="button" onclick="shiftReportCalendar(-1)" class="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-800"><i class="ph ph-caret-left"></i></button>
        <button type="button" onclick="reportCalendarState.year=new Date().getFullYear();reportCalendarState.month=new Date().getMonth();clearReportCalDateDetail();renderReportCalendar();" class="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/60 dark:bg-neutral-800">今月</button>
        <button type="button" onclick="shiftReportCalendar(1)" class="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-800"><i class="ph ph-caret-right"></i></button>
      </div>
    </div>
    <div class="grid grid-cols-7 gap-1 text-center text-[10px] text-neutral-400 font-medium">${weekHeaders.map(w => `<div>${w}</div>`).join('')}</div>
    <div class="grid grid-cols-7 gap-1 text-center select-none pt-1">${cells}</div>
    <div class="flex items-center justify-between text-[11px] text-neutral-400 pt-1 border-t border-neutral-100 dark:border-neutral-800">
      <span>點選實心日期可檢視明細</span>
      <span>當月累計記錄：<strong class="text-neutral-900 dark:text-neutral-100 font-bold">${Object.keys(dayRecordsMap).length}</strong> 天</span>
    </div>`;
  updateReportCalDateDetailView(dayRecordsMap, year, month);
}

function toggleOverdueAccordion() {
  isOverdueExpanded = !isOverdueExpanded;
  document.getElementById('overdueAccordionContainer')?.classList.toggle('hidden', !isOverdueExpanded);
  const caret = document.getElementById('overdueAccordionCaret');
  if (caret) caret.className = `ph ph-caret-${isOverdueExpanded ? 'up' : 'down'} text-neutral-400 transition-transform duration-200 text-sm`;
}

function toggleHistoryLogAccordion() {
  isHistoryLogExpanded = !isHistoryLogExpanded;
  document.getElementById('reportHistoryLogContainer')?.classList.toggle('hidden', !isHistoryLogExpanded);
  const caret = document.getElementById('historyLogCaret');
  if (caret) caret.className = `ph ph-caret-${isHistoryLogExpanded ? 'up' : 'down'} text-neutral-400 transition-transform duration-200 text-sm`;
}

function jumpToHistoryDate(dateStr) {
  if (!dateStr) return;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return;
  const targetDateKey = `${parts[0]}/${String(parseInt(parts[1], 10)).padStart(2, '0')}/${String(parseInt(parts[2], 10)).padStart(2, '0')}`;
  let targetHeader = document.getElementById(`history-date-group-${targetDateKey}`);
  if (!targetHeader && countActivityRecordsOnDate(dateStr) > 0) {
    historyLogEnsureDateKey = targetDateKey;
    renderReportView();
    targetHeader = document.getElementById(`history-date-group-${targetDateKey}`);
  }
  if (targetHeader) {
    if (!isHistoryLogExpanded) {
      isHistoryLogExpanded = true;
      document.getElementById('reportHistoryLogContainer')?.classList.remove('hidden');
      const caret = document.getElementById('historyLogCaret');
      if (caret) caret.className = 'ph ph-caret-up text-neutral-400 transition-transform duration-200 text-sm';
    }
    targetHeader.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const flashEl = targetHeader.firstElementChild || targetHeader;
    flashEl.classList.add('bg-blue-100', 'dark:bg-blue-950/60', 'transition-colors');
    setTimeout(() => flashEl.classList.remove('bg-blue-100', 'dark:bg-blue-950/60'), 1600);
  } else {
    showToast(`時間軸無 ${targetDateKey} 的紀錄`, 'ph-magnifying-glass');
  }
}

function promptEditHistoryNote(activityId, recordId) {
  const act = activities.find(a => a.id === activityId);
  const rec = act ? (act.history || []).find(r => r.id === recordId) : null;
  if (!rec) return;
  const d = new Date(rec.timestamp);
  openDateActionModal(act.id, d.getFullYear(), d.getMonth(), d.getDate(), recordId);
}

function requestDeleteSingleRecord(activityId, recordId) {
  const act = activities.find(a => a.id === activityId);
  if (!act) return;
  triggerConfirm('刪除單筆紀錄', `確定要刪除「${act.name}」的這筆歷史紀錄嗎？`, async () => {
    const target = (act.history || []).find(r => r.id === recordId);
    if (target?.image && isImageRef(target.image)) await idbDeleteImageBlob(target.image);
    act.history = act.history.filter(r => r.id !== recordId);
    await saveData();
    refreshAll();
    showToast('已刪除紀錄');
  });
}

function setReportPeriod(period) {
  reportPeriod = period;
  document.querySelectorAll('.report-period-tab').forEach(tab => {
    tab.className = tab.dataset.period === period
      ? 'report-period-tab flex-1 py-1.5 rounded-lg text-center transition bg-white dark:bg-white text-neutral-950 dark:text-neutral-950 shadow-sm font-bold text-xs'
      : 'report-period-tab flex-1 py-1.5 rounded-lg text-center transition text-neutral-500 dark:text-neutral-400 font-semibold text-xs';
  });
  renderReportView();
}

function getPeriodStartTime(period) {
  const now = new Date();
  if (period === 'day') { const d = new Date(now); d.setHours(0, 0, 0, 0); return { start: d.getTime(), label: '今日 (00:00 至今)' }; }
  if (period === 'week') { const d = new Date(now); const day = d.getDay() || 7; d.setDate(d.getDate() - day + 1); d.setHours(0, 0, 0, 0); return { start: d.getTime(), label: '本週 (週一至今)' }; }
  if (period === 'month') return { start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime(), label: `${now.getMonth() + 1} 月至今` };
  if (period === 'year') return { start: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).getTime(), label: `${now.getFullYear()} 年至今` };
  return { start: 0, label: '全部' };
}

function switchReportRankTab(mode) {
  reportRankMode = mode;
  const freqBtn = document.getElementById('rankTabFrequencyBtn');
  const regBtn = document.getElementById('rankTabRegularityBtn');
  const subLabel = document.getElementById('reportRankSubLabel');
  const activeBtnClass = 'px-2.5 py-1 rounded-md text-[11px] font-bold bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs transition';
  const inactiveBtnClass = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition';
  if (mode === 'frequency') {
    if (freqBtn) freqBtn.className = activeBtnClass;
    if (regBtn) regBtn.className = inactiveBtnClass;
    if (subLabel) subLabel.innerText = '依區間次數排行';
  } else {
    if (regBtn) regBtn.className = activeBtnClass;
    if (freqBtn) freqBtn.className = inactiveBtnClass;
    if (subLabel) subLabel.innerText = '依區間規律穩定度';
  }
  renderReportRankings();
}

function renderReportRankings() {
  const container = document.getElementById('reportDynamicRankList');
  if (!container) return;
  container.innerHTML = '';
  const { start: periodStartTime, label: periodLabel } = getPeriodStartTime(reportPeriod);
  if (reportRankMode === 'frequency') {
    const list = [];
    activities.forEach(act => {
      const inLogs = (act.history || []).filter(h => h.timestamp >= periodStartTime);
      if (inLogs.length > 0) list.push({ name: act.name, isArchived: !!act.isArchived, count: inLogs.length });
    });
    list.sort((a, b) => b.count - a.count);
    const top5 = list.slice(0, 5);
    if (top5.length === 0) container.innerHTML = `<p class="text-xs text-neutral-400 py-3 text-center">${periodLabel} 尚無任何操作記錄</p>`;
    else top5.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'flex items-center justify-between py-1.5 px-2 rounded-lg bg-white dark:bg-neutral-900/80 border border-neutral-100 dark:border-neutral-900 text-xs';
      const badge = idx === 0 ? '<span class="w-4 h-4 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center font-mono">1</span>' : `<span class="w-4 h-4 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold text-[10px] flex items-center justify-center font-mono">${idx + 1}</span>`;
      card.innerHTML = `<div class="flex items-center gap-2 min-w-0">${badge}<span class="font-semibold truncate">${escapeHTML(item.name)}</span>${item.isArchived ? '<span class="text-[9px] px-1.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400">已封存</span>' : ''}</div><span class="font-mono font-bold text-xs">${item.count} 次</span>`;
      container.appendChild(card);
    });
  } else {
    const list = [];
    activities.forEach(act => {
      const inLogs = (act.history || []).filter(h => h.timestamp >= periodStartTime);
      if (inLogs.length >= 2) {
        const reg = calculateRegularityScore({ history: inLogs });
        if (reg) list.push({ name: act.name, isArchived: !!act.isArchived, ...reg });
      }
    });
    list.sort((a, b) => b.score - a.score);
    const top5 = list.slice(0, 5);
    if (top5.length === 0) container.innerHTML = `<p class="text-xs text-neutral-400 py-3 text-center">${periodLabel} 紀錄需至少 2 次以計算規律</p>`;
    else top5.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'flex items-center justify-between py-1.5 px-2 rounded-lg bg-white dark:bg-neutral-900/80 border border-neutral-100 dark:border-neutral-900 text-xs';
      const badge = idx === 0 ? '<span class="w-4 h-4 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center font-mono">1</span>' : `<span class="w-4 h-4 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold text-[10px] flex items-center justify-center font-mono">${idx + 1}</span>`;
      card.innerHTML = `<div class="flex items-center gap-2 min-w-0">${badge}<div class="truncate"><span class="font-semibold">${escapeHTML(item.name)}</span><span class="text-[10px] font-mono text-neutral-400 ml-1">每 ${item.avg} 天</span></div></div><span class="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">規律度 ${item.score}%</span>`;
      container.appendChild(card);
    });
  }
}

function renderReportView() {
  const overdueListEl = document.getElementById('overdueList');
  const overdueBadge = document.getElementById('overdueCountBadge');
  const periodRangeLabel = document.getElementById('periodRangeLabel');
  const periodTotalCount = document.getElementById('periodTotalCount');
  const periodItemsBarList = document.getElementById('periodItemsBarList');
  const reportHistoryLogList = document.getElementById('reportHistoryLogList');
  const historyLogTotalCount = document.getElementById('historyLogTotalCount');
  if (!overdueListEl || !periodItemsBarList || !reportHistoryLogList) return;

  renderReportSearchResults(document.getElementById('reportSearchInput')?.value || '');
  if (focusedHeatmapActivityId && !activities.some(a => a.id === focusedHeatmapActivityId)) focusedHeatmapActivityId = null;

  overdueListEl.innerHTML = '';
  periodItemsBarList.innerHTML = '';
  reportHistoryLogList.innerHTML = '';

  const { start: periodStartTime, label: periodLabel } = getPeriodStartTime(reportPeriod);
  if (periodRangeLabel) periodRangeLabel.innerText = `${periodLabel} 統計`;

  const statsMap = [];
  let totalCountInPeriod = 0;
  activities.forEach(act => {
    const inLogs = (act.history || []).filter(h => h.timestamp >= periodStartTime);
    if (inLogs.length > 0) {
      statsMap.push({ name: act.name, isArchived: !!act.isArchived, count: inLogs.length, id: act.id });
      totalCountInPeriod += inLogs.length;
    }
  });
  statsMap.sort((a, b) => b.count - a.count);
  if (periodTotalCount) periodTotalCount.innerText = `${totalCountInPeriod} 次操作`;

  if (statsMap.length === 0) {
    periodItemsBarList.innerHTML = '<p class="text-xs text-neutral-400 py-2 text-center">此時間區間內尚無任何操作記錄</p>';
  } else {
    const maxVal = statsMap[0].count;
    statsMap.forEach(item => {
      const percent = Math.min(100, Math.round((item.count / maxVal) * 100));
      const isFocused = focusedHeatmapActivityId === item.id && reportCalMode === 'item';
      const row = document.createElement('div');
      row.className = `p-2 rounded-xl transition cursor-pointer ${isFocused ? 'bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/60 border border-transparent'} space-y-1`;
      row.onclick = () => setReportCalendarFocusItem(isFocused ? null : item.id);
      row.innerHTML = `<div class="flex items-center justify-between text-xs font-medium"><span class="font-semibold truncate flex items-center gap-1.5">${isFocused ? '<span class="text-[10px] font-bold px-1.5 py-0.2 rounded bg-blue-600 text-white">鎖定中</span>' : ''}${escapeHTML(item.name)}${item.isArchived ? '<span class="text-[9px] px-1.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400">已封存</span>' : ''}</span><span class="font-mono text-neutral-500 text-xs">${item.count} 次</span></div><div class="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"><div class="h-full ${isFocused ? 'bg-blue-600 dark:bg-blue-400' : 'bg-neutral-900 dark:bg-white'} rounded-full transition-all duration-300" style="width:${percent}%"></div></div>`;
      periodItemsBarList.appendChild(row);
    });
  }

  renderReportCalCategoryTabs();
  renderReportCalendar();
  updateCalFocusItemBadge();
  renderReportRankings();

  let overdueCount = 0;
  activities.forEach(activity => {
    if (activity.isArchived) return;
    const latestTime = getLatestTimestamp(activity);
    const avgCycle = calculateAverageCycleDays(activity);
    const targetDays = activity.targetIntervalDays || (avgCycle ? parseFloat(avgCycle) : null);
    const elapsedDays = latestTime ? ((Date.now() - latestTime) / 86400000) : 0;
    if (targetDays && elapsedDays > targetDays) {
      overdueCount++;
      const card = document.createElement('div');
      card.className = 'p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2';
      card.innerHTML = `<div><div class="flex items-center gap-1.5 flex-wrap"><span class="font-bold text-sm">${escapeHTML(activity.name)}</span><span class="text-xs font-mono px-1.5 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold">逾期 ${(elapsedDays - targetDays).toFixed(1)} 天</span></div><p class="text-xs text-neutral-400 mt-1 font-mono">預期 ${targetDays} 天一次 • 距上次已 ${elapsedDays.toFixed(1)} 天</p></div><button type="button" onclick="quickReLog('${activity.id}')" class="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 rounded-lg text-xs font-semibold">再次記錄</button>`;
      overdueListEl.appendChild(card);
    }
  });
  if (overdueBadge) overdueBadge.innerText = overdueCount;
  if (overdueCount === 0) overdueListEl.innerHTML = '<div class="p-3 rounded-xl bg-white dark:bg-neutral-900/40 text-center text-xs text-neutral-400">目前無任何逾期項目</div>';

  const allLogs = [];
  activities.forEach(act => {
    (act.history || []).forEach(h => {
      allLogs.push({ activityObj: act, recordObj: h, activityId: act.id, activityName: act.name, activityColor: act.color || '', isArchived: !!act.isArchived, recordId: h.id, timestamp: h.timestamp, note: h.note || '' });
    });
  });
  allLogs.sort((a, b) => b.timestamp - a.timestamp);
  if (historyLogTotalCount) historyLogTotalCount.innerText = `${allLogs.length} 筆`;

  if (allLogs.length === 0) {
    reportHistoryLogList.innerHTML = '<p class="text-xs text-neutral-400 py-2 text-center">尚無任何歷史記錄</p>';
  } else {
    const dateGroups = {};
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    let displayLogs = allLogs.slice(0, historyLogLimit);
    if (historyLogEnsureDateKey && displayLogs.length < allLogs.length) {
      const oldest = displayLogs[displayLogs.length - 1];
      const od = oldest ? new Date(oldest.timestamp) : null;
      const ok = od ? `${od.getFullYear()}/${String(od.getMonth() + 1).padStart(2, '0')}/${String(od.getDate()).padStart(2, '0')}` : '';
      if (ok && historyLogEnsureDateKey <= ok) {
        let cut = displayLogs.length;
        for (let i = historyLogLimit; i < allLogs.length; i++) {
          const ld = new Date(allLogs[i].timestamp);
          const lk = `${ld.getFullYear()}/${String(ld.getMonth() + 1).padStart(2, '0')}/${String(ld.getDate()).padStart(2, '0')}`;
          if (lk >= historyLogEnsureDateKey) cut = i + 1; else break;
        }
        displayLogs = allLogs.slice(0, cut);
      }
    }
    displayLogs.forEach(log => {
      const d = new Date(log.timestamp);
      const dk = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      if (!dateGroups[dk]) dateGroups[dk] = { dateKey: dk, dateLabel: `${dk} (週${weekdays[d.getDay()]})`, logs: [] };
      dateGroups[dk].logs.push(log);
    });
    Object.keys(dateGroups).forEach(dk => {
      const g = dateGroups[dk];
      const block = document.createElement('div');
      block.className = 'space-y-1 pt-1.5 first:pt-0';
      block.id = `history-date-group-${g.dateKey}`;
      block.innerHTML = `<div class="flex items-center justify-between px-1 py-1 text-[11px] font-bold text-neutral-500 border-b border-neutral-100 dark:border-neutral-900 rounded-lg"><span class="font-mono">${g.dateLabel}</span><span class="font-mono text-[10px] text-neutral-400">${g.logs.length} 筆</span></div>`;
      g.logs.forEach(log => {
        const row = document.createElement('div');
        row.className = 'py-1.5 px-2.5 rounded-xl bg-white dark:bg-neutral-900/80 border border-neutral-100 dark:border-neutral-900 space-y-0.5';
        const dotStyle = log.activityColor ? `style="background-color:${log.activityColor}"` : '';
        const dotCls = log.activityColor ? '' : 'bg-neutral-400';
        const cfBadges = formatCustomFieldBadgesHTML(log.activityObj, log.recordObj, 'pt-0.5');
        const logImgSrc = getRecordImageSrc(log.recordObj?.image);
        const imgHTML = logImgSrc ? `<div class="pt-1"><img src="${logImgSrc}" alt="縮圖" onclick="openImagePreviewModal(this.src)" class="w-10 h-10 object-cover rounded-lg border cursor-pointer" /></div>` : '';
        row.innerHTML = `<div class="flex items-center justify-between gap-2 text-xs"><div class="flex items-center gap-1.5 min-w-0"><span class="w-1.5 h-1.5 rounded-full ${dotCls} flex-shrink-0" ${dotStyle}></span><span class="font-bold truncate">${escapeHTML(log.activityName)}</span>${log.isArchived ? '<span class="text-[9px] px-1.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400">已封存</span>' : ''}</div><div class="flex items-center gap-1.5 shrink-0 font-mono text-xs text-neutral-400"><span>${formatTimeOnly(log.timestamp)}</span><button type="button" onclick="promptEditHistoryNote('${log.activityId}', '${log.recordId}')" class="p-1 hover:text-neutral-900 dark:hover:text-white"><i class="ph ph-pencil-simple text-sm"></i></button><button type="button" onclick="requestDeleteSingleRecord('${log.activityId}', '${log.recordId}')" class="p-1 hover:text-neutral-900 dark:hover:text-white"><i class="ph ph-trash text-sm"></i></button></div></div>${cfBadges}${log.note ? `<p class="text-xs text-neutral-600 dark:text-neutral-400 whitespace-pre-line break-words">${linkifyText(log.note)}</p>` : ''}${imgHTML}`;
        block.appendChild(row);
      });
      reportHistoryLogList.appendChild(block);
    });
    if (displayLogs.length < allLogs.length) {
      const rem = allLogs.length - displayLogs.length;
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'w-full mt-2 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold text-neutral-600 dark:text-neutral-300 transition';
      moreBtn.innerText = `載入更多紀錄（尚有 ${rem} 筆）`;
      moreBtn.onclick = loadMoreHistoryLogs;
      reportHistoryLogList.appendChild(moreBtn);
    }
  }
}

function loadMoreHistoryLogs() {
  historyLogLimit += 150;
  renderReportView();
}
