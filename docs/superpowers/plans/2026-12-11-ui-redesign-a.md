# UI Redesign A (v3.0.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the whole Lucky-Uefa app in design A ("สว่าง สะอาด"): light default theme, a compact header with a ⋯ menu, a bottom nav, sidebar or pill tabs depending on screen size, one summary card, and day cards. No change to data, sync or calculation logic.

**Architecture:** Everything stays in `index.html`. The old `<style>` block (lines ~620–1145, including about 136 `body.light-mode` overrides) is replaced by a token-based stylesheet: `:root` holds the light tokens and `body.dark-mode` holds the dark ones. Only HTML markup and DOM-building functions change. Two test files are added: a Node static checker and a browser smoke suite that runs inside the app page against a mock Firebase.

**Tech Stack:** Plain HTML/CSS/JS, Chart.js 4.5.1 (unchanged), Firebase compat 9.23.0 (unchanged), Google Fonts IBM Plex Sans Thai, Node (for the static check only).

**Spec:** `docs/superpowers/specs/2026-12-11-ui-redesign-a-design.md`. Visual reference: `docs/superpowers/specs/mockups/2026-12-11-visual-direction.html` (option A, left).

## Global Constraints

- Do NOT edit: `saveDay`, `saveMonth`, `_liveEdit*`, `_recreate*`, the listener/merge in `initFirebaseDB`, `_commitPersonalExpense`, `_fbRestoreAll`, `_buildRestoreTree`, scratch save/sync functions (`_scratch*`, `saveScratch*`), auth/idle (`doLogin`, `onAuthStateChanged`, `IDLE_*`).
- Keep the render-deferral rule: no `renderAll()` while `_scratchAnyDirty()||_scratchEditorFocused()`.
- Every `id` used by JS must still exist, or every reference to it must be updated in the same task. The static check enforces this.
- Selection ids and handlers stay byte-compatible: `amt-{d}-expTotal-{nai|jen}`, `amt-{d}-personalTotal-{nai|jen}`, `amt-{d}-rem-{viewPerson}`, `amt-{d}-{itemId}-{nai|jen}`, each with `onclick` in the existing form `toggleSelAmt(event,key,type,val,day)`. `_syncSelWithDom` parses this with `/,(-?[0-9.eE+-]+),\s*\d+\)\s*$/`.
- Tokens (light / dark): `--bg #f6f7fb / #0f1115`, `--surface #ffffff / #171a21`, `--border #e5e7eb / #262a33`, `--text #1f2937 / #e5e7eb`, `--text-2 #64748b / #a1a1aa`, `--text-3 #94a3b8 / #71717a`, `--accent #4338ca / #818cf8`, `--income #059669 / #34d399`, `--expense #e11d48 / #fb7185`, `--ded #d97706 / #fbbf24`, `--nai #4338ca / #a5b4fc`, `--jen #9333ea / #d8b4fe`, `--shadow 0 1px 3px rgba(0,0,0,.06) / none`. Radii: card 16px, day card 14px, button 10px.
- Font: `'IBM Plex Sans Thai'` weights 400/500/600/700. Numbers use `font-variant-numeric: tabular-nums` (class `.num`).
- Breakpoints: phone `≤600px`, tablet `601–900px`, desktop `≥901px`.
- Theme migration: if `_lsGet('bh_theme_v3')!=='1'`, then `_lsSet('bh_theme','light')` and `_lsSet('bh_theme_v3','1')`. Default when nothing is stored is `'light'`.
- Version `3.0.0`. Branch `feat/v3.0.0-ui-redesign`. Icons stay emoji.

## Review Focus

1. **Typing in จดคร่าวๆ while a sync snapshot arrives.** The textarea must keep focus and its text. Test in Task 6: `scratch focus survives sync`.
2. **A selection across people, then switching Nai→Jen→compare.** The selection bar total must stay the same, because both people's amounts remain on the card. Test in Task 6: `selection survives view switch`.
3. **Search hides days, then you clear it.** Selections on hidden days must be kept while searching (`_syncSelWithDom` "searching" rule) and come back highlighted. Test in Task 6: `selection kept while searching`.
4. **A device that had dark stored before v3, reloaded twice.** It shows light on the first load. If you then pick dark, dark must still hold after the next reload. Test in Task 2: `theme migration runs once`.
5. **Long item and category names, and amounts ≥ ฿100,000 on a 375px phone.** No horizontal page scroll. Test in Task 6: `no horizontal overflow at 375`.

---

## Test harness conventions (used by every task)

- `node tests/static-check.js` → prints `STATIC OK` and exits 0, or lists failures and exits 1.
- Browser smoke: open `index.html` in the Browser pane, evaluate the contents of `tests/smoke.js`, then run `await __runSmoke()` → returns `{passed:n, failed:[...]}`. A task passes when `failed` is `[]`. The CDN is blocked in the preview, so `firebase`/`Chart` are absent. `tests/smoke.js` installs the mock and loads the fixture itself.
- Visual check: `resize_window` to 375×812, 768×1024 and 1280×800, then screenshot. Compare against mockup A.

### Task 1: Test harness

**Files:**
- Create: `tests/static-check.js`, `tests/smoke.js`

**Interfaces:**
- Produces:
  - `tests/static-check.js` (Node) checks: (a) every inline `<script>` parses with `new Function`; (b) every literal `getElementById('x')` / `querySelector('#x')` id appears as `id="x"` in the HTML or in a JS template string; (c) every `on*="fn(` handler name has a `function fn(` definition; (d) every class in `class="..."` (static HTML and JS template literals, ignoring `${...}` parts) has a selector in the stylesheet. Check (d) is active from Task 2 onward via the flag `--classes`.
  - `tests/smoke.js` (browser) defines:
    - `window.__installMockFirebase()`: an in-memory RTDB (`ref/child/on/off/once/set/remove/transaction/push().key`, `ServerValue.TIMESTAMP` resolved to a number) plus a fake `Chart` (constructor storing config, `destroy()`).
    - `window.__fixture()`: returns a DB with month `2569-12`, days 1/2/5 (items, one `personalExpenses`, `scratchTopics`, deducted), plus month `2569-11`. Include one item with a 120-char name and one amount of 123456.
    - `window.__boot(fixtureDb)`: installs the mock, sets `DB`, `curMonth='2569-12'`, shows `#mainApp`, then calls `bootApp`-equivalent render steps (`initCats(); buildMonthSel(); renderAll();`) and `initFirebaseDB({})`.
    - `window.__fireRemote(mutator)`: mutates the mock tree and fires `value` listeners.
    - `test(name, fn)` registry and `__runSmoke()`.

- [ ] **Step 1: Write `tests/static-check.js`** with checks a–c (d behind `--classes`).
- [ ] **Step 2: Run** `node tests/static-check.js`. Expected: `STATIC OK` on current `main` code (baseline).
- [ ] **Step 3: Write `tests/smoke.js`** with the harness and these baseline tests against the CURRENT UI:
  - `renders days`: `document.querySelectorAll('[id^="dr-"]').length===3`.
  - `summary numbers`: `#nai-cRem` text equals `fmt(getStats('nai').rem)`.
  - `select sums`: click `#amt-1-expTotal-nai`, then `#amt-5-expTotal-nai`. `window._selAmts.reduce((s,x)=>s+x.val,0)` equals the sum of those two days' Nai expenses.
  - `add item modal`: `openAddItem(1)` makes `#itemModal` have class `on`, and `#iCat.value` is non-empty.
  - `toggle day`: `toggleDay(1)` makes `#ir-1` have class `open`.
- [ ] **Step 4: Run smoke** in the Browser pane. Expected: `{failed:[]}`.
- [ ] **Step 5: Commit** `test: add static check and browser smoke harness`.

### Task 2: Tokens, font, new stylesheet, theme migration

**Files:**
- Modify: `index.html` `<style>` block (~620–1145, replaced wholesale) and the Google Fonts `<link>` (line ~619); `applyTheme`, `toggleTheme`, `getChartTheme` (~4803–4830); the theme line in `bootApp` (`applyTheme(_lsGet('bh_theme')||'dark')`).
- Test: `tests/smoke.js`

**Interfaces:**
- Produces: CSS tokens (Global Constraints); utility classes `.num`, `.muted` (`--text-2`), `.faint` (`--text-3`), `.c-income`, `.c-expense`, `.c-ded`, `.c-nai`, `.c-jen`, `.c-accent`; body class `dark-mode` (replaces `light-mode`); `function _migrateThemeV3(): void`; `applyTheme(theme:'light'|'dark')` toggles `dark-mode`.
- The new stylesheet must give every class currently in use a rule, restyled to tokens: login, modals/overlay/.inp/.sel/.fg/.lbl, .btn variants, .cat c0–c5, budget, trends, scratch, Quick Notes (`qn*`), `#selBar`, `#undoToast`, `#autoLogoutWarn`, personal-* classes, changelog. Static check (d) proves coverage.

- [ ] **Step 1: Add failing smoke tests**
  - `theme migration runs once`: set `bh_theme='dark'`, remove `bh_theme_v3`, run `_migrateThemeV3(); applyTheme(_lsGet('bh_theme')||'light')`. Expect `!document.body.classList.contains('dark-mode')` and `_lsGet('bh_theme_v3')==='1'`. Then `applyTheme('dark'); _migrateThemeV3(); applyTheme(_lsGet('bh_theme'))`. Expect `dark-mode` present.
  - `tokens applied`: `getComputedStyle(document.body).backgroundColor==='rgb(246, 247, 251)'` in light; `'rgb(15, 17, 21)'` after `applyTheme('dark')`.
  - `chart theme follows`: `getChartTheme().tickColor` differs between the two themes.
- [ ] **Step 2: Run smoke.** Expected: these 3 FAIL, baseline passes.
- [ ] **Step 3: Implement.** Replace the font link with IBM Plex Sans Thai. Write the new stylesheet (tokens on `:root`, overrides on `body.dark-mode`; no `light-mode` selectors left). Add `_migrateThemeV3()` and call it in `bootApp` before `applyTheme(_lsGet('bh_theme')||'light')`. Update `getChartTheme` to read `dark-mode`. Replace hard-coded inline hex colours in JS templates that are already on screen (`#334155`, `#a5b4fc`, `#c084fc`, `#34d399`, `#fcd34d`, `#818cf8`, `#475569`, `#64748b`) with the utility classes. Later tasks rewrite most of these templates anyway, so fix only what is still visible after this task.
- [ ] **Step 4: Run** `node tests/static-check.js --classes` and smoke. Expected: `STATIC OK`, `failed:[]`.
- [ ] **Step 5: Visual check** at 375 and 1280, both themes. Nothing unreadable (no dark text on a dark surface).
- [ ] **Step 6: Commit** `feat(ui): token stylesheet, IBM Plex Sans Thai, light default with one-time migration`.

### Task 3: Header and ⋯ menu

**Files:**
- Modify: `index.html` `.header` markup (~1229–1273); replace `toggleMobileMenu`/`closeMobileMenu`/`checkMobile` and the window click-away listener (~2086–2105).
- Test: `tests/smoke.js`

**Interfaces:**
- Produces:
  - Header rows per spec §4.2, keeping ids `monthSel`, `todayDate`, `vt-nai`, `vt-jen`, `vt-cmp`, `fbStatus`, `fbBtn` (now the status dot button that opens `openFbModal`), `lastUpdated`, `bkStatus`, `themeToggleBtn` (now inside the menu).
  - New `#moreBtn` (⋯) and `#moreMenu` (popover anchored to the button on desktop, bottom sheet on phone), with groups เดือน / ข้อมูล / ระบบ. Items call the existing functions: `openAddMonthModal`, `deleteCurrentMonth`, `openCatsModal`, `openCsvModal`, `exportData`, the Import `<label>` with `<input type=file onchange="importData(event)">`, `openFbModal`, `openSnapshots`, `toggleTheme`, `openChangelog`, `logout`.
  - `function openMoreMenu(): void`, `function closeMoreMenu(): void`, `function toggleMoreMenu(): void`. Each menu item calls `closeMoreMenu()` after its action. Escape and click-away close it.
  - Remove `#mobileMenu`, `.version-badge`, the header theme/logout/CSV/Export/Import/หมวด/เดือนใหม่/🗑 buttons.
- [ ] **Step 1: Add failing smoke tests**
  - `header compact`: `#mainApp .header button:not(#moreMenu button)` visible count ≤ 6 (⋯, sync dot, 3 view buttons, month select excluded).
  - `more menu actions`: `toggleMoreMenu()` makes `#moreMenu` visible. It contains buttons whose `onclick` includes each of `openAddMonthModal`, `deleteCurrentMonth`, `openCatsModal`, `openCsvModal`, `exportData`, `openFbModal`, `openSnapshots`, `toggleTheme`, `openChangelog`, `logout`, plus an `input[type=file][onchange*=importData]`. Escape hides it.
  - `view toggle still works`: click `#vt-jen` and `viewPerson==='jen'`.
- [ ] **Step 2: Run smoke.** Expected: `header compact` and `more menu actions` FAIL.
- [ ] **Step 3: Implement** per the Interfaces block. `applyTheme` updates the menu item label (`☀️ สว่าง`/`🌙 มืด`) through `#themeToggleBtn`.
- [ ] **Step 4: Run** the static check (with `--classes`) and smoke. Expected: all pass.
- [ ] **Step 5: Visual check** of the header at 375/768/1280 against mockup A.
- [ ] **Step 6: Commit** `feat(ui): compact header with grouped ⋯ menu`.

### Task 4: Navigation and the ＋ button

**Files:**
- Modify: `index.html` `.tabs` markup (~1277–1282); `switchTab` (~2107); `#qnFab` CSS position; `showAddDayModal` (allow an optional prefilled day).
- Test: `tests/smoke.js`

**Interfaces:**
- Produces:
  - `#bottomNav` (phone only): buttons `data-tab="dashboard|summary|budget|trends"` and the centre `#fabAdd`.
  - `#sideNav` (desktop only): the same 4 tabs plus "＋ เพิ่ม" (`quickAdd()`).
  - The existing `.tabs` restyled as pills (tablet only). On tablet, `#fabAdd` floats bottom-right.
  - `switchTab(t)` sets the active state on every element with `[data-tab]` (instead of indexing `.tab-btn`).
  - `function _todayThai(): {monthKey:string, day:number}`: Asia/Bangkok date, `monthKey` = `(CE year+543)-MM`.
  - `function quickAdd(): void`: implements spec §4.3 (today exists → `openAddItem(day)`; current month without today → `showAddDayModal(day)`; otherwise `showAddDayModal()`).
  - `showAddDayModal(prefillDay?: number)` puts `prefillDay` in `#ndDay` when given.
  - The body gets bottom padding so content clears the nav: `calc(72px + env(safe-area-inset-bottom))` on phone. `#qnFab` sits at `bottom: calc(84px + env(safe-area-inset-bottom))` on phone.
- [ ] **Step 1: Add failing smoke tests**
  - `todayThai`: with `Date` stubbed to `2026-12-11T20:00:00Z` (= 12 Dec in Bangkok), expect `{monthKey:'2569-12', day:12}`.
  - `quickAdd existing day`: stub today = 2569-12-05 and call `quickAdd()`. Expect `#itemModal.on` and `editItemCtx.dayNum===5`.
  - `quickAdd new day`: stub today = 2569-12-09. Expect `#addDayModal.on` and `#ndDay.value==='9'`.
  - `quickAdd other month`: `curMonth='2569-11'`, stub today = 2569-12-05. Expect `#addDayModal.on` and `#ndDay.value===''`.
  - `nav per width`: at 375 wide, `#bottomNav` is displayed and `#sideNav` is not; at 1280, the reverse; at 768, `.tabs` is displayed and the other two are not. Use `resize_window`, then evaluate.
  - `switchTab via nav`: clicking `#bottomNav [data-tab=summary]` makes `#tab-summary` have class `active`.
- [ ] **Step 2: Run smoke.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement** per the Interfaces block.
- [ ] **Step 4: Run** the static check and smoke. Expected: all pass.
- [ ] **Step 5: Visual check** at 375/768/1280. On phone, the Quick Notes button must not cover the nav or the last day card.
- [ ] **Step 6: Commit** `feat(ui): bottom nav, sidebar, tablet pills and quick-add ＋`.

### Task 5: Summary card, personal summary, charts layout

**Files:**
- Modify: `index.html` `#view-nai`/`#view-jen`/`#view-cmp` card markup (~1286–1330); `renderCards` (~2134); `renderPersonalMonthSummary` (~2290); the chart card order in CSS.
- Test: `tests/smoke.js`

**Interfaces:**
- Consumes: utility classes from Task 2.
- Produces:
  - Nai/Jen view: one `.sum-card` with 3 cells (รายรับ `#nai-cInc`, รายจ่าย `#nai-cExp`, คงเหลือ `#nai-cRem`) and a sub line `#nai-cSub`. The sub line is rendered by `renderCards` as "{days} วัน · โดนบิด ฿x · ออกเอง ฿y" (ออกเอง = `personalExpenseMonthTotals()[person]`). Same layout for jen with `jen-*` ids.
  - `#nai-cIncSub`, `#nai-cDed`, `#nai-cDays` (and jen) are removed. Remove their `setEl` calls from `renderCards`.
  - Compare view: one card with 2 columns, keeping `c-nai-inc/exp/rem/ded` and `c-jen-*`.
  - `#personalMonthSummary`: 4 cells, 2×2 on phone, 4×1 at 601px and up.
  - Charts: on phone the chart cards come after `.table-card` (CSS `order` in a flex column); on desktop a 2-column grid above it.
- [ ] **Step 1: Add failing smoke tests**
  - `one summary card`: `#view-nai .sum-card` count is 1, and `#nai-cSub` text contains `'3 วัน'`, `'โดนบิด'`, `'ออกเอง'`.
  - `rem negative colour`: make Nai's expenses exceed income in the fixture and call `renderCards()`. Expect `#nai-cRem` to have class `neg`.
  - `cmp ids present`: switch to cmp view; each `c-nai-*` and `c-jen-*` has non-empty text.
- [ ] **Step 2: Run smoke.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the static check and smoke. Expected: pass.
- [ ] **Step 5: Visual check** at 375/1280 against the mockup summary card.
- [ ] **Step 6: Commit** `feat(ui): single summary card and compact personal summary`.

### Task 6: Day cards

**Files:**
- Modify: `index.html` `.table-card` markup (~1338–1361, the table becomes `<div id="tbody" class="day-list">`); `_renderTableRows`, `buildDayRow`, `buildItemsRow`, `toggleDay`, `expandDay` (~2242–2481); `#rem-col-header` (removed, along with its line in `setView`).
- Test: `tests/smoke.js`

**Interfaces:**
- Consumes: Global Constraints selection ids/handlers.
- Produces:
  - List header: "รายวัน · `#monthLabel`", a pill search box (`#searchInp` + clear button `clearSearch()`), and "+ เพิ่มวัน" (`showAddDayModal()`). On desktop the second line of each card lays its parts out in fixed-width columns so the amounts line up across cards.
  - `buildDayRow(d, day): HTMLElement`: a `div.day-card#dr-{d}`. `onclick=()=>toggleDay(d)`. Contents:
    - title: `{THAI_DAYS short}. {d} {month abbrev}` (abbrevs `ม.ค.`…`ธ.ค.`)
    - `#ar-{d}` chevron
    - signed remainder badge `#amt-{d}-rem-{viewPerson}` (`+฿1,000` / `−฿200`; class `pos`/`neg`/`zero`)
    - "+" button `openAddItem(d)` with `stopPropagation`
    - line "รับ ฿x · บิด ฿y" for the viewed person (Nai's income in cmp)
    - line "จ่าย นาย ฿a · เจน ฿b · ออกเอง นาย ฿c · เจน ฿e": amounts > 0 use the existing selectable `amt-*` spans, zeros show `-`
  - `buildItemsRow(d, day): HTMLElement`: a `div.day-detail#ir-{d}`, a sibling after the card. Inside:
    - toolbar ✏️ `openEditIncome(d)`, 🗑 `deleteDay(d)`, "+ เพิ่ม", "+++ หลายรายการ"
    - item rows: name, `.cat` chip, selectable nai/jen amounts, ✏️ 🗑
    - group "💳 ออกเอง" (existing personal markup and handlers)
    - group "📝 จดคร่าวๆ" with `#scratch-topics-{d}` and `#scratch-day-total-{d}` exactly as before
  - Empty and no-results states are `div.day-empty`, with the same texts as today.
  - `toggleDay`/`expandDay` toggle `open` on `#ir-{d}` and `#ar-{d}`, as now.
- [ ] **Step 1: Add failing smoke tests**
  - `day cards`: `#tbody` is a `DIV`, `.day-card` count is 3, and there is no `<table>` inside `.table-card`.
  - `both persons on card`: in nai view, `#amt-1-expTotal-jen` exists. In jen view, `#amt-1-expTotal-nai` exists.
  - `selection survives view switch`: select `#amt-1-expTotal-nai` and `#amt-5-expTotal-jen`, record the total, call `setView('jen')` then `setView('cmp')`. The total is unchanged and both elements have class `sel`.
  - `selection kept while searching`: select `#amt-2-…` (Jen expense of day 2), then set `#searchInp.value='อาหารแมว'` (matches only day 5) and `renderTable()`. `_selAmts.length` is unchanged. Clear the search and `renderTable()`: the element has class `sel` again.
  - `one-tap add past day`: clicking the "+" on `#dr-2` opens `#itemModal` with `editItemCtx.dayNum===2`, and `#ir-2` does NOT become open (propagation stopped).
  - `scratch focus survives sync`: `expandDay(1)`, focus the first `.scratch-ta` and type "abc", then `__fireRemote(t=>{t.lucky_uefa['2569-12'].days['2'].incomeNai=999})`. `document.activeElement` is the same textarea and its value ends with `abc`.
  - `no horizontal overflow at 375`: at 375×812 with the long-name/123456 fixture expanded, `document.documentElement.scrollWidth<=375`.
- [ ] **Step 2: Run smoke.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement** per the Interfaces block. Keep `_syncSelWithDom` unchanged; the ids and onclick format must match it.
- [ ] **Step 4: Run** the static check and smoke. Expected: all pass, including the Task 1 baseline tests.
- [ ] **Step 5: Visual check** at 375/768/1280, both themes, against mockup A.
- [ ] **Step 6: Commit** `feat(ui): day cards replace the 10-column table`.

### Task 7: Other tabs, modals, login, bars and toasts

**Files:**
- Modify: `index.html` summary tab markup and `renderSummary` (only the class/colour of inline styles; values and formulas untouched), budget/trends markup, modal markup (~1524–1700, 5188–5230), login markup (~1150–1225).
- Test: `tests/smoke.js`

**Interfaces:**
- Produces:
  - `renderSummary` templates use the Task 2 utility classes. No hex colours are left in its template strings.
  - Compare table: the "ผลต่าง" column cells get class `col-diff`, hidden at ≤600px.
  - Modals: `.modal` is a surface card; on phone it is a bottom sheet (full width, rounded top).
  - Login: light card, the existing cat SVG, accent button.
- [ ] **Step 1: Add failing smoke tests**
  - `summary no hex`: after `switchTab('summary')`, no element under `#tab-summary` has an inline `style` containing `#`.
  - `diff hidden on phone`: at 375, the computed `display` of `.col-diff` is `none`. At 1280 it is not.
  - `modal sheet on phone`: at 375, `openAddItem(1)` makes `#itemModal .modal` width ≥ 370.
- [ ] **Step 2: Run smoke.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the static check and smoke. Expected: pass.
- [ ] **Step 5: Visual check** of login, summary, budget, trends, the item modal and the selection bar at 375/1280, both themes.
- [ ] **Step 6: Commit** `feat(ui): restyle summary, budget, trends, modals and login`.

### Task 8: Release v3.0.0

**Files:**
- Modify: `index.html` version comment/log (lines 11–12), `CHANGELOG` (new top entry `3.0.0`, Bangkok date/time), `README.md` (short description + how to run `tests/`).

- [ ] **Step 1: Bump** the version and add a changelog entry (Thai, one bullet per spec area: new look and light theme, header + ⋯ menu, bottom nav/sidebar/＋, summary card, day cards, dark mode still available).
- [ ] **Step 2: Run** `node tests/static-check.js --classes` and the full smoke suite. Expected: `STATIC OK`, `failed:[]`.
- [ ] **Step 3: Manually walk spec §5** in the Browser pane against the mock. Record any item that could not be exercised there, such as real Firebase login, real sync and CSV download, in the PR's "Not tested" section.
- [ ] **Step 4: Screenshots** at 375/768/1280 in both themes, attached to the PR description as notes.
- [ ] **Step 5: Commit** `chore: release v3.0.0`, push, open the PR. Do NOT merge: the spec requires the user to test on real Firebase on phone and desktop first.
