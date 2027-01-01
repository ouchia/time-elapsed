// --- NIANCE (年冊 - 完整邏輯) ---
function nianceCreateDefaultData() { return { review: Array.from({ length: 12 }, () => []), closeout: { worked: [], didnt: [], great: [], yucky: [] }, blueprint: NIANCE_DEFAULT_BLUEPRINT_TITLES.map(t => ({ title: t, content: '' })), fields: {}, tags: [{ id: 'misogi', name: '核心挑戰', color: '#D50000' }, { id: 'adventure', name: '迷你冒險', color: '#F4511E' }, { id: 'habit', name: '習慣啟動', color: '#0B8043' }], calendar: {} }; }
function nianceGetData() { const k = String(nianceTargetYear); if (!nianceByYear[k]) nianceByYear[k] = nianceCreateDefaultData(); return nianceByYear[k]; }
function nianceParseSortKey(item) { const r = (typeof item === 'object' && item.range) ? String(item.range) : ''; const m = r.match(/(\d{1,2})\/(\d{1,2})/); return m ? Number(m[1]) * 100 + Number(m[2]) : 9999; }
function nianceSortReviewMonth(mIdx) { const arr = nianceGetData().review[mIdx]; if (Array.isArray(arr)) arr.sort((a, b) => nianceParseSortKey(a) - nianceParseSortKey(b)); }
function nianceUpdateHeaderYear() { const el = document.getElementById('niance-year-label'); if (el) el.innerText = (nianceCurrentTab === 1 || nianceCurrentTab === 2) ? (nianceTargetYear - 1) : nianceTargetYear; }
function nianceChangeYear(delta) { nianceTargetYear += delta; nianceUpdateHeaderYear(); renderNianceView(); }
function nianceClearSearch() { const inp = document.getElementById('nianceSearchInput'); if (inp) inp.value = ''; nianceRenderSearchResults(''); }
function nianceRenderSearchResults(q = '') {
  const box = document.getElementById('nianceSearchResultBox'), list = document.getElementById('nianceSearchResultList'), clr = document.getElementById('clearNianceSearchBtn'); if (!box || !list) return;
  const s = q.trim().toLowerCase(); if (!s) { box.classList.add('hidden'); clr?.classList.add('hidden'); list.innerHTML = ''; return; }
  clr?.classList.remove('hidden'); box.classList.remove('hidden');
  const d = nianceGetData(), res = [];
  d.review.forEach((items, m) => (items || []).forEach(it => { const t = typeof it === 'string' ? it : `${it.range ? it.range + ' ' : ''}${it.text}`; if (t.toLowerCase().includes(s)) res.push({ tab: 1, tag: `回顧・${m + 1} 月`, text: t }); }));
  NIANCE_CLOSEOUT_QUADRANTS.forEach(quad => (d.closeout[quad.id] || []).forEach(it => { if ((it || '').toLowerCase().includes(s)) res.push({ tab: 2, tag: `收獲・${quad.title}`, text: it }); }));
  d.blueprint.forEach((b, i) => { if ((b.title || '').toLowerCase().includes(s) || (b.content || '').toLowerCase().includes(s)) res.push({ tab: 3, tag: `藍圖・${b.title || `維度 ${i + 1}`}`, text: b.content || b.title }); });
  Object.entries(d.fields || {}).forEach(([k, v]) => {
    if (v && String(v).toLowerCase().includes(s)) {
      let label = '出擊';
      if (k.startsWith('misogi')) label = '出擊・Misogi';
      else if (k.startsWith('adv_')) label = `出擊・冒險 ${Number(k.split('_')[1]) + 1}`;
      else if (k.startsWith('hab_')) label = `出擊・習慣 Q${Number(k.split('_')[1]) + 1}`;
      res.push({ tab: 4, tag: label, text: String(v) });
    }
  });
  d.tags.forEach(t => {
    if ((t.name || '').toLowerCase().includes(s)) {
      const count = Object.values(d.calendar).filter(v => v === t.id).length;
      res.push({ tab: 5, tag: '日曆標記', text: `${t.name}（${count} 天）` });
    }
  });
  document.getElementById('nianceSearchResultTitle').innerText = `「${q.trim()}」搜尋結果`;
  document.getElementById('nianceSearchResultBadge').innerText = `${res.length} 項`;
  list.innerHTML = res.length ? res.map(r => `<button type="button" onclick="nianceSwitchTab(${r.tab})" class="w-full p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-left hover:border-blue-400 transition"><div class="text-[10px] font-bold text-blue-600 dark:text-blue-400 mb-0.5">${escapeHTML(r.tag)}</div><div class="text-xs break-words">${escapeHTML(r.text)}</div></button>`).join('') : '<div class="py-3 text-center text-xs text-neutral-400">找不到相符內容</div>';
}
function nianceRenderActiveTab() {
  if (nianceCurrentTab === 1) nianceRenderReview();
  else if (nianceCurrentTab === 2) nianceRenderCloseout();
  else if (nianceCurrentTab === 3) nianceRenderBlueprint();
  else if (nianceCurrentTab === 4) { nianceRenderOffenseGrids(); nianceBindFields(); }
  else if (nianceCurrentTab === 5) { nianceRenderNewTagPalette(); nianceRenderTagsToolbar(); nianceRenderCalendar(); }
}
function nianceSwitchTab(n) {
  nianceCurrentTab = n;
  nianceUpdateHeaderYear();
  document.querySelectorAll('.niance-tab-content').forEach(el => el.classList.add('hidden'));
  document.getElementById(`niance-tab-${n}`)?.classList.remove('hidden');
  document.querySelectorAll('.niance-tab-btn').forEach(b => {
    const on = Number(b.dataset.ntab) === n;
    b.className = `niance-tab-btn flex-1 py-1.5 rounded-lg text-center transition ${on ? 'bg-white dark:bg-white text-neutral-950 shadow-sm font-bold' : 'text-neutral-500 font-semibold'}`;
  });
  nianceRenderActiveTab();
}
function nianceToggleReviewInputPanel() { const p = document.getElementById('niance-rev-input-panel'), c = document.getElementById('niance-rev-collapse-caret'); if (!p) return; const h = p.classList.toggle('hidden'); if (c) c.className = `ph ph-caret-${h ? 'right' : 'down'} text-neutral-400 text-xs transition-transform`; }
function nianceJumpToReviewMonth(m) {
  nianceSelectedReviewMonth = m;
  nianceRenderReviewMonthNav();
  document.getElementById(`niance-review-month-${m}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function nianceRenderReviewMonthNav() {
  const nav = document.getElementById('niance-review-month-nav'); if (!nav) return;
  const d = nianceGetData();
  nav.innerHTML = d.review.map((items, m) => {
    const isSelected = nianceSelectedReviewMonth === m;
    const hasItems = items && items.length > 0;
    const cls = isSelected
      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-neutral-900 dark:border-white font-bold shadow-xs'
      : (hasItems
          ? 'bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border-neutral-200/80 dark:border-neutral-800 font-semibold'
          : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-400 border-transparent hover:text-neutral-700');
    return `<button type="button" onclick="nianceJumpToReviewMonth(${m})" class="px-2.5 py-1 rounded-lg text-[11px] font-mono shrink-0 border transition ${cls}">${m + 1}月</button>`;
  }).join('');
}
function nianceRenderReview() {
  const c = document.getElementById('niance-review-grid'); if (!c) return;
  const d = nianceGetData(); d.review.forEach((_, i) => nianceSortReviewMonth(i));
  nianceRenderReviewMonthNav();
  c.innerHTML = d.review.map((items, m) => `<div id="niance-review-month-${m}" class="scroll-mt-12 bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-3"><div class="text-xs font-bold mb-2">${m + 1} 月</div><ul class="space-y-1.5 min-h-[20px]">${items.map((it, ii) => { const txt = typeof it === 'string' ? it : it.text; const rng = (typeof it === 'object' && it.range) ? it.range : ''; return `<li class="flex items-start justify-between gap-2 text-xs text-neutral-700 dark:text-neutral-300"><span class="flex items-start gap-1.5 leading-relaxed min-w-0"><span class="text-neutral-400">•</span><span class="break-words">${rng ? `<span class="inline-block px-1 py-0.5 mr-1 text-[10px] font-medium bg-neutral-200/70 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 rounded">${escapeHTML(rng)}</span>` : ''}${escapeHTML(txt)}</span></span><span class="flex items-center gap-0.5 shrink-0"><button type="button" onclick="nianceOpenLinkCloseoutModal(${m},${ii})" title="關聯至收獲" class="text-neutral-400 hover:text-neutral-900 dark:hover:text-white px-1 text-[11px]">↗</button><button type="button" onclick="nianceRemoveReviewItem(${m},${ii})" class="text-neutral-400 hover:text-red-500 px-1">×</button></span></li>`; }).join('')}</ul></div>`).join('');
}
function nianceResolveDateRangeMonth(s, e) {
  if (isNaN(s.getTime())) return { monthIdx: 0, range: '' };
  const validE = (e && !isNaN(e.getTime())) ? e : s;
  const d1 = s <= validE ? s : validE, d2 = s <= validE ? validE : s;
  const counts = {}, cur = new Date(d1);
  let steps = 0;
  while (cur <= d2 && steps < 400) {
    const m = cur.getMonth();
    counts[m] = (counts[m] || 0) + 1;
    cur.setDate(cur.getDate() + 1);
    steps++;
  }
  let best = d1.getMonth(), max = -1;
  for (const m in counts) if (counts[m] > max) { max = counts[m]; best = Number(m); }
  const sStr = `${d1.getMonth() + 1}/${d1.getDate()}`, eStr = `${d2.getMonth() + 1}/${d2.getDate()}`;
  return { monthIdx: best, range: sStr === eStr ? sStr : `${sStr}-${eStr}` };
}
function nianceAddUnifiedReview() {
  const sv = document.getElementById('niance-rev-start')?.value || '', ev = document.getElementById('niance-rev-end')?.value || '';
  const inp = document.getElementById('niance-rev-text'), text = inp ? inp.value.trim() : ''; if (!text) return;
  let mIdx = 0, range = '';
  if (sv) {
    const s = new Date(sv + 'T00:00:00'), e = ev ? new Date(ev + 'T00:00:00') : s;
    const resolved = nianceResolveDateRangeMonth(s, e);
    mIdx = resolved.monthIdx;
    range = resolved.range;
  }
  nianceGetData().review[mIdx].push({ text, range }); nianceSortReviewMonth(mIdx);
  inp.value = ''; nianceSave(); nianceRenderReview();
}
function nianceRemoveReviewItem(m, i) { nianceGetData().review[m].splice(i, 1); nianceSave(); nianceRenderReview(); }
function nianceCopyReviewText() { const ls = []; nianceGetData().review.forEach((items, m) => { if (!items.length) return; ls.push(`${m + 1}月`); items.forEach(it => ls.push(`- ${typeof it === 'string' ? it : `${it.range ? it.range + ' ' : ''}${it.text}`}`)); ls.push(''); }); copyTextToClipboard(ls.join('\n').trim() || '尚無回顧紀錄', '已複製純文字回顧'); }
function nianceOpenImportReviewModal() { document.getElementById('niance-import-review-text').value = ''; document.getElementById('nianceImportReviewModal')?.classList.remove('hidden'); }
function nianceCloseImportReviewModal() { document.getElementById('nianceImportReviewModal')?.classList.add('hidden'); }
function nianceParseAndImportReview() {
  const raw = document.getElementById('niance-import-review-text')?.value || '';
  const data = nianceGetData(); let curM = 0, added = 0;
  function resolveDate(m1, d1, m2, d2) {
    const yr = nianceTargetYear - 1;
    return nianceResolveDateRangeMonth(new Date(yr, m1 - 1, d1), new Date(yr, m2 - 1, d2));
  }
  raw.split(/\r?\n/).forEach(line => {
    const t = line.trim(); if (!t) return;
    const mh = t.match(/^(?:[#*\s]*)(?:\d{4}\s*年\s*)?(\d{1,2})\s*月\s*[:：]?$/);
    if (mh) { const m = Number(mh[1]); if (m >= 1 && m <= 12) curM = m - 1; return; }
    let cl = t.replace(/^[-*•·–—]\s*/, '').replace(/^[^：:]{1,6}[：:]\s*/, '').trim(); if (!cl) return;
    cl.split(/[；;。]+/).map(s => s.trim()).filter(Boolean).forEach(seg => {
      seg.split(/、(?![^（(]*[）)])/).map(s => s.trim()).filter(Boolean).forEach(item => {
        let range = '', tm = curM, text = item;
        const pd = item.match(/[（(]\s*(\d{1,2})\/(\d{1,2})(?:\s*[-~～–—]\s*(\d{1,2})\/(\d{1,2}))?([^）)]*)[）)]/);
        if (pd) {
          const r = resolveDate(Number(pd[1]), Number(pd[2]), Number(pd[3] || pd[1]), Number(pd[4] || pd[2]));
          tm = r.monthIdx; range = r.range; if (!pd[5].trim()) text = item.replace(pd[0], '').trim();
        }
        if (text) { data.review[tm].push({ text, range }); added++; }
      });
    });
  });
  if (added > 0) { data.review.forEach((_, idx) => nianceSortReviewMonth(idx)); nianceSave(); nianceRenderReview(); showToast(`已匯入 ${added} 筆回顧`); }
  nianceCloseImportReviewModal();
}
function nianceOpenLinkCloseoutModal(m, i) { const it = nianceGetData().review[m]?.[i]; if (!it) return; document.getElementById('niance-link-co-text').value = (typeof it === 'string' ? it : `${it.range ? it.range + ' ' : ''}${it.text}`).trim(); document.getElementById('nianceLinkCloseoutModal')?.classList.remove('hidden'); }
function nianceCloseLinkCloseoutModal() { document.getElementById('nianceLinkCloseoutModal')?.classList.add('hidden'); }
function nianceConfirmLinkCloseout() { const q = document.getElementById('niance-link-co-quadrant').value, t = document.getElementById('niance-link-co-text').value.trim(); if (!t) return; nianceGetData().closeout[q].push(t); nianceSave(); nianceRenderCloseout(); nianceCloseLinkCloseoutModal(); showToast('已新增至收獲'); }
function nianceAddTopCloseout() { const q = document.getElementById('niance-co-top-quadrant').value, inp = document.getElementById('niance-co-top-text'), v = inp?.value.trim(); if (!v) return; nianceGetData().closeout[q].push(v); inp.value = ''; inp.style.height = '32px'; nianceSave(); nianceRenderCloseout(); }
function nianceRenderCloseout() { const c = document.getElementById('niance-closeout-grid'); if (!c) return; const d = nianceGetData(); c.innerHTML = NIANCE_CLOSEOUT_QUADRANTS.map(q => `<div class="p-3.5 min-h-[100px]"><div class="text-xs font-bold mb-2">${escapeHTML(q.title)}</div><ul class="space-y-1.5">${(d.closeout[q.id] || []).map((it, i) => `<li class="flex items-start justify-between gap-2 text-xs text-neutral-700 dark:text-neutral-300"><span class="flex items-start gap-1.5"><span class="text-neutral-400">•</span><span>${escapeHTML(it)}</span></span><button type="button" onclick="nianceRemoveCloseoutItem('${q.id}',${i})" class="text-neutral-400 hover:text-red-500 px-1 shrink-0">×</button></li>`).join('')}</ul></div>`).join(''); }
function nianceRemoveCloseoutItem(q, i) { nianceGetData().closeout[q].splice(i, 1); nianceSave(); nianceRenderCloseout(); }
function nianceRenderBlueprintOverview() { const el = document.getElementById('niance-blueprint-overview'); if (!el) return; el.innerHTML = nianceGetData().blueprint.map((b, i) => `<button type="button" onclick="nianceJumpToBlueprintCard(${i})" class="px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-900 dark:hover:border-white transition">${escapeHTML(b.title || `維度 ${i + 1}`)}</button>`).join(''); }
function nianceJumpToBlueprintCard(i) { const c = document.getElementById(`niance-bp-card-${i}`); if (!c) return; c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('ring-2', 'ring-blue-500'); setTimeout(() => c.classList.remove('ring-2', 'ring-blue-500'), 1000); }
function nianceRenderBlueprint() {
  nianceRenderBlueprintOverview();
  const c = document.getElementById('niance-blueprint-grid'); if (!c) return;
  c.innerHTML = nianceGetData().blueprint.map((b, i) => `<div id="niance-bp-card-${i}" class="break-inside-avoid mb-2.5 scroll-mt-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-3 flex flex-col transition-shadow"><input type="text" value="${escapeHTML(b.title)}" oninput="nianceUpdateBlueprint(${i},'title',this.value)" class="w-full font-bold text-xs bg-transparent border-b border-transparent focus:border-neutral-300 pb-1 mb-1.5 focus:outline-none"><textarea rows="1" oninput="this.style.height='auto'; this.style.height=Math.max(48,this.scrollHeight)+'px'; nianceUpdateBlueprint(${i},'content',this.value)" placeholder="寫下目標..." class="niance-bp-textarea w-full min-h-[48px] text-xs leading-relaxed bg-transparent resize-none overflow-hidden focus:outline-none">${escapeHTML(b.content)}</textarea></div>`).join('');
  c.querySelectorAll('.niance-bp-textarea').forEach(ta => {
    ta.style.height = 'auto';
    ta.style.height = Math.max(48, ta.scrollHeight) + 'px';
  });
}
function nianceUpdateBlueprint(i, f, v) { nianceGetData().blueprint[i][f] = v; if (f === 'title') nianceRenderBlueprintOverview(); nianceSaveDebounced(); }
function nianceRenderOffenseGrids() { const a = document.getElementById('niance-adventures-grid'); if (a) a.innerHTML = ['1-2月', '3-4月', '5-6月', '7-8月', '9-10月', '11-12月'].map((l, i) => `<div class="bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-3 flex items-start space-x-2.5"><div class="w-6 h-6 rounded-full border border-neutral-900 dark:border-white flex items-center justify-center text-[11px] font-bold shrink-0">${i + 1}</div><div class="flex-1 min-w-0"><div class="text-[10px] text-neutral-400">${l}</div><input type="text" data-niance-key="adv_${i}" placeholder="輸入內容..." class="w-full text-sm bg-transparent focus:outline-none"></div></div>`).join(''); const h = document.getElementById('niance-habits-grid'); if (h) h.innerHTML = ['Q1', 'Q2', 'Q3', 'Q4'].map((l, i) => `<div class="bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-3 flex items-start space-x-2.5"><div class="w-6 h-6 rounded border border-neutral-900 dark:border-white flex items-center justify-center text-[10px] font-bold shrink-0">${l}</div><input type="text" data-niance-key="hab_${i}" placeholder="輸入習慣..." class="w-full text-sm bg-transparent mt-0.5 focus:outline-none"></div>`).join(''); }
function nianceBindFields() { const d = nianceGetData(); document.querySelectorAll('[data-niance-key]').forEach(el => { const k = el.dataset.nianceKey; el.value = d.fields[k] || ''; el.oninput = e => { nianceGetData().fields[k] = e.target.value; nianceSaveDebounced(); }; }); }
function nianceRenderNewTagPalette() { const el = document.getElementById('niance-new-tag-palette'); if (!el) return; el.innerHTML = GOOGLE_CALENDAR_COLORS.map(c => `<button type="button" onclick="nianceSelectedNewTagColor='${c.hex}';nianceRenderNewTagPalette();" style="background:${c.hex}" class="w-4 h-4 rounded-full transition ${nianceSelectedNewTagColor === c.hex ? 'ring-2 ring-offset-1 ring-neutral-900 dark:ring-white scale-110' : 'opacity-80'}"></button>`).join(''); }
function nianceRenderTagsToolbar() { const tb = document.getElementById('niance-tags-toolbar'); if (!tb) return; const d = nianceGetData(); tb.innerHTML = d.tags.map(t => `<button type="button" onclick="${nianceTagEditMode ? `nianceOpenEditTagModal('${escapeInlineArg(t.id)}')` : `nianceSelectBrush('${escapeInlineArg(t.id)}')`}" class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${nianceTagEditMode ? 'border-dashed border-neutral-400' : (!nianceTagEditMode && nianceCurrentBrush === t.id ? 'border-neutral-900 dark:border-white font-bold' : 'border-neutral-200 dark:border-neutral-700')}"><span class="w-2.5 h-2.5 rounded-full mr-1.5" style="background:${t.color}"></span>${escapeHTML(t.name)}</button>`).join('') + `<button type="button" onclick="nianceTagEditMode=false;nianceSelectBrush('clear')" class="px-2.5 py-1 rounded-full text-xs border border-neutral-200 dark:border-neutral-700 text-neutral-400">清除</button><button type="button" onclick="nianceTagEditMode=!nianceTagEditMode;nianceRenderTagsToolbar();" class="w-7 h-7 inline-flex items-center justify-center rounded-full border ${nianceTagEditMode ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950' : 'border-neutral-200 dark:border-neutral-700 text-neutral-500'}"><i class="ph ph-pencil-simple text-xs"></i></button>`; }
function nianceSelectBrush(id) { nianceCurrentBrush = id; nianceRenderTagsToolbar(); }
function nianceAddCustomTag() { const inp = document.getElementById('niance-new-tag-input'), n = inp?.value.trim(); if (!n) return; const id = 'tag_' + Date.now(); nianceGetData().tags.push({ id, name: n, color: nianceSelectedNewTagColor }); inp.value = ''; nianceCurrentBrush = id; nianceSave(); nianceRenderTagsToolbar(); nianceUpdateCalendarStats(); }
function nianceRenderEditTagPalette() { const el = document.getElementById('niance-edit-tag-palette'); if (!el) return; el.innerHTML = GOOGLE_CALENDAR_COLORS.map(c => `<button type="button" onclick="nianceEditingTagColor='${c.hex}';nianceRenderEditTagPalette();" style="background:${c.hex}" class="w-5 h-5 rounded-full ${nianceEditingTagColor === c.hex ? 'ring-2 ring-offset-1 ring-neutral-900 dark:ring-white scale-110' : 'opacity-80'}"></button>`).join(''); }
function nianceOpenEditTagModal(id) { const t = nianceGetData().tags.find(x => x.id === id); if (!t) return; nianceEditingTagId = id; nianceEditingTagColor = t.color; document.getElementById('niance-edit-tag-name').value = t.name; nianceRenderEditTagPalette(); document.getElementById('nianceEditTagModal')?.classList.remove('hidden'); }
function nianceCloseEditTagModal() { nianceEditingTagId = null; document.getElementById('nianceEditTagModal')?.classList.add('hidden'); }
function nianceSaveEditTag() { const t = nianceGetData().tags.find(x => x.id === nianceEditingTagId), n = document.getElementById('niance-edit-tag-name').value.trim(); if (t && n) { t.name = n; t.color = nianceEditingTagColor; nianceSave(); nianceRenderTagsToolbar(); nianceRenderCalendar(); } nianceCloseEditTagModal(); }
function nianceDeleteEditingTag() {
  const d = nianceGetData();
  d.tags = d.tags.filter(t => t.id !== nianceEditingTagId);
  Object.keys(d.calendar).forEach(k => { if (d.calendar[k] === nianceEditingTagId) delete d.calendar[k]; });
  if (nianceCurrentBrush === nianceEditingTagId) nianceCurrentBrush = d.tags[0]?.id || 'clear';
  nianceSave(); nianceRenderTagsToolbar(); nianceRenderCalendar(); nianceCloseEditTagModal();
}
function nianceRenderCalendar() { const c = document.getElementById('niance-calendar-grid'); if (!c) return; const d = nianceGetData(), tm = {}; d.tags.forEach(t => tm[t.id] = t); const wh = ['S', 'M', 'T', 'W', 'T', 'F', 'S']; let h = ''; for (let m = 0; m < 12; m++) { const days = new Date(nianceTargetYear, m + 1, 0).getDate(), f = new Date(nianceTargetYear, m, 1).getDay(); h += `<div class="bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-2"><div class="text-[11px] font-bold mb-1.5">${m + 1} 月</div><div class="grid grid-cols-7 gap-0.5 mb-0.5">${wh.map((w, i) => `<div class="text-[8px] font-bold text-center ${(i === 0 || i === 6) ? 'text-rose-400' : 'text-neutral-400'}">${w}</div>`).join('')}</div><div class="grid grid-cols-7 gap-0.5">${'<div class="h-5"></div>'.repeat(f)}`; for (let day = 1; day <= days; day++) { const dow = (f + day - 1) % 7, isW = dow === 0 || dow === 6, k = `${nianceTargetYear}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, tag = tm[d.calendar[k]]; h += `<button type="button" onclick="nianceToggleDate('${k}')" style="${tag ? `background:${tag.color}` : ''}" class="h-5 rounded text-[9px] flex items-center justify-center ${tag ? 'text-white font-bold' : (isW ? 'bg-neutral-100 dark:bg-neutral-800/60 text-neutral-400' : 'bg-white dark:bg-neutral-800')}">${day}</button>`; } h += `</div></div>`; } c.innerHTML = h; nianceUpdateCalendarStats(); }
function nianceToggleDate(k) { const d = nianceGetData(); if (nianceCurrentBrush === 'clear' || d.calendar[k] === nianceCurrentBrush) delete d.calendar[k]; else d.calendar[k] = nianceCurrentBrush; nianceSave(); nianceRenderCalendar(); }
function nianceUpdateCalendarStats() { const el = document.getElementById('niance-calendar-stats'); if (!el) return; const d = nianceGetData(), cnt = {}; d.tags.forEach(t => cnt[t.id] = 0); Object.values(d.calendar).forEach(v => { if (cnt[v] !== undefined) cnt[v]++; }); el.innerHTML = d.tags.map(t => `<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:${t.color}"></span>${escapeHTML(t.name)}：<strong>${cnt[t.id] || 0}</strong></span>`).join(''); }
function renderNianceView() {
  nianceSwitchTab(nianceCurrentTab);
  nianceRenderSearchResults(document.getElementById('nianceSearchInput')?.value || '');
}
