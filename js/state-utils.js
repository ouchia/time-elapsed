let activities = [], categories = [], categoryConfigs = {}, customColors = [], ddays = [], goals = [], yearGridItems = [], nianceByYear = {};
let currentView = 'home', dictSubTab = 'items', selectedHomeCategory = 'ALL', expandedItemId = null;
let planSelectedYear = new Date().getFullYear(), planSubTab = 'annual', planShortScopeFilter = 'ALL';
let gridSubTab = 'daily', gridSelectedDate = '', gridAnnualMode = 'year', gridAnnualYear = new Date().getFullYear(), gridAnnualMonth = new Date().getMonth(), gridAnnualWeekAnchor = '', gridAnnualItemId = null, gridAnnualHighlightOptId = null, ygEditingNoteItemId = null;
let calendarDateMap = {}, reportCalendarState = { year: new Date().getFullYear(), month: new Date().getMonth() }, focusedHeatmapActivityId = null, reportPeriod = 'day', reportRankMode = 'frequency';
let isHistoryLogExpanded = false, historyLogEnsureDateKey = null, historyLogLimit = 150, isOverdueExpanded = false, isPeriodBarsExpanded = false, reportCalMode = 'category', reportSelectedCalCategory = 'ALL', reportCalSelectedDate = null, reportCalSelectedDateKey = null;
let pendingConfirmAction = null, isNavMenuOpen = false, activeCatModalActivityId = null, categorySortDrag = null, wishSortDrag = null, suppressWishClickUntil = 0, activePopoverGoalId = null, modalBacklogImage = '', editingDateRecordId = null, editingDateRecordImage = '', expandedDictSubItemIds = new Set(), toastTimer = null, nianceSaveTimer = null;
let editNameState = { type: null, id: null, color: '', isHiddenOnHome: false, targetIntervalDays: null, customFields: [], editingFieldId: null, fieldValues: {}, subItems: [], editingSubItemId: null };
let quickRecordState = { activityId: null, image: '', selectedSubItemIds: [], fieldValues: {}, categoryFields: [] };
let ddayModalState = { id: null, color: '', isPinned: false, onSaved: null };
let wishModalState = { id: null, completionStatus: 'none' };
let goalModalState = { id: null, ddayId: null, color: '', activityTargets: [] };
let ygModalState = { id: null, options: [], openColorOptionId: null };
let ygDayModalState = { itemId: null, dateStr: null };
let nianceTargetYear = new Date().getFullYear(), nianceCurrentTab = 1, nianceSelectedReviewMonth = null, nianceCurrentBrush = 'misogi', nianceSelectedNewTagColor = '#D50000', nianceEditingTagId = null, nianceEditingTagColor = '#D50000', nianceTagEditMode = false;

function getLocalDateYMD(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function parseLocalYMD(s) { if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 0, 0, 0, 0); }
function sanitizeId(raw, prefix = 'id') {
  const str = String(raw || '').trim();
  if (str && /^[A-Za-z0-9_-]{1,64}$/.test(str)) return str;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}
function sanitizeHexColor(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(trimmed) ? trimmed.toUpperCase() : '';
}
function escapeHTML(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
function escapeInlineArg(s) { return escapeHTML(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'")); }
function linkifyText(s) { return s ? escapeHTML(s).replace(/(https?:\/\/[^\s<>"']+)/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="text-blue-600 dark:text-blue-400 underline break-all">${u}</a>`) : ''; }
function getContrastTextColor(hex) { if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return '#fff'; const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return ((0.299 * r + 0.587 * g + 0.114 * b) / 255) > 0.62 ? '#0a0a0a' : '#fff'; }
function hexToRgba(hex, a = 0.25) { if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return `rgba(3,155,229,${a})`; return `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`; }
function autoResizeTextarea(el) { if (!el) return; el.style.height = 'auto'; if (el.scrollHeight > 0) el.style.height = Math.max(36, el.scrollHeight) + 'px'; }
function showToast(msg, icon = 'ph-check-circle') { const t = document.getElementById('toast'), m = document.getElementById('toastMsg'); if (!t || !m) return; t.querySelector('i').className = `ph ${icon} text-sm shrink-0`; m.innerText = msg; if (toastTimer) clearTimeout(toastTimer); t.classList.remove('opacity-0', 'translate-y-3'); t.classList.add('opacity-100', 'translate-y-0'); toastTimer = setTimeout(() => { t.classList.remove('opacity-100', 'translate-y-0'); t.classList.add('opacity-0', 'translate-y-3'); }, 2400); }
function triggerConfirm(title, msg, cb) { document.getElementById('confirmDialogTitle').innerText = title; document.getElementById('confirmDialogMsg').innerText = msg; pendingConfirmAction = cb; document.getElementById('confirmDialog').classList.remove('hidden'); }
function closeConfirmDialog() { document.getElementById('confirmDialog').classList.add('hidden'); pendingConfirmAction = null; }
function applyFontSizeUI(isLarge) { document.documentElement.classList.toggle('font-large', isLarge); const btn = document.getElementById('fontSizeToggleBtn'); if (btn) btn.innerText = isLarge ? 'A+' : 'A'; }
async function copyTextToClipboard(text, successMsg = '已複製到剪貼簿') {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg, 'ph-copy');
      return true;
    }
  } catch (_) {}
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  ta.style.top = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, ta.value.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
  ta.remove();
  showToast(ok ? successMsg : '複製失敗，請手動選取', ok ? 'ph-copy' : 'ph-warning');
  return ok;
}
function renderSharedColorSwatches(container, selectedColor, onSelect) {
  if (!container) return;
  container.innerHTML = '';
  const swatches = [
    ...GOOGLE_CALENDAR_COLORS,
    ...customColors.map(hex => ({ name: hex, hex }))
  ];
  const curLower = (selectedColor || '').toLowerCase();
  swatches.forEach(item => {
    const isSelected = curLower === item.hex.toLowerCase();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = item.name;
    btn.className = `w-5 h-5 rounded-full flex items-center justify-center transition transform active:scale-90 ${isSelected ? 'ring-2 ring-offset-2 ring-neutral-900 dark:ring-white dark:ring-offset-neutral-900 scale-110' : 'hover:scale-105'}`;
    btn.style.backgroundColor = item.hex;
    btn.innerHTML = isSelected ? `<i class="ph ph-check text-[10px] font-bold" style="color:${getContrastTextColor(item.hex)}"></i>` : '';
    btn.onclick = () => onSelect(item.hex);
    container.appendChild(btn);
  });
}
function createVerticalDragSort(opts) {
  const { getDrag, setDrag, placeholderClass, ghostClass, getScrollEl, scrollSpeed = 420, clampY = false, onActivate, onOrderChange, onFinish } = opts;
  function step() {
    const drag = getDrag();
    if (!drag || !drag.active) return;
    drag.ghost.style.transform = `translate3d(${drag.x - drag.offsetX}px, ${drag.y - drag.offsetY}px, 0)`;
    const scrollEl = getScrollEl ? getScrollEl(drag) : drag.list;
    const bounds = drag.list.getBoundingClientRect();
    if (scrollEl) {
      const sb = scrollEl.getBoundingClientRect();
      const edge = Math.min(56, sb.height / 3);
      let speed = 0;
      if (drag.y < sb.top + edge) speed = -Math.min(1, (sb.top + edge - drag.y) / edge);
      else if (drag.y > sb.bottom - edge) speed = Math.min(1, (drag.y - sb.bottom + edge) / edge);
      const now = performance.now();
      const elapsed = Math.min(32, now - drag.lastFrame);
      drag.lastFrame = now;
      scrollEl.scrollTop += speed * scrollSpeed * elapsed / 1000;
    }
    const y = clampY ? Math.max(bounds.top, Math.min(bounds.bottom, drag.y)) : drag.y;
    const next = [...drag.list.children].find(row => {
      if (row === drag.item) return false;
      const rect = row.getBoundingClientRect();
      return y < rect.top + rect.height / 2;
    });
    if (drag.item.nextElementSibling !== (next || null)) {
      const st = drag.list.scrollTop;
      drag.list.insertBefore(drag.item, next || null);
      if (clampY) drag.list.scrollTop = st;
      if (onOrderChange) onOrderChange(drag.list);
    }
    drag.frame = requestAnimationFrame(step);
  }
  async function finish(commit = false) {
    const drag = getDrag();
    if (!drag) return;
    setDrag(null);
    clearTimeout(drag.holdTimer);
    if (drag.frame) cancelAnimationFrame(drag.frame);
    drag.ghost?.remove();
    drag.item.classList.remove(placeholderClass);
    if (drag.list.hasPointerCapture(drag.pointerId)) drag.list.releasePointerCapture(drag.pointerId);
    if (onFinish) await onFinish(drag, commit);
  }
  function bindList(listEl) {
    if (listEl._dragBound) return;
    listEl._dragBound = true;
    listEl.addEventListener('pointermove', e => {
      const drag = getDrag();
      if (!drag || e.pointerId !== drag.pointerId) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.active && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 8) { finish(false); return; }
      if (drag.active) e.preventDefault();
    });
    listEl.addEventListener('pointerup', e => { if (getDrag()?.pointerId === e.pointerId) finish(true); });
    const cancel = e => { if (getDrag()?.pointerId === e.pointerId) finish(false); };
    listEl.addEventListener('pointercancel', cancel);
    listEl.addEventListener('lostpointercapture', e => { if (e.target === listEl) cancel(e); });
  }
  function bindItem(itemEl, handleEl, listEl, meta = {}) {
    bindList(listEl);
    handleEl.addEventListener('dragstart', e => e.preventDefault());
    handleEl.addEventListener('contextmenu', e => { if (opts.blockContextMenuAlways || getDrag()?.active) e.preventDefault(); });
    handleEl.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || getDrag()) return;
      if (opts.shouldIgnoreDown && opts.shouldIgnoreDown(e)) return;
      const rect = itemEl.getBoundingClientRect();
      const drag = {
        item: itemEl, list: listEl, pointerId: e.pointerId, ...meta,
        x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY,
        offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top,
        active: false, ghost: null, frame: null, holdTimer: null, lastFrame: performance.now()
      };
      setDrag(drag);
      listEl.setPointerCapture(e.pointerId);
      const delayMs = typeof opts.getDelayMs === 'function' ? opts.getDelayMs(e) : (opts.delayMs || 280);
      drag.holdTimer = setTimeout(() => {
        if (getDrag() !== drag) return;
        if (onActivate) onActivate(drag);
        drag.active = true;
        const box = itemEl.getBoundingClientRect();
        drag.ghost = itemEl.cloneNode(true);
        drag.ghost.classList.add(ghostClass);
        Object.assign(drag.ghost.style, {
          position: 'fixed', left: '0', top: '0', margin: '0',
          width: `${box.width}px`, height: `${box.height}px`,
          zIndex: '1000', pointerEvents: 'none', opacity: '0.92',
          borderRadius: '14px',
          backgroundColor: document.documentElement.classList.contains('dark') ? '#171717' : '#ffffff',
          boxShadow: '0 10px 28px rgba(0,0,0,0.22)', outline: '2px solid #3b82f6'
        });
        document.body.appendChild(drag.ghost);
        itemEl.classList.add(placeholderClass);
        drag.lastFrame = performance.now();
        step();
        if (navigator.vibrate) { try { navigator.vibrate(25); } catch (_) {} }
      }, delayMs);
    });
  }
  return { bindItem, finish };
}

// --- 辭典與歷時串聯核心函式（自定義欄位、細項、幣別換算） ---
function parseCurrencyFieldValue(rawVal) {
  if (rawVal === undefined || rawVal === null || rawVal === '') return { amount: '', currency: 'TWD' };
  if (typeof rawVal === 'object') {
    return {
      amount: rawVal.amount !== undefined && rawVal.amount !== null ? String(rawVal.amount) : '',
      currency: rawVal.currency || 'TWD'
    };
  }
  return { amount: String(rawVal), currency: 'TWD' };
}
function computeConvertedTwdAmount(amountStr, currency = 'TWD') {
  const num = parseFloat(String(amountStr).replace(/,/g, ''));
  if (isNaN(num)) return null;
  return Math.round(num * (CURRENCY_RATES_TO_TWD[currency] || 1));
}
function formatCurrencyDisplay(rawVal) {
  const { amount, currency } = parseCurrencyFieldValue(rawVal);
  if (amount === '' || amount === null || amount === undefined) return '';
  const twd = computeConvertedTwdAmount(amount, currency);
  return twd === null ? '' : twd.toLocaleString('en-US');
}
function getCategoryCustomFieldsForActivity(activity) {
  if (!activity || !Array.isArray(activity.categories)) return [];
  const result = [], seenIds = new Set();
  activity.categories.forEach(catName => {
    const cfg = categoryConfigs[catName];
    if (cfg && Array.isArray(cfg.customFields)) {
      cfg.customFields.forEach(f => {
        if (!seenIds.has(f.id)) {
          seenIds.add(f.id);
          result.push({ ...f, categoryName: catName });
        }
      });
    }
  });
  return result;
}
function isSubItemAvailableOnDate(subItem, targetDateObj = new Date()) {
  if (!subItem || subItem.isArchived) return false;
  const targetStr = getLocalDateYMD(targetDateObj);
  if (subItem.startDate && targetStr < subItem.startDate) return false;
  if (subItem.endDate && targetStr > subItem.endDate) return false;
  return true;
}
function getAvailableSubItemsForDate(activity, targetDateObj = new Date()) {
  if (!activity || !Array.isArray(activity.subItems)) return [];
  return activity.subItems.filter(s => isSubItemAvailableOnDate(s, targetDateObj));
}
function shouldTriggerQuickRecordPopup(activity) {
  if (!activity) return false;
  return getAvailableSubItemsForDate(activity, new Date()).length > 0 || getCategoryCustomFieldsForActivity(activity).length > 0;
}
function formatCustomFieldLines(fields, valuesMap) {
  if (!fields || fields.length === 0 || !valuesMap) return [];
  const lines = [];
  fields.forEach(field => {
    const val = valuesMap[field.id];
    if (val !== undefined && val !== '' && val !== 0) {
      if (field.type === 'rating') {
        const num = Number(val) || 0;
        if (num > 0) lines.push(`${field.name}: ${'★'.repeat(num) + '☆'.repeat(Math.max(0, 5 - num))} (${num}/5)`);
      } else if (field.type === 'currency') {
        const formatted = formatCurrencyDisplay(val);
        if (formatted !== '') lines.push(`${field.name}: ${formatted}`);
      } else {
        lines.push(`${field.name}: ${String(val)}`);
      }
    }
  });
  return lines;
}
function composeFullRecordNote(activity, fields, valuesMap, selectedSubItemIds, extraPlainNote) {
  const parts = [];
  const cfLines = formatCustomFieldLines(fields, valuesMap);
  if (cfLines.length > 0) parts.push(cfLines.join('\n'));
  if (Array.isArray(selectedSubItemIds) && selectedSubItemIds.length > 0 && activity && Array.isArray(activity.subItems)) {
    const chosenNames = selectedSubItemIds.map(id => activity.subItems.find(s => s.id === id)).filter(Boolean).map(s => s.content);
    if (chosenNames.length > 0) parts.push(chosenNames.join('、'));
  }
  const cleanExtra = (extraPlainNote || '').trim();
  if (cleanExtra) parts.push(cleanExtra);
  return parts.join('\n');
}
function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function isSameFieldValue(a, b) {
  if (a === b) return true;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    return String(a.amount ?? '') === String(b.amount ?? '') && String(a.currency ?? 'TWD') === String(b.currency ?? 'TWD');
  }
  return String(a ?? '') === String(b ?? '');
}
function syncCustomFieldsIntoNote(activity, fields, prevValuesMap, nextValuesMap, prevSubIds, nextSubIds, rawNote) {
  const lines = String(rawNote || '').split('\n');
  const prependLines = [];

  (fields || []).forEach(field => {
    const prevVal = prevValuesMap ? prevValuesMap[field.id] : '';
    const nextVal = nextValuesMap ? nextValuesMap[field.id] : '';
    const newLine = formatCustomFieldLines([field], nextValuesMap || {})[0] || '';
    const lineRe = new RegExp(`^${escapeRegExp(field.name)}\\s*[:：]`);
    const existingIdx = lines.findIndex(l => lineRe.test(l.trim()));

    if (existingIdx >= 0) {
      if (newLine) lines[existingIdx] = newLine;
      else if (!isSameFieldValue(prevVal, nextVal)) lines.splice(existingIdx, 1);
    } else if (newLine && !isSameFieldValue(prevVal, nextVal)) {
      prependLines.push(newLine);
    }
  });

  const prevIds = Array.isArray(prevSubIds) ? prevSubIds : [];
  const nextIds = Array.isArray(nextSubIds) ? nextSubIds : [];
  const subChanged = prevIds.length !== nextIds.length || prevIds.some((id, i) => id !== nextIds[i]);
  if (subChanged && activity && Array.isArray(activity.subItems)) {
    const prevSubNames = prevIds.map(id => activity.subItems.find(s => s.id === id)).filter(Boolean).map(s => s.content);
    const nextSubNames = nextIds.map(id => activity.subItems.find(s => s.id === id)).filter(Boolean).map(s => s.content);
    const prevSubLine = prevSubNames.join('、');
    const nextSubLine = nextSubNames.join('、');
    let matchedIdx = -1;
    if (prevSubLine) {
      matchedIdx = lines.findIndex(l => l.trim() === prevSubLine);
      if (matchedIdx < 0 && prevSubNames.length > 1) {
        const prevSorted = [...prevSubNames].sort().join('\u0000');
        matchedIdx = lines.findIndex(l => {
          const parts = l.trim().split('、').map(p => p.trim()).filter(Boolean);
          return parts.length === prevSubNames.length && [...parts].sort().join('\u0000') === prevSorted;
        });
      }
    }
    if (matchedIdx >= 0) {
      if (nextSubLine) lines[matchedIdx] = nextSubLine;
      else lines.splice(matchedIdx, 1);
    } else if (nextSubLine) {
      prependLines.push(nextSubLine);
    }
  }

  const merged = [...prependLines, ...lines].map(l => l.trimEnd());
  while (merged.length && merged[0] === '') merged.shift();
  while (merged.length && merged[merged.length - 1] === '') merged.pop();
  return merged.join('\n');
}
function syncRenamedSubItemsInActivityNotes(activity, oldSubItems, newSubItems) {
  if (!activity || !Array.isArray(activity.history) || !Array.isArray(oldSubItems) || !Array.isArray(newSubItems)) return false;
  const renameMap = new Map();
  newSubItems.forEach(ns => {
    const os = oldSubItems.find(x => x.id === ns.id);
    if (os && os.content && ns.content && os.content !== ns.content) {
      renameMap.set(os.content, ns.content);
    }
  });
  if (renameMap.size === 0) return false;
  const knownNames = new Set([
    ...oldSubItems.map(s => (s.content || '').trim()).filter(Boolean),
    ...newSubItems.map(s => (s.content || '').trim()).filter(Boolean)
  ]);
  let changed = false;
  activity.history.forEach(rec => {
    if (!rec.note) return;
    const origLines = String(rec.note).split('\n');
    let lineChanged = false;
    const updatedLines = origLines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (renameMap.has(trimmed)) {
        lineChanged = true;
        return renameMap.get(trimmed);
      }
      if (trimmed.includes('、')) {
        const parts = trimmed.split('、').map(p => p.trim());
        const allKnown = parts.length > 0 && parts.every(p => knownNames.has(p));
        if (allKnown && parts.some(p => renameMap.has(p))) {
          lineChanged = true;
          return parts.map(p => renameMap.get(p) || p).join('、');
        }
      }
      return line;
    });
    if (lineChanged) {
      rec.note = updatedLines.join('\n');
      changed = true;
    }
  });
  return changed;
}
function formatCustomFieldBadgesHTML(activity, record, extraClass = '') {
  if (!activity || !record || !record.customFieldValues) return '';
  const fields = getCategoryCustomFieldsForActivity(activity);
  const existingNote = record.note || '';
  const chips = [];
  fields.forEach(field => {
    const val = record.customFieldValues[field.id];
    if (val !== undefined && val !== '' && val !== 0) {
      if (existingNote.includes(`${field.name}:`)) return;
      if (field.type === 'rating') {
        const num = Number(val) || 0;
        if (num > 0) chips.push(`<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50/90 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-[10px] font-medium">${escapeHTML(field.name)}: ${'★'.repeat(num) + '☆'.repeat(Math.max(0, 5 - num))} (${num}/5)</span>`);
      } else if (field.type === 'currency') {
        const formatted = formatCurrencyDisplay(val);
        if (formatted !== '') chips.push(`<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[10px] font-mono font-medium">${escapeHTML(field.name)}: ${escapeHTML(formatted)}</span>`);
      } else {
        chips.push(`<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[10px] font-medium">${escapeHTML(field.name)}: ${escapeHTML(String(val))}</span>`);
      }
    }
  });
  return chips.length === 0 ? '' : `<div class="flex flex-col items-start gap-1 ${extraClass}">${chips.join('')}</div>`;
}
function buildCurrencyInputControlHTML(fieldId, rawVal, amountHandlerExpr, currencyHandlerExpr, previewElementId) {
  const parsed = parseCurrencyFieldValue(rawVal);
  const twd = computeConvertedTwdAmount(parsed.amount, parsed.currency);
  const showPreview = parsed.currency !== 'TWD' && twd !== null;
  return `<div class="space-y-1">
    <div class="flex items-center gap-1.5">
      <select onchange="${currencyHandlerExpr}" class="bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-mono px-2 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 focus:outline-none">
        ${CURRENCY_OPTIONS.map(opt => `<option value="${opt.code}" ${parsed.currency === opt.code ? 'selected' : ''}>${opt.label}</option>`).join('')}
      </select>
      <input type="number" step="any" value="${escapeHTML(parsed.amount)}" placeholder="輸入金額..." oninput="${amountHandlerExpr}" class="flex-1 min-w-0 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs font-mono px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 focus:outline-none" />
    </div>
    <div id="${previewElementId}" class="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-semibold ${showPreview ? '' : 'hidden'}">${showPreview ? `≈ ${twd.toLocaleString('en-US')} TWD` : ''}</div>
  </div>`;
}
function refreshCurrencyPreviewElement(previewElementId, rawVal) {
  const el = document.getElementById(previewElementId); if (!el) return;
  const parsed = parseCurrencyFieldValue(rawVal);
  const twd = computeConvertedTwdAmount(parsed.amount, parsed.currency);
  if (parsed.currency !== 'TWD' && twd !== null) { el.innerText = `≈ ${twd.toLocaleString('en-US')} TWD`; el.classList.remove('hidden'); }
  else { el.innerText = ''; el.classList.add('hidden'); }
}
function renderStarRatingHTML(currentValue, callbackName, fieldId) {
  const val = Number(currentValue) || 0;
  let starsHTML = '';
  for (let i = 1; i <= 5; i++) {
    const isFilled = i <= val, nextVal = (i === val) ? 0 : i;
    starsHTML += `<button type="button" onclick="${callbackName}('${escapeInlineArg(fieldId)}', ${nextVal})" class="p-0.5 text-lg leading-none transition active:scale-90 ${isFilled ? 'text-amber-400' : 'text-neutral-300 dark:text-neutral-600 hover:text-amber-300'}"><i class="ph-fill ph-star"></i></button>`;
  }
  return `<div class="flex items-center justify-between pt-0.5"><div class="flex items-center gap-0.5">${starsHTML}</div><span class="text-[11px] font-mono font-bold text-neutral-500 dark:text-neutral-400">${val > 0 ? `${val}/5` : '未評分'}</span></div>`;
}

// Normalization & Save
function normalizeActivityItem(item) {
  if (!item || typeof item !== 'object') return null;
  const n = { ...item };
  n.id = sanitizeId(n.id, 'act');
  n.name = String(n.name || '未命名項目');
  n.categories = Array.isArray(n.categories) ? n.categories.filter(c => typeof c === 'string' && c.trim()).map(c => c.trim()) : (n.category ? [String(n.category).trim()] : []);
  delete n.category;
  n.isArchived = Boolean(n.isArchived);
  n.isHiddenOnHome = Boolean(n.isHiddenOnHome);
  const parsedInterval = parseFloat(n.targetIntervalDays);
  n.targetIntervalDays = (!isNaN(parsedInterval) && parsedInterval > 0) ? parsedInterval : null;
  n.color = sanitizeHexColor(n.color);
  n.fieldValues = (n.fieldValues && typeof n.fieldValues === 'object' && !Array.isArray(n.fieldValues)) ? n.fieldValues : {};
  n.subItems = Array.isArray(n.subItems) ? n.subItems.filter(s => s && typeof s === 'object').map(s => ({
    id: sanitizeId(s.id, 'sub'),
    content: String(s.content || ''),
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(s.startDate) ? s.startDate : '',
    endDate: /^\d{4}-\d{2}-\d{2}$/.test(s.endDate) ? s.endDate : '',
    isArchived: Boolean(s.isArchived)
  })) : [];
  n.history = Array.isArray(n.history) ? n.history.filter(h => h && typeof h === 'object').map(h => ({
    ...h,
    id: sanitizeId(h.id, 'h'),
    timestamp: Number(h.timestamp) || Date.now(),
    note: typeof h.note === 'string' ? h.note : '',
    image: (typeof h.image === 'string' && (h.image.startsWith('data:image/') || isImageRef(h.image))) ? h.image : '',
    customFieldValues: (h.customFieldValues && typeof h.customFieldValues === 'object' && !Array.isArray(h.customFieldValues)) ? h.customFieldValues : {},
    selectedSubItemIds: Array.isArray(h.selectedSubItemIds) ? h.selectedSubItemIds.map(sid => sanitizeId(sid, 'sub')) : []
  })).sort((a, b) => b.timestamp - a.timestamp) : [];
  return n;
}
function normalizeDDayItem(item) {
  if (!item || typeof item !== 'object') return null;
  return {
    id: sanitizeId(item.id, 'dday'),
    title: String(item.title || '特別的日子').trim(),
    targetDate: /^\d{4}-\d{2}-\d{2}$/.test(item.targetDate) ? item.targetDate : getLocalDateYMD(),
    color: sanitizeHexColor(item.color),
    isPinned: Boolean(item.isPinned),
    note: typeof item.note === 'string' ? item.note : '',
    createdAt: Number(item.createdAt) || Date.now()
  };
}
function normalizeGoalItem(item) {
  if (!item || typeof item !== 'object') return null;
  const type = item.type === 'annual' ? 'annual' : 'short';
  const activityTargets = Array.isArray(item.activityTargets) ? item.activityTargets.filter(t => t && t.activityId).map(t => ({
    activityId: sanitizeId(t.activityId, 'act'),
    targetCount: Math.max(1, parseInt(t.targetCount, 10) || 1),
    countUnit: String(t.countUnit || '次').trim() || '次',
    countMode: t.countMode === 'days' ? 'days' : 'logs'
  })) : [];
  return {
    id: sanitizeId(item.id, 'goal'),
    type,
    title: String(item.title || '未命名目標').trim(),
    category: String(item.category || '').trim(),
    year: Number(item.year) || new Date().getFullYear(),
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(item.startDate) ? item.startDate : '',
    endDate: /^\d{4}-\d{2}-\d{2}$/.test(item.endDate) ? item.endDate : '',
    targetCount: parseInt(item.targetCount, 10) || 1,
    countUnit: String(item.countUnit || '次'),
    countMode: item.countMode === 'days' ? 'days' : 'logs',
    activityIds: activityTargets.map(t => t.activityId),
    activityTargets,
    ddayId: item.ddayId ? sanitizeId(item.ddayId, 'dday') : null,
    color: sanitizeHexColor(item.color),
    note: typeof item.note === 'string' ? item.note : '',
    completionStatus: item.completionStatus === 'done' ? 'done' : (item.completionStatus === 'half' && type === 'annual' ? 'half' : (item.isCompleted ? 'done' : 'none')),
    isCompleted: item.completionStatus === 'done' || Boolean(item.isCompleted),
    completedDate: /^\d{4}-\d{2}-\d{2}$/.test(item.completedDate) ? item.completedDate : '',
    isArchived: Boolean(item.isArchived),
    sortOrder: Number(item.sortOrder) || 0,
    createdAt: Number(item.createdAt) || Date.now()
  };
}
function normalizeYearGridItem(item) {
  if (!item || typeof item !== 'object') return null;
  const options = Array.isArray(item.options) ? item.options.filter(o => o && o.label).map((o, i) => ({
    id: sanitizeId(o.id, 'ygo'),
    label: String(o.label).trim(),
    color: sanitizeHexColor(o.color) || YEAR_GRID_DEFAULT_COLORS[i % YEAR_GRID_DEFAULT_COLORS.length]
  })) : [];
  const records = (item.records && typeof item.records === 'object' && !Array.isArray(item.records)) ? item.records : {};
  const notes = (item.notes && typeof item.notes === 'object' && !Array.isArray(item.notes)) ? item.notes : {};
  return {
    id: sanitizeId(item.id, 'yg'),
    title: String(item.title || '未命名記錄').trim(),
    note: typeof item.note === 'string' ? item.note : '',
    options, records, notes,
    sortOrder: Number(item.sortOrder) || 0,
    createdAt: Number(item.createdAt) || Date.now()
  };
}
function normalizeCategoryConfigs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([catName, cfg]) => {
    if (!cfg || typeof cfg !== 'object') return;
    const fields = Array.isArray(cfg.customFields) ? cfg.customFields.filter(f => f && f.name).map(f => ({
      id: sanitizeId(f.id, 'cf'),
      name: String(f.name).trim(),
      type: FIELD_TYPE_LABELS[f.type] ? f.type : 'text'
    })) : [];
    out[String(catName)] = { customFields: fields };
  });
  return out;
}
function normalizeNianceByYear(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([yr, entry]) => {
    if (!/^\d{4}$/.test(yr) || !entry || typeof entry !== 'object') return;
    const def = nianceCreateDefaultData();
    const review = Array.isArray(entry.review) && entry.review.length === 12
      ? entry.review.map(monthArr => Array.isArray(monthArr) ? monthArr.map(it => typeof it === 'string' ? { text: it, range: '' } : (it && typeof it === 'object' ? { text: String(it.text || ''), range: String(it.range || '') } : null)).filter(Boolean) : [])
      : def.review;
    const rawCats = Array.isArray(entry.closeoutCategories) && entry.closeoutCategories.length > 0
      ? entry.closeoutCategories.filter(c => c && c.title).map(c => ({ id: sanitizeId(c.id, 'co'), title: String(c.title).trim() }))
      : NIANCE_CLOSEOUT_QUADRANTS.map(q => ({ ...q }));
    const seenCatIds = new Set(rawCats.map(c => c.id));
    if (entry.closeout && typeof entry.closeout === 'object') {
      Object.keys(entry.closeout).forEach(k => {
        if (!seenCatIds.has(k) && Array.isArray(entry.closeout[k]) && entry.closeout[k].length > 0) {
          const fallbackTitle = NIANCE_CLOSEOUT_QUADRANTS.find(q => q.id === k)?.title || k;
          rawCats.push({ id: sanitizeId(k, 'co'), title: fallbackTitle });
          seenCatIds.add(k);
        }
      });
    }
    const closeout = {};
    rawCats.forEach(c => {
      closeout[c.id] = Array.isArray(entry.closeout?.[c.id]) ? entry.closeout[c.id].map(String) : [];
    });
    const blueprint = Array.isArray(entry.blueprint) && entry.blueprint.length > 0
      ? entry.blueprint.map((b, i) => ({ title: String(b?.title ?? NIANCE_DEFAULT_BLUEPRINT_TITLES[i] ?? `維度 ${i + 1}`), content: String(b?.content || '') }))
      : def.blueprint;
    const fields = (entry.fields && typeof entry.fields === 'object' && !Array.isArray(entry.fields)) ? { ...entry.fields } : {};
    const tags = Array.isArray(entry.tags) && entry.tags.length > 0
      ? entry.tags.filter(t => t && t.name).map(t => ({ id: sanitizeId(t.id, 'tag'), name: String(t.name).trim(), color: sanitizeHexColor(t.color) || '#D50000' }))
      : def.tags;
    const calendar = (entry.calendar && typeof entry.calendar === 'object' && !Array.isArray(entry.calendar)) ? { ...entry.calendar } : {};
    out[yr] = { review, closeoutCategories: rawCats, closeout, blueprint, fields, tags, calendar };
  });
  return out;
}
async function saveData() { return idbSet('activities', activities); }
async function saveCategories() { return idbSet('categories', categories); }
async function saveCategoryConfigs() { return idbSet('categoryConfigs', categoryConfigs); }
async function saveCustomColors() { return idbSet('customColors', customColors); }
async function saveDDays() { return idbSet('ddays', ddays); }
async function saveGoals() { return idbSet('goals', goals); }
async function saveYearGrid() { return idbSet('yearGrid', yearGridItems); }
function nianceSave() {
  if (nianceSaveTimer) { clearTimeout(nianceSaveTimer); nianceSaveTimer = null; }
  return idbSet('nianceByYear', nianceByYear);
}
function nianceSaveDebounced(delay = 350) {
  if (nianceSaveTimer) clearTimeout(nianceSaveTimer);
  nianceSaveTimer = setTimeout(() => { nianceSaveTimer = null; idbSet('nianceByYear', nianceByYear); }, delay);
}
function flushNianceSave() {
  if (nianceSaveTimer) { clearTimeout(nianceSaveTimer); nianceSaveTimer = null; idbSet('nianceByYear', nianceByYear); }
}

async function loadData() {
  const a = await idbGet('activities'), c = await idbGet('categories'), cc = await idbGet('categoryConfigs'), col = await idbGet('customColors'), d = await idbGet('ddays'), g = await idbGet('goals'), yg = await idbGet('yearGrid'), ny = await idbGet('nianceByYear');
  activities = Array.isArray(a) ? a.map(normalizeActivityItem).filter(Boolean) : [];
  categories = Array.isArray(c) && c.length ? c.filter(x => typeof x === 'string' && x.trim()) : [...DEFAULT_CATEGORIES];
  categoryConfigs = normalizeCategoryConfigs(cc);
  customColors = Array.isArray(col) ? col.map(sanitizeHexColor).filter(Boolean) : [];
  ddays = Array.isArray(d) ? d.map(normalizeDDayItem).filter(Boolean) : [];
  goals = Array.isArray(g) ? g.map(normalizeGoalItem).filter(Boolean) : [];
  yearGridItems = Array.isArray(yg) ? yg.map(normalizeYearGridItem).filter(Boolean) : [];
  nianceByYear = normalizeNianceByYear(ny);
  await preloadAndMigrateActivityImages();
}
