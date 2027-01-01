// --- Dictionary (完整修復) ---
function switchDictSubTab(subTab) {
  dictSubTab = subTab;
  const activeTabClass = 'flex-1 py-1.5 rounded-lg text-center transition bg-white dark:bg-white text-neutral-950 dark:text-neutral-950 shadow-sm font-bold';
  const inactiveTabClass = 'flex-1 py-1.5 rounded-lg text-center transition text-neutral-500 dark:text-neutral-400 font-semibold';
  const bItems = document.getElementById('dictSubTabItems');
  const bCats = document.getElementById('dictSubTabCategories');
  const bArch = document.getElementById('dictSubTabArchived');
  if (bItems) bItems.className = subTab === 'items' ? activeTabClass : inactiveTabClass;
  if (bCats) bCats.className = subTab === 'categories' ? activeTabClass : inactiveTabClass;
  if (bArch) bArch.className = subTab === 'archived' ? activeTabClass : inactiveTabClass;
  document.getElementById('dictItemsPanel')?.classList.toggle('hidden', subTab !== 'items');
  document.getElementById('dictCategoriesPanel')?.classList.toggle('hidden', subTab !== 'categories');
  document.getElementById('dictArchivedPanel')?.classList.toggle('hidden', subTab !== 'archived');
  document.getElementById('dictSearchBarContainer')?.classList.toggle('hidden', subTab === 'categories');
  renderDictionaryView(document.getElementById('dictSearchInput')?.value || '');
  if (typeof saveNavState === 'function') saveNavState();
}

function toggleDictItemSubItemsExpand(activityId) {
  if (expandedDictSubItemIds.has(activityId)) expandedDictSubItemIds.delete(activityId);
  else expandedDictSubItemIds.add(activityId);
  renderDictionaryView(document.getElementById('dictSearchInput')?.value || '');
}

async function unarchiveSubItemFromDict(activityId, subItemId) {
  const act = activities.find(a => a.id === activityId);
  const sub = act?.subItems?.find(s => s.id === subItemId);
  if (!sub) return;
  sub.isArchived = false;
  await saveData();
  refreshAll();
  showToast(`已解封細項「${sub.content}」`);
}

function requestDeleteSubItemFromDict(activityId, subItemId) {
  const act = activities.find(a => a.id === activityId);
  const sub = act?.subItems?.find(s => s.id === subItemId);
  if (!sub) return;
  triggerConfirm('刪除細項', `確定要從「${act.name}」永久刪除細項「${sub.content}」嗎？（已記錄的歷史備註不受影響）`, async () => {
    act.subItems = act.subItems.filter(s => s.id !== subItemId);
    await saveData();
    refreshAll();
    showToast(`已刪除細項「${sub.content}」`);
  });
}

async function addNewCategory() {
  const inp = document.getElementById('newCategoryInput');
  const v = inp ? inp.value.trim() : '';
  if (!v) return;
  if (categories.includes(v)) { showToast('該分類已存在'); return; }
  categories.push(v);
  await saveCategories();
  inp.value = '';
  refreshAll();
  showToast(`已建立分類「${v}」`);
}

async function toggleHideActivity(id) {
  const a = activities.find(x => x.id === id);
  if (!a) return;
  a.isHiddenOnHome = !a.isHiddenOnHome;
  if (a.isHiddenOnHome && expandedItemId === id) expandedItemId = null;
  await saveData();
  refreshAll();
  showToast(a.isHiddenOnHome ? `已於河道隱藏「${a.name}」` : `已恢復「${a.name}」於河道顯示`, a.isHiddenOnHome ? 'ph-eye-slash' : 'ph-eye');
}

async function toggleArchiveActivity(id) {
  const a = activities.find(x => x.id === id);
  if (!a) return;
  a.isArchived = !a.isArchived;
  await saveData();
  refreshAll();
  showToast(a.isArchived ? `已封存「${a.name}」` : `已取消封存「${a.name}」`);
}

function requestDeleteActivity(id) {
  const a = activities.find(x => x.id === id);
  if (!a) return;
  triggerConfirm('刪除整個事項', `確定要將「${a.name}」及其所有歷史紀錄全部刪除嗎？`, async () => {
    const imgRefs = (a.history || []).map(h => h.image).filter(isImageRef);
    await Promise.all(imgRefs.map(idbDeleteImageBlob));
    activities = activities.filter(x => x.id !== id);
    let goalsChanged = false;
    goals.forEach(g => {
      if (Array.isArray(g.activityTargets) && g.activityTargets.some(t => t.activityId === id)) {
        g.activityTargets = g.activityTargets.filter(t => t.activityId !== id);
        g.activityIds = g.activityTargets.map(t => t.activityId);
        goalsChanged = true;
      } else if (Array.isArray(g.activityIds) && g.activityIds.includes(id)) {
        g.activityIds = g.activityIds.filter(aid => aid !== id);
        goalsChanged = true;
      }
    });
    if (expandedItemId === id) expandedItemId = null;
    if (focusedHeatmapActivityId === id) focusedHeatmapActivityId = null;
    await (goalsChanged ? Promise.all([saveData(), saveGoals()]) : saveData());
    refreshAll();
    showToast(`已刪除「${a.name}」`);
  });
}

function requestDeleteCategory(catName) {
  triggerConfirm('刪除分類', `確定要刪除「${catName}」分類嗎？相關事項不會被刪除，僅會移除此分類標籤。`, async () => {
    categories = categories.filter(c => c !== catName);
    delete categoryConfigs[catName];
    activities.forEach(a => { if (Array.isArray(a.categories)) a.categories = a.categories.filter(c => c !== catName); });
    if (selectedHomeCategory === catName) selectedHomeCategory = 'ALL';
    if (reportSelectedCalCategory === catName) reportSelectedCalCategory = 'ALL';
    await Promise.all([saveCategories(), saveCategoryConfigs(), saveData()]);
    refreshAll();
    showToast('分類已刪除');
  });
}

function renderDictionaryView(filterQuery = '') {
  const q = filterQuery.trim().toLowerCase();
  document.getElementById('clearDictSearchBtn')?.classList.toggle('hidden', !q);

  const activeList = document.getElementById('dictActiveList');
  const activeCountBadge = document.getElementById('dictActiveCountBadge');
  if (dictSubTab === 'items' && activeList) {
    activeList.innerHTML = '';
    let activeItems = activities.filter(a => !a.isArchived);
    if (q) {
      activeItems = activeItems.filter(a =>
        a.name.toLowerCase().includes(q) ||
        (a.categories || []).some(c => c.toLowerCase().includes(q)) ||
        (a.subItems || []).some(s => !s.isArchived && (s.content || '').toLowerCase().includes(q)) ||
        (a.history || []).some(h => (h.note || '').toLowerCase().includes(q))
      );
    }
    if (activeCountBadge) activeCountBadge.innerText = `${activeItems.length} 項`;
    if (activeItems.length === 0 && dictSubTab === 'items') {
      activeList.innerHTML = '<div class="py-8 text-center text-xs text-neutral-400">沒有符合的事項</div>';
    } else {
      const btnCls = 'w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 text-xs transition flex items-center justify-center leading-none flex-shrink-0';
      activeItems.forEach(item => {
        const isHiddenItem = Boolean(item.isHiddenOnHome);
        const row = document.createElement('div');
        row.className = `p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border ${isHiddenItem ? 'border-dashed' : ''} border-neutral-200/80 dark:border-neutral-800 space-y-2 transition`;
        const catPills = (item.categories && item.categories.length > 0)
          ? item.categories.map(c => `<span class="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">${escapeHTML(c)}</span>`).join('')
          : '<span class="text-[10px] text-neutral-400">無分類</span>';
        const activeSubItems = (item.subItems || []).filter(s => !s.isArchived);
        const isSubExpanded = expandedDictSubItemIds.has(item.id);
        const subBadge = activeSubItems.length > 0
          ? `<button type="button" onclick="toggleDictItemSubItemsExpand('${item.id}')" class="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-semibold inline-flex items-center gap-0.5"><span>${activeSubItems.length} 細項</span><i class="ph ${isSubExpanded ? 'ph-caret-up' : 'ph-caret-down'} text-[10px]"></i></button>`
          : '';
        const latestTime = getLatestTimestamp(item);
        const colorDot = item.color ? `<span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background-color:${item.color}"></span>` : '';
        const expandedSubItemsHTML = (isSubExpanded && activeSubItems.length > 0)
          ? `<div class="pt-2 border-t border-neutral-200/60 dark:border-neutral-800 space-y-1">${activeSubItems.map(sub => {
              const dateSpan = (sub.startDate || sub.endDate) ? `<span class="text-[10px] font-mono text-neutral-400 ml-1.5">${sub.startDate ? sub.startDate.replace(/-/g, '/') : '未設'} ~ ${sub.endDate ? sub.endDate.replace(/-/g, '/') : '進行中'}</span>` : '';
              return `<div class="py-1 px-2 rounded-lg bg-white dark:bg-neutral-800/80 border border-neutral-100 dark:border-neutral-700/70 text-[11px] truncate"><span class="font-medium">${escapeHTML(sub.content)}</span>${dateSpan}</div>`;
            }).join('')}</div>`
          : '';
        row.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-1.5 flex-wrap">${colorDot}<span class="font-bold text-xs text-neutral-900 dark:text-neutral-100">${escapeHTML(item.name)}</span>${catPills}${subBadge}</div>
              ${latestTime ? `<div class="text-[11px] font-mono text-neutral-400">最後記錄: ${formatPreciseDate(latestTime)}</div>` : ''}
            </div>
            <div class="flex items-center gap-1 flex-shrink-0">
              <button type="button" onclick="toggleHideActivity('${item.id}')" class="${btnCls}" title="${isHiddenItem ? '恢復於河道顯示' : '於河道隱藏'}"><i class="ph ${isHiddenItem ? 'ph-eye-slash' : 'ph-eye'} text-sm leading-none"></i></button>
              <button type="button" onclick="openEditItemNameModal('${item.id}')" class="${btnCls}" title="編輯項目設定"><i class="ph ph-pencil-simple text-sm leading-none"></i></button>
              <button type="button" onclick="openItemCategoryModal('${item.id}')" class="${btnCls}" title="管理分類"><i class="ph ph-tag text-sm leading-none"></i></button>
              <button type="button" onclick="toggleArchiveActivity('${item.id}')" class="${btnCls}" title="封存此項目"><i class="ph ph-archive-box text-sm leading-none"></i></button>
              <button type="button" onclick="requestDeleteActivity('${item.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 hover:text-red-500 text-xs transition flex items-center justify-center leading-none flex-shrink-0" title="永久刪除"><i class="ph ph-trash text-sm leading-none"></i></button>
            </div>
          </div>
          ${expandedSubItemsHTML}`;
        activeList.appendChild(row);
      });
    }
  }

  const catCardsList = document.getElementById('dictCategoryCardsList');
  const catCountBadge = document.getElementById('dictCategoriesCountBadge');
  if (dictSubTab === 'categories' && catCardsList) {
    catCardsList.innerHTML = '';
    if (catCountBadge) catCountBadge.innerText = `${categories.length} 類`;
    if (categories.length === 0) {
      catCardsList.innerHTML = '<div class="py-8 text-center text-xs text-neutral-400">尚未建立任何分類</div>';
    } else {
      categories.forEach(cat => {
        const card = document.createElement('div');
        card.className = 'p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 space-y-2 select-none relative';
        const linkedActivities = activities.filter(a => !a.isArchived && (a.categories || []).includes(cat));
        const customFields = Array.isArray(categoryConfigs[cat]?.customFields) ? categoryConfigs[cat].customFields : [];
        const fieldsHTML = customFields.length > 0
          ? `<div class="flex items-center gap-1 flex-wrap pt-0.5"><span class="text-[10px] text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-0.5 mr-0.5"><i class="ph ph-sliders-horizontal text-[11px]"></i>欄位：</span>${customFields.map(f => `<span class="text-[10px] px-1.5 py-0.2 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">${escapeHTML(f.name)}</span>`).join('')}</div>`
          : '';
        const safeCatArg = escapeInlineArg(cat);
        card.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2"><span class="font-bold text-xs text-neutral-900 dark:text-neutral-100">${escapeHTML(cat)}</span><span class="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">${linkedActivities.length} 項</span></div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="openEditCategoryNameModal('${safeCatArg}')" class="text-[11px] text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition px-2 py-1 rounded hover:bg-neutral-200/50 dark:hover:bg-neutral-800 flex items-center gap-1" title="編輯分類名稱與自定義欄位"><i class="ph ph-pencil-simple text-xs"></i>編輯</button>
              <button type="button" onclick="requestDeleteCategory('${safeCatArg}')" class="text-[11px] text-neutral-400 hover:text-red-500 transition px-2 py-1 rounded hover:bg-neutral-200/50 dark:hover:bg-neutral-800 flex items-center gap-1" title="刪除分類"><i class="ph ph-trash text-xs"></i>刪除</button>
            </div>
          </div>
          ${fieldsHTML}
          <div class="flex items-center gap-1 flex-wrap">
            ${linkedActivities.length > 0
              ? linkedActivities.map(a => `<span class="text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 inline-flex items-center gap-1 ${a.isHiddenOnHome ? 'border-dashed' : ''}">${a.color ? `<span class="w-1.5 h-1.5 rounded-full" style="background-color:${a.color}"></span>` : ''}${escapeHTML(a.name)}${a.isHiddenOnHome ? '<i class="ph ph-eye-slash text-[10px] text-neutral-500"></i>' : ''}</span>`).join('')
              : '<span class="text-[11px] text-neutral-400">此分類暫無事項</span>'}
          </div>`;
        catCardsList.appendChild(card);
      });
    }
  }

  const archivedList = document.getElementById('dictArchivedList');
  const archivedCountBadge = document.getElementById('dictArchivedCountBadge');
  if (dictSubTab === 'archived' && archivedList) {
    archivedList.innerHTML = '';
    let archivedItems = activities.filter(a => a.isArchived);
    if (q) archivedItems = archivedItems.filter(a => a.name.toLowerCase().includes(q) || (a.categories || []).some(c => c.toLowerCase().includes(q)));
    const archivedSubItems = [];
    activities.forEach(act => {
      (act.subItems || []).forEach(sub => {
        if (sub.isArchived && (!q || (sub.content || '').toLowerCase().includes(q) || act.name.toLowerCase().includes(q) || (act.categories || []).some(c => c.toLowerCase().includes(q)))) {
          archivedSubItems.push({ activityId: act.id, activityName: act.name, activityColor: act.color || '', subItem: sub });
        }
      });
    });
    const totalArchived = archivedItems.length + archivedSubItems.length;
    if (archivedCountBadge) archivedCountBadge.innerText = `${totalArchived} 項`;
    if (totalArchived === 0) {
      archivedList.innerHTML = '<div class="py-8 text-center text-xs text-neutral-400">無封存事項或細項</div>';
    } else {
      if (archivedItems.length > 0) {
        if (archivedSubItems.length > 0) {
          const st = document.createElement('div'); st.className = 'text-[11px] font-bold text-neutral-400 px-1 pt-0.5'; st.innerText = `已封存項目 (${archivedItems.length})`; archivedList.appendChild(st);
        }
        archivedItems.forEach(item => {
          const row = document.createElement('div');
          row.className = 'p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 opacity-80';
          row.innerHTML = `<div class="min-w-0 flex-1 flex items-center gap-1.5">${item.color ? `<span class="w-2 h-2 rounded-full flex-shrink-0" style="background-color:${item.color}"></span>` : ''}<span class="font-bold text-xs truncate">${escapeHTML(item.name)}</span></div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="openEditItemNameModal('${item.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 text-neutral-600 dark:text-neutral-300 flex items-center justify-center"><i class="ph ph-pencil-simple text-sm"></i></button>
              <button type="button" onclick="toggleArchiveActivity('${item.id}')" class="px-2.5 py-1 text-xs rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold flex items-center gap-1"><i class="ph ph-arrow-counter-clockwise"></i>解封</button>
              <button type="button" onclick="requestDeleteActivity('${item.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-red-500 flex items-center justify-center"><i class="ph ph-trash text-sm"></i></button>
            </div>`;
          archivedList.appendChild(row);
        });
      }
      if (archivedSubItems.length > 0) {
        const st = document.createElement('div'); st.className = 'text-[11px] font-bold text-neutral-400 px-1 pt-2'; st.innerText = `已封存細項 (${archivedSubItems.length})`; archivedList.appendChild(st);
        archivedSubItems.forEach(({ activityId, activityName, activityColor, subItem }) => {
          const row = document.createElement('div');
          row.className = 'p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 opacity-85';
          const dateSpan = (subItem.startDate || subItem.endDate) ? `<div class="text-[10px] font-mono text-neutral-400 mt-0.5">${subItem.startDate ? subItem.startDate.replace(/-/g, '/') : '未設'} ~ ${subItem.endDate ? subItem.endDate.replace(/-/g, '/') : '進行中'}</div>` : '';
          row.innerHTML = `<div class="min-w-0 flex-1"><div class="flex items-center gap-1.5 flex-wrap"><span class="font-bold text-xs break-words">${escapeHTML(subItem.content)}</span><span class="text-[10px] px-1.5 py-0.2 rounded bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 inline-flex items-center">${activityColor ? `<span class="w-1.5 h-1.5 rounded-full inline-block mr-1" style="background-color:${activityColor}"></span>` : ''}${escapeHTML(activityName)}</span></div>${dateSpan}</div>
            <div class="flex items-center gap-1 flex-shrink-0">
              <button type="button" onclick="unarchiveSubItemFromDict('${activityId}', '${subItem.id}')" class="px-2.5 py-1 text-xs rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold flex items-center gap-1"><i class="ph ph-arrow-counter-clockwise"></i>解封</button>
              <button type="button" onclick="requestDeleteSubItemFromDict('${activityId}', '${subItem.id}')" class="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-red-500 flex items-center justify-center"><i class="ph ph-trash text-sm"></i></button>
            </div>`;
          archivedList.appendChild(row);
        });
      }
    }
  }
}

const categoryDragSort = createVerticalDragSort({
  getDrag: () => categorySortDrag,
  setDrag: v => { categorySortDrag = v; },
  placeholderClass: 'category-sort-placeholder',
  ghostClass: 'category-sort-ghost',
  scrollSpeed: 480,
  clampY: true,
  delayMs: 350,
  blockContextMenuAlways: true,
  onFinish: async (drag, commit) => {
    if (!drag.active) return;
    const toIndex = [...drag.list.children].indexOf(drag.item);
    if (commit && toIndex !== drag.fromIndex) await applyCategoryReorder(drag.fromIndex, toIndex);
    else renderCategorySortModalList();
  }
});

function openCategorySortModal() { renderCategorySortModalList(); document.getElementById('categorySortModal')?.classList.remove('hidden'); }
function closeCategorySortModal() {
  document.getElementById('categorySortModal')?.classList.add('hidden');
  categoryDragSort.finish(false);
  refreshAll();
}

function renderCategorySortModalList() {
  const list = document.getElementById('categorySortList');
  if (!list) return;
  const scrollTop = list.scrollTop;
  list.innerHTML = '';
  if (categories.length === 0) { list.innerHTML = '<div class="py-6 text-center text-xs text-neutral-400">尚未建立任何分類</div>'; return; }
  categories.forEach((cat, idx) => {
    const item = document.createElement('div');
    item.className = 'sort-item flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-700 text-xs select-none transition-all duration-150';
    item.innerHTML = `<div class="flex items-center gap-2 min-w-0"><span class="w-5 h-5 rounded-full bg-neutral-200 dark:bg-neutral-700 font-mono text-[11px] font-bold flex items-center justify-center text-neutral-600 dark:text-neutral-300 flex-shrink-0">${idx + 1}</span><span class="font-bold text-neutral-900 dark:text-neutral-100 truncate">${escapeHTML(cat)}</span></div><div class="drag-grip p-1.5 -mr-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-grab active:cursor-grabbing touch-none flex items-center justify-center" title="按住拖曳排序"><i class="ph ph-dots-six-vertical text-base font-bold"></i></div>`;
    const grip = item.querySelector('.drag-grip');
    if (grip) { grip.style.touchAction = 'none'; categoryDragSort.bindItem(item, grip, list, { fromIndex: idx }); }
    list.appendChild(item);
  });
  list.scrollTop = scrollTop;
}

async function applyCategoryReorder(fromIndex, toIndex) {
  if (fromIndex < 0 || fromIndex >= categories.length || toIndex < 0 || toIndex >= categories.length) return;
  const [moved] = categories.splice(fromIndex, 1);
  categories.splice(toIndex, 0, moved);
  await saveCategories();
  renderCategorySortModalList();
  refreshAll();
}
