// ==UserScript==
// @name         GFN Matcher
// @namespace    gfn-steam-familiar
// @author       karmadev0
// @license      MIT
// @homepageURL  https://github.com/karmadev0/gfn-matcher
// @supportURL   https://github.com/karmadev0/gfn-matcher/issues
// @downloadURL  https://raw.githubusercontent.com/karmadev0/gfn-matcher/main/gfn-matcher.user.js
// @updateURL    https://raw.githubusercontent.com/karmadev0/gfn-matcher/main/gfn-matcher.user.js
// @version      0.19.0-beta
// @description  (Beta, unofficial) Guided button on GeForce NOW: reads your Steam family library and matches it against the GeForce NOW catalog.
// @description:es  (Beta, no oficial) Botón guiado en GeForce NOW: lee tu biblioteca familiar de Steam y la cruza con el catálogo de GeForce NOW.
// @match        https://play.geforcenow.com/*
// @match        https://store.steampowered.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  "use strict";

  const host = location.hostname;
  const IS_GFN = host === "play.geforcenow.com";
  const IS_STEAM = host === "store.steampowered.com";

  const GFN_URL = "https://play.geforcenow.com/mall/";
  const STEAM_LIB = "https://store.steampowered.com/account/familymanagement?tab=library";
  const STEAM_LOGIN = "https://store.steampowered.com/login/?redir=" + encodeURIComponent("account/familymanagement?tab=library") + "&redir_ssl=1";
  const KEY = "sf_payload";   // GFN: lista importada
  const JUST = "sf_just";     // GFN: acaba de llegar una importación
  const AUTO_KEY = "sf_auto";   // GFN: análisis automático en curso (sobrevive al viaje a Steam)
  const FLAG = "sf_flow";     // Steam: el asistente está activo
  const FLOW_TTL = 30 * 60 * 1000;

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // iconos vectoriales (trazo estilo Tabler); las traducciones los llaman con marcas como [ok]
  const ICON = {
    ok: '<path d="M5 12l5 5l10 -10"/>',
    no: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>',
    approx: '<path d="M3 9c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/><path d="M3 15c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/>',
    maybe: '<circle cx="12" cy="12" r="9"/><path d="M12 17v.01"/><path d="M12 13.5a1.5 1.5 0 0 1 1-1.5a2.6 2.6 0 1 0-3-4"/>',
    unk: '<circle cx="12" cy="12" r="9" stroke-dasharray="2.5 3"/><path d="M12 17v.01"/><path d="M12 13.5a1.5 1.5 0 0 1 1-1.5a2.6 2.6 0 1 0-3-4"/>',
    add: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    lib: '<path d="M4 4h4v16H4z"/><path d="M10 4h4v16h-4z"/><path d="M16.5 5.2l3.4.9l-3.9 14.4l-3.4-.9z"/>',
    warn: '<path d="M12 9v4"/><path d="M10.36 3.59l-8.1 13.53a1.91 1.91 0 0 0 1.64 2.87h16.2a1.91 1.91 0 0 0 1.64-2.87l-8.1-13.53a1.91 1.91 0 0 0-3.28 0z"/><path d="M12 16h.01"/>',
    pause: '<path d="M7 5h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M15 5h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    undo: '<path d="M9 14l-4-4l4-4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    game: '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4"/><path d="M6 12.5h4"/><path d="M15.5 11.5v.01"/><path d="M17.5 13.5v.01"/>',
    go: '<path d="M5 12h14"/><path d="M13 18l6-6"/><path d="M13 6l6 6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/>',
    github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2c2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2a4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6c-.6.6-.6 1.2-.5 2V21"/>',
    back: '<path d="M5 12h14"/><path d="M11 18l-6-6l6-6"/>',
    tool: '<path d="M7 10h3v-3l-3.5-3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8l3.5 3.5"/>',
    chev: '<path d="M6 9l6 6l6-6"/>',
    refresh: '<path d="M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>',
    steps: '<path d="M4 6h8"/><path d="M16 6h4"/><circle cx="14" cy="6" r="2"/><path d="M4 12h2"/><path d="M10 12h10"/><circle cx="8" cy="12" r="2"/><path d="M4 18h11"/><path d="M19 18h1"/><circle cx="17" cy="18" r="2"/>',
    shield: '<path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1-8.5 15a12 12 0 0 1-8.5-15a12 12 0 0 0 8.5-3"/>',
    fexport: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M11.5 21h-4.5a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v5"/><path d="M13 17h7"/><path d="M17 14l3 3l-3 3"/>',
    fimport: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M5 13v-8a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2h-5.5"/><path d="M2 19h7"/><path d="M5 16l-3 3l3 3"/>',
  };
  const ic = (n) => (ICON[n] ? '<svg class="sf-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON[n] + "</svg>" : "");
  const rich = (s) => esc(s).replace(/\[(\w+)\]/g, (m, n) => (ICON[n] ? ic(n) : m));
  const plain = (s) => String(s).replace(/\[(\w+)\]\s?/g, (m, n) => (ICON[n] ? "" : m));
  const enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dec = (s) => {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return JSON.parse(decodeURIComponent(escape(atob(s))));
  };
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  function normalize(p) {
    const games = (Array.isArray(p && p.games) ? p.games : [])
      .filter((g) => g && g.name)
      .map((g) => ({ appid: g.appid || null, name: String(g.name), mine: typeof g.mine === "boolean" ? g.mine : null }));
    return { v: 1, scannedAt: (p && p.scannedAt) || Date.now(), expected: (p && p.expected) || null, dups: (p && p.dups) || 0, games };
  }
  const cleanUrl = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} };
  const onReady = (fn) => {
    if (document.body) fn();
    else document.addEventListener("DOMContentLoaded", fn, { once: true });
  };

  const LANGS = { en: "English", es: "Español", it: "Italiano", ja: "日本語", zh: "中文", ko: "한국어", fr: "Français", ru: "Русский", ar: "العربية", hi: "हिन्दी" };
  const T = {
    en: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "Language",
      b_auto: "[play] Analyze all", b_auto2: "Re-read Steam and analyze",
      addall_n: "[add] Add what's missing ({0})", addall_0: "[add] Nothing to add",
      lib_title: "All games",
      b_lib: "Library", b_tools: "Tools",
      steps_sum: "Individual steps", b_update: "Update library", b_cat: "Update catalog", b_crawl: "Crawl full GFN",
      b_ids: "Get GFN AppIDs", b_find: "Find the [no] on GFN", b_exp: "Export CSV", b_verify: "Verify my GFN library",
      import_sum: "Import manually (JSON)", import_ph: "Paste the exported JSON here", b_import: "Import", search_ph: "Search game…",
      f_all: "All", f_yes: "[ok] On GFN", f_name: "[approx] By name", f_maybe: "[maybe] Possible", f_no: "[no] Not on GFN",
      help_t: "How to use",
      h1: "Press [play] Analyze all. You're taken to Steam (log in if asked), your family library is read automatically and you come back here.",
      h2: "The GeForce NOW catalog is downloaded and your games are matched by Steam AppID. If GFN doesn't open a game page by itself, tap any game once when asked.",
      h3: "Check the tags: [ok] on GFN, [approx] matched by name, [maybe] possible match, [no] not on GFN. For [approx] and [maybe] entries, confirm with “Same game” or “Different”.",
      h4: "Press [add] Add what's missing to put those games in your GFN library, one by one. You can stop at any time and undo the batch afterwards.",
      h5: "Use “Verify my GFN library” to confirm what GFN really has saved. “Export CSV” gives you the full list.",
      h_tip: "Steam is only read, never modified. “Individual steps” runs each stage on its own if something fails. “Re-read Steam” is for when your family library changed.",
      st_nodata: "No data yet", st_loadcat: "{0} games · downloading GFN catalog…",
      st_summary: "{0} of {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "Downloading GeForce NOW catalog…", st_cat_fail: "Couldn't download the catalog ({0})",
      st_bad_json: "Invalid JSON", empty_cat: "empty catalog",
      tg_live: "[approx] Live (GFN)", tg_name: "[approx] By name", tg_maybe: "[maybe] Maybe", tg_no: "[no] No",
      own_in: "[lib] Already in your GFN library", own_add: "[add] Add to my GFN library",
      own_unsure: "[warn] Couldn't tell which Steam edition is yours (press “Verify my GFN library”)",
      via_search: " (GFN search)", ids_line: "Steam {0} · GFN {1}", no_appid: "no AppID",
      b_same: "[ok] Same game", b_other: "[no] Different", dec_same: "decided manually (same)", dec_other: "decided manually (different)",
      b_undo: "[undo] Undo", gfn_suggests: "GFN suggests: {0}", other_appid: "{0} (different AppID)",
      adding: "Adding…", added_t: "Added [ok]", added_m: "It's now in your GFN library. Press “Verify my GFN library” to confirm it with GFN.",
      add_fail: "Couldn't add", err_generic: "error",
      ll_main: "[lib] {0} already in your GFN library · [add] {1} to add", ll_amb: " · [warn] {0} with several editions",
      ll_unav: " · [pause] {0} unavailable right now", ll_noid: " · [unk] {0} not read yet", ll_review: " · [maybe] {0} to review", ll_no: " · [no] {0} not on GFN",
      w_steps: "Start|Go to Steam|Done", auto_steps: "Steam library|Public catalog|Full GFN catalog|Steam AppIDs|Self-check|Summary",
      steam_steps: "Session|Family library|Read games|Return",
      step_of: "Step {0} of {1} · {2}",
      b_cancel: "Cancel", b_next: "Next", b_back: "Back", b_go_steam: "Go to Steam", b_close: "Close", b_list: "View list", b_stop: "Stop", b_retry: "Retry",
      w0_t: "Import your family library",
      w0_m: "I'll read the game list of your Steam family library for you. It's read-only: nothing changes on your account. Everything happens in this same tab.",
      w1_t: "Go to Steam",
      w1_m: "I'll take you to your family library on Steam. If you're not logged in, I'll help you sign in. Then the list is scrolled automatically (1–2 minutes, don't touch the screen) and you come back here on your own.",
      w2_t: "Done!", w2_m: "Imported {0} games. Comparing with the GeForce NOW catalog…",
      w2_ok: "Imported {0} games: [ok] {1} are on GeForce NOW, [approx] {2} match by name and [no] {3} are not.",
      w2_nocat: "Imported {0} games, but I couldn't download the GeForce NOW catalog. Press “Update catalog” in the panel.",
      fmt_ms: "{0} min {1} s", fmt_s: "{0} s", of_n: "{0} of {1}", eta_left: "~{0} left", eta_calc: "calculating time…",
      working: "Working…", slow: "GFN is slow to respond ({0}); it's still working, it hasn't frozen",
      l_crawl: "Catalog crawl", l_ids: "GFN AppIDs", l_find: "[no] search", l_gameids: "Game IDs", l_lib: "Your GFN library",
      l_editions: "Steam editions", l_fullcat: "Full catalog", a_s4_t: "Steam AppIDs", l_newids: "New AppIDs", l_checkno: "Checking [no]",
      l_verify_added: "Verifying what was added", l_verify_lib: "Verifying my GFN library",
      act_meta: "Requesting details (Steam AppID) for: {0}…", act_search: "Searching GFN: “{0}”", act_page: "Downloading page {0} of the GFN catalog",
      crawl_err: "Crawl: {0}", st_stopped: "Stopped", st_ids_done: "AppIDs ready [ok]", st_search_done: "Search complete [ok]", st_crawl_done: "Crawl complete [ok]",
      st_reading_ids: "Reading GFN AppIDs… {0} of {1}", st_searching: "Searching [no] on GFN… {0} of {1}",
      st_crawling: "Crawling GFN… page {0}", st_crawling_of: "Crawling GFN… page {0} of {1}", st_crawl_start: "Starting crawl…",
      st_all_ids: "Every Steam game already has an AppID", st_reading_n: "Reading AppIDs for {0} games…",
      st_nothing_find: "No [no] to search for", st_finding: "Searching {0} games on GFN…",
      st_csv_ok: "CSV exported ({0} games)", st_csv_fail: "Couldn't export: {0}",
      csv_head: "name|appid|status|gfn_title|gfn_status", csv_lab: "On GFN (AppID)|On GFN (name)|Possible|No", csv_sugg: "suggests:",
      e_no_meta_tpl: "Open the page of any game on GFN (so I can copy the details request) and try again.",
      e_no_tpl: "I haven't seen a request from the page yet. Open Games or search for something and try again.",
      e_tpl_cursor: "request template without cursor", e_tpl_ids: "details template without appIds",
      e_net: "network error", e_timeout: "timed out",
      e_no_creds: "I haven't seen GFN credentials yet. Open the library or a game page and try again.",
      need_creds_t: "I need your GFN credentials",
      need_creds_m: "[go] Open [menu] → Library (or the page of a game you own) for a moment. I'll continue on my own as soon as I see them (waiting up to 90 s).",
      no_creds_err: "I didn't see GFN credentials. Open [menu] → Library and try again.", no_response: "no response",
      fill_t: "Reading GFN IDs", fill_m: "Searching GFN for {0} games I know are there but don't have their ID yet (same as searching for them by hand)",
      verify_open: "I'm opening a game page for a moment so I can query GFN…", verify_q: "Asking GFN for the status of {0} games…",
      before_t: "Before adding", before_m: "Reading your GFN library so I don't repeat any…",
      confirm_reread: "I couldn't re-read your GFN library; the data may be out of date and I might try to add games you already have.\n\nContinue anyway?",
      cancelled_t: "Cancelled", cancelled_m: "Nothing was added.",
      res_ed_t: "Resolving editions", res_ed_m: "Asking GFN which Steam edition matches {0} games with several versions…",
      nothing_t: "Nothing to add", nothing_m: "Every available game is already in your GFN library, or I don't have their IDs yet (press “Crawl full GFN”).",
      confirm_add: "I'm going to add {0} games to your GFN library, one by one (about {1} min).\n\nIt's the same as pressing “I own it” on each game page, and you can stop whenever you like.\n\nOnly the STEAM variant of each game is added (its GFN ID, checked against the Steam AppID).{2}\n\nFirst ones: {3}…\n\nContinue?",
      skip_n: "\n\nI'm skipping {0} with unresolved editions.",
      add_title: "Adding to your GFN library",
      abort_429: "GFN asks to slow down (429). ", abort_auth: "GFN rejected the credentials ({0}). ", abort_3: "3 errors in a row. ",
      done_stopped: "Stopped halfway", done_ok: "Done [ok]", done_m1: "Added {0} of {1}", failed_n: "{0} failed", verify_hint: "Still to check with GFN that they were saved.",
      b_undo_batch: "Undo this batch", b_verify_gfn: "Verify with GFN", undo_confirm: "Remove from your GFN library the {0} games I just added?",
      undo_t: "Undoing the batch", undo_done_t: "Batch undone", undo_done_m: "Removed {0} games from your GFN library.",
      ver_done_t: "Verification finished", ver_fail_t: "Couldn't verify", ver_ok_m: "GFN confirms {0} of {1} in your library.",
      ver_rest: "The remaining {0} aren't listed as added: press [add] again to retry them.", ver_all: "All good [ok]",
      ver_fail_m: "The details template is missing; open the page of any game and press Verify again.",
      vlib_t: "Library verified", vlib_m: "Status updated with what GFN says right now. The [lib] marks and the [add] button now reflect that.",
      vlib_fail: "The details template is missing. Open the page of any game and try again.",
      a_s1_t: "Reading your library on Steam",
      a_s1_m: "I'll take you to Steam. The list is scrolled automatically (1–2 minutes) and I come back here to continue the analysis. Read-only, nothing changes on your account.",
      a_s1b_t: "Steam library", a_s1b_m: "Using the saved one: {0} games (read {1} ago).",
      ago_m: "{0} min", ago_h: "{0} h", ago_d: "{0} d",
      a_s2_t: "Public Nvidia catalog", a_s2_m: "Downloading the public GeForce NOW list (fast, used as a base).",
      a_s2_fail: "Couldn't download it ({0}). Continuing with the full catalog.",
      a_s3_t: "Full GFN catalog", a_s3_reuse: "I already have it from {0} ago ({1} games). Reusing it.",
      a_s3_prime: "I'll use GFN's own search by myself (search for a game and open its page, without launching anything) to learn how it requests the catalog.",
      a_s3_manual: "I couldn't search on my own. [go] Tap the magnifier and search for any game; I'll continue afterwards.",
      a_s3_nosearch: "No GFN search was captured. Tap the magnifier, search for a game and try again.",
      a_s3_dl: "Downloading the full GFN catalog, page by page",
      a_s4_all: "Every game already has its AppID.",
      a_s4_prime: "I'll open a game page by myself (only opening it, not launching it) to learn how GFN requests details.",
      a_s4_manual: "I couldn't open the page on my own. [go] Tap ANY game once to open its page; I'll continue afterwards.",
      a_s4_none: "No page was opened; I'll continue without the AppIDs (matching will be less exact).",
      a_s4_read: "Reading the Steam AppID of {0} GFN games (3 requests at a time)", a_s4_int: "Interrupted: {0}. Continuing with what I have.",
      a_s5_t: "Self-check", a_s5_m: "Comparing your library with GFN by exact AppID and re-checking what doesn't add up.",
      a_s5_ver: "Verifying {0} games that don't show up, with GFN's own search", a_s5_new: "Reading the AppID of {0} new titles",
      a_s5_lib: "Reading the status of your GFN library ({0} games)",
      a_done_t: "Analysis finished", a_done_m: "Of {0} games in your family library:\n{1}",
      a_done_review: "\nThe “to review” ones have the same title but a different AppID; decide each with its buttons.",
      b_add_n: "[add] Add the {0} missing", b_review: "Review ({0})",
      a_stop_t: "Analysis stopped", a_stop_m: "You left it halfway. Resume it with [play] Analyze all; what was already downloaded is reused.",
      a_err_t: "The analysis stopped",
      s_login_t: "Log in to Steam", s_login_m: "Log in here. When you're done, I'll continue on my own to your family library.",
      s_check_t: "Checking your session…", s_check_m: "One moment.",
      s_need_t: "You need to log in", s_need_m: "I don't see an open Steam session in this browser. Log in and I'll continue on my own.", b_login: "Log in to Steam",
      s_open_t: "Opening your family library…", s_open_m: "Taking you to Family Management → Library.",
      s_tab_t: "Opening the Library tab…", s_tab_m: "Waiting for the page to load.",
      s_lang_t: "Switching Steam to English…", s_lang_m: "To read your list reliably I'll switch Steam's language to English for a moment. I'll put it back when I'm done.",
      s_nolib_t: "I couldn't find the family library",
      s_nolib_m: "I don't see the Library tab. Is your account in a family group? Open it by hand (Family Management → Library) and press Retry.",
      s_read_t: "Reading your games…", s_read_m: "Scrolling through the list. Don't touch the screen.", s_fail_t: "I couldn't read the list",
      s_load_m: "Loading the full list…", s_scan: "Scanning the list… {0}", s_scan_of: "Scanning the list… {0} of {1}", s_none: "I found no games in the list.",
      s_done_t: "Done: {0} games", s_done_m: "{0} with AppID", s_done_extra: " and {0} without image", s_done_note: " (Steam reports {0})",
      s_done_back: ". Returning to GeForce NOW…", b_copyjson: "Copy JSON", b_back_now: "Return now"
    },
    es: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "Idioma",
      b_auto: "[play] Analizar todo", b_auto2: "Releer Steam y analizar",
      addall_n: "[add] Añadir lo que falta ({0})", addall_0: "[add] Nada que añadir",
      lib_title: "Todos los juegos",
      b_lib: "Biblioteca", b_tools: "Herramientas",
      steps_sum: "Pasos sueltos", b_update: "Actualizar biblioteca", b_cat: "Actualizar catálogo", b_crawl: "Rastrear GFN completo",
      b_ids: "Obtener AppIDs de GFN", b_find: "Buscar los [no] en GFN", b_exp: "Exportar CSV", b_verify: "Verificar mi biblioteca GFN",
      import_sum: "Importar a mano (JSON)", import_ph: "Pega aquí el JSON exportado", b_import: "Importar", search_ph: "Buscar juego…",
      f_all: "Todos", f_yes: "[ok] En GFN", f_name: "[approx] Por nombre", f_maybe: "[maybe] Posibles", f_no: "[no] No están",
      help_t: "Cómo se usa",
      h1: "Pulsa [play] Analizar todo. Te lleva a Steam (inicia sesión si te lo pide), lee tu biblioteca familiar sola y vuelves aquí.",
      h2: "Se descarga el catálogo de GeForce NOW y se cruzan tus juegos por AppID de Steam. Si GFN no abre una ficha por sí mismo, toca cualquier juego una vez cuando te lo pida.",
      h3: "Mira las etiquetas: [ok] en GFN, [approx] coincide por nombre, [maybe] posible, [no] no está en GFN. En los [approx] y [maybe] confirma con «Es el mismo» o «Es otro».",
      h4: "Pulsa [add] Añadir lo que falta para meter esos juegos en tu biblioteca de GFN, uno por uno. Puedes detenerlo cuando quieras y deshacer el lote después.",
      h5: "Usa «Verificar mi biblioteca GFN» para confirmar lo que GFN tiene guardado de verdad. «Exportar CSV» te da la lista completa.",
      h_tip: "Steam solo se lee, nunca se modifica. «Pasos sueltos» ejecuta cada etapa por separado si algo falla. «Releer Steam» es para cuando cambió tu biblioteca familiar.",
      st_nodata: "Sin datos todavía", st_loadcat: "{0} juegos · bajando catálogo de GFN…",
      st_summary: "{0} de {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "Bajando catálogo de GeForce NOW…", st_cat_fail: "No pude bajar el catálogo ({0})",
      st_bad_json: "JSON no válido", empty_cat: "catálogo vacío",
      tg_live: "[approx] Vivo (GFN)", tg_name: "[approx] Por nombre", tg_maybe: "[maybe] ¿Será?", tg_no: "[no] No",
      own_in: "[lib] Ya está en tu biblioteca de GFN", own_add: "[add] Añadir a mi biblioteca GFN",
      own_unsure: "[warn] No pude confirmar qué edición de Steam es la tuya (pulsa «Verificar mi biblioteca GFN»)",
      via_search: " (búsqueda GFN)", ids_line: "Steam {0} · GFN {1}", no_appid: "sin AppID",
      b_same: "[ok] Es el mismo", b_other: "[no] Es otro", dec_same: "decidido a mano (mismo)", dec_other: "decidido a mano (otro)",
      b_undo: "[undo] Deshacer", gfn_suggests: "GFN sugiere: {0}", other_appid: "{0} (otro AppID)",
      adding: "Añadiendo…", added_t: "Añadido [ok]", added_m: "Quedó en tu biblioteca de GFN. Pulsa «Verificar mi biblioteca GFN» para confirmarlo con GFN.",
      add_fail: "No se pudo añadir", err_generic: "error",
      ll_main: "[lib] {0} ya en tu biblioteca de GFN · [add] {1} por añadir", ll_amb: " · [warn] {0} con varias ediciones",
      ll_unav: " · [pause] {0} no disponibles ahora", ll_noid: " · [unk] {0} sin leer", ll_review: " · [maybe] {0} por revisar", ll_no: " · [no] {0} no existen en GFN",
      w_steps: "Inicio|Ir a Steam|Listo", auto_steps: "Biblioteca de Steam|Catálogo público|Catálogo completo de GFN|AppIDs de Steam|Autorevisión|Resumen",
      steam_steps: "Sesión|Biblioteca familiar|Leer juegos|Volver",
      step_of: "Paso {0} de {1} · {2}",
      b_cancel: "Cancelar", b_next: "Siguiente", b_back: "Atrás", b_go_steam: "Ir a Steam", b_close: "Cerrar", b_list: "Ver lista", b_stop: "Detener", b_retry: "Reintentar",
      w0_t: "Importar tu biblioteca familiar",
      w0_m: "Voy a leer por ti la lista de juegos de tu biblioteca familiar de Steam. Es solo lectura: no cambia nada en tu cuenta. Todo ocurre en esta misma pestaña.",
      w1_t: "Ir a Steam",
      w1_m: "Te llevaré a tu biblioteca familiar en Steam. Si no tienes la sesión iniciada, te ayudaré a entrar. Luego la lista se recorrerá sola (1 a 2 minutos, sin tocar la pantalla) y volverás aquí automáticamente.",
      w2_t: "¡Listo!", w2_m: "Se importaron {0} juegos. Comparando con el catálogo de GeForce NOW…",
      w2_ok: "Se importaron {0} juegos: [ok] {1} están en GeForce NOW, [approx] {2} coinciden por nombre y [no] {3} no están.",
      w2_nocat: "Se importaron {0} juegos, pero no pude bajar el catálogo de GeForce NOW. Pulsa «Actualizar catálogo» en el panel.",
      fmt_ms: "{0} min {1} s", fmt_s: "{0} s", of_n: "{0} de {1}", eta_left: "quedan ~{0}", eta_calc: "calculando tiempo…",
      working: "Trabajando…", slow: "GFN tarda en responder ({0}); sigue trabajando, no se ha colgado",
      l_crawl: "Rastreo del catálogo", l_ids: "AppIDs de GFN", l_find: "Búsqueda de [no]", l_gameids: "IDs de juegos", l_lib: "Tu biblioteca de GFN",
      l_editions: "Ediciones de Steam", l_fullcat: "Catálogo completo", a_s4_t: "AppIDs de Steam", l_newids: "AppIDs nuevos", l_checkno: "Verificación de [no]",
      l_verify_added: "Verificando lo añadido", l_verify_lib: "Verificando mi biblioteca GFN",
      act_meta: "Pidiendo detalles (AppID de Steam) de: {0}…", act_search: "Buscando en GFN: «{0}»", act_page: "Descargando la página {0} del catálogo de GFN",
      crawl_err: "Rastreo: {0}", st_stopped: "Detenido", st_ids_done: "AppIDs listos [ok]", st_search_done: "Búsqueda completa [ok]", st_crawl_done: "Rastreo completo [ok]",
      st_reading_ids: "Leyendo AppIDs de GFN… {0} de {1}", st_searching: "Buscando [no] en GFN… {0} de {1}",
      st_crawling: "Rastreando GFN… página {0}", st_crawling_of: "Rastreando GFN… página {0} de {1}", st_crawl_start: "Iniciando rastreo…",
      st_all_ids: "Todos los juegos de Steam ya tienen AppID", st_reading_n: "Leyendo AppIDs de {0} juegos…",
      st_nothing_find: "No hay [no] que buscar", st_finding: "Buscando {0} juegos en GFN…",
      st_csv_ok: "CSV exportado ({0} juegos)", st_csv_fail: "No pude exportar: {0}",
      csv_head: "nombre|appid|estado|titulo_gfn|estado_gfn", csv_lab: "En GFN (AppID)|En GFN (nombre)|Posible|No", csv_sugg: "sugiere:",
      e_no_meta_tpl: "Abre la ficha de cualquier juego en GFN (para copiar la petición de detalles) y reintenta.",
      e_no_tpl: "Aún no he visto una petición de la página. Abre Juegos o busca algo y reintenta.",
      e_tpl_cursor: "plantilla sin cursor", e_tpl_ids: "plantilla de detalles sin appIds",
      e_net: "error de red", e_timeout: "tiempo agotado",
      e_no_creds: "Aún no he visto credenciales de GFN. Abre la biblioteca o una ficha y reintenta.",
      need_creds_t: "Necesito tus credenciales de GFN",
      need_creds_m: "[go] Abre [menu] → Biblioteca (o la ficha de un juego tuyo) un momento. Yo sigo solo en cuanto las vea (espero hasta 90 s).",
      no_creds_err: "No vi credenciales de GFN. Abre [menu] → Biblioteca y reintenta.", no_response: "sin respuesta",
      fill_t: "Leyendo IDs de GFN", fill_m: "Busco en GFN {0} juegos que sé que están pero aún sin su ID (igual que buscarlos a mano)",
      verify_open: "Abro una ficha un momento para poder consultar a GFN…", verify_q: "Consultando a GFN el estado de {0} juegos…",
      before_t: "Antes de añadir", before_m: "Leo tu biblioteca de GFN para no repetir ninguno…",
      confirm_reread: "No pude releer tu biblioteca de GFN; los datos pueden estar desactualizados y podría intentar añadir juegos que ya tienes.\n\n¿Seguir igualmente?",
      cancelled_t: "Cancelado", cancelled_m: "No se añadió nada.",
      res_ed_t: "Resolviendo ediciones", res_ed_m: "Consulto a GFN qué edición de Steam corresponde a {0} juegos con varias versiones…",
      nothing_t: "Nada que añadir", nothing_m: "Todos los juegos disponibles ya están en tu biblioteca de GFN, o aún no tengo sus ID (pulsa «Rastrear GFN completo»).",
      confirm_add: "Voy a añadir {0} juegos a tu biblioteca de GFN, uno por uno (unos {1} min).\n\nEs lo mismo que pulsar «Lo tengo» en cada ficha, y puedes detenerlo cuando quieras.\n\nSolo se añade la variante de STEAM de cada juego (su ID de GFN, comprobado contra el AppID de Steam).{2}\n\nPrimeros: {3}…\n\n¿Seguir?",
      skip_n: "\n\nOmito {0} con varias ediciones sin resolver.",
      add_title: "Añadiendo a tu biblioteca de GFN",
      abort_429: "GFN pide ir más despacio (429). ", abort_auth: "GFN rechazó las credenciales ({0}). ", abort_3: "3 errores seguidos. ",
      done_stopped: "Detenido a medias", done_ok: "Listo [ok]", done_m1: "Añadidos {0} de {1}", failed_n: "fallaron {0}", verify_hint: "Falta verificar con GFN que quedaron guardados.",
      b_undo_batch: "Deshacer este lote", b_verify_gfn: "Verificar con GFN", undo_confirm: "¿Quitar de tu biblioteca de GFN los {0} juegos que acabo de añadir?",
      undo_t: "Deshaciendo el lote", undo_done_t: "Lote deshecho", undo_done_m: "Quité {0} juegos de tu biblioteca de GFN.",
      ver_done_t: "Verificación terminada", ver_fail_t: "No pude verificar", ver_ok_m: "GFN confirma {0} de {1} en tu biblioteca.",
      ver_rest: "Los {0} restantes no figuran como añadidos: pulsa [add] otra vez para reintentarlos.", ver_all: "Todo en orden [ok]",
      ver_fail_m: "Falta la plantilla de detalles; abre la ficha de cualquier juego y vuelve a pulsar Verificar.",
      vlib_t: "Biblioteca verificada", vlib_m: "Estado actualizado con lo que dice GFN ahora mismo. Las marcas [lib] y el botón [add] ya reflejan eso.",
      vlib_fail: "Falta la plantilla de detalles. Abre la ficha de cualquier juego y reintenta.",
      a_s1_t: "Leyendo tu biblioteca en Steam",
      a_s1_m: "Te llevo a Steam. La lista se recorre sola (1 a 2 minutos) y vuelvo aquí para seguir con el análisis. Solo lectura, no cambia nada en tu cuenta.",
      a_s1b_t: "Biblioteca de Steam", a_s1b_m: "Uso la guardada: {0} juegos (leída hace {1}).",
      ago_m: "{0} min", ago_h: "{0} h", ago_d: "{0} d",
      a_s2_t: "Catálogo público de Nvidia", a_s2_m: "Descargando la lista pública de GeForce NOW (rápida, sirve de base).",
      a_s2_fail: "No pude bajarlo ({0}). Sigo con el catálogo completo.",
      a_s3_t: "Catálogo completo de GFN", a_s3_reuse: "Ya lo tengo de hace {0} ({1} juegos). Lo reutilizo.",
      a_s3_prime: "Uso la búsqueda de GFN por mi cuenta (busco un juego y abro su ficha, sin lanzar nada) para aprender cómo pide el catálogo.",
      a_s3_manual: "No pude buscar solo. [go] Toca la lupa y busca cualquier juego; yo sigo después.",
      a_s3_nosearch: "No se captó ninguna búsqueda de GFN. Pulsa la lupa, busca un juego y reintenta.",
      a_s3_dl: "Descargando el catálogo completo de GFN, página por página",
      a_s4_all: "Todos los juegos ya tienen su AppID.",
      a_s4_prime: "Abro la ficha de un juego por mi cuenta (solo la abro, no la lanzo) para aprender cómo pide GFN los detalles.",
      a_s4_manual: "No pude abrir la ficha solo. [go] Toca CUALQUIER juego una vez para abrir su ficha; yo sigo después.",
      a_s4_none: "No se abrió ninguna ficha; sigo sin los AppIDs (el cruce será menos exacto).",
      a_s4_read: "Leyendo el AppID de Steam de {0} juegos de GFN (3 peticiones a la vez)", a_s4_int: "Se interrumpió: {0}. Sigo con lo que hay.",
      a_s5_t: "Autorevisión", a_s5_m: "Comparando tu biblioteca con GFN por AppID exacto y revisando lo que no cuadra.",
      a_s5_ver: "Verificando {0} juegos que no aparecen, con la búsqueda propia de GFN", a_s5_new: "Leyendo AppID de {0} títulos nuevos",
      a_s5_lib: "Leyendo el estado de tu biblioteca de GFN ({0} juegos)",
      a_done_t: "Análisis terminado", a_done_m: "De {0} juegos de tu biblioteca familiar:\n{1}",
      a_done_review: "\nLos «por revisar» tienen el mismo título pero otro AppID; decide cada uno con sus botones.",
      b_add_n: "[add] Añadir las {0} que faltan", b_review: "Revisar ({0})",
      a_stop_t: "Análisis detenido", a_stop_m: "Lo dejaste a medias. Puedes retomarlo con [play] Analizar todo; lo ya descargado se reutiliza.",
      a_err_t: "El análisis se detuvo",
      s_login_t: "Inicia sesión en Steam", s_login_m: "Inicia sesión aquí. Cuando termines, continuaré solo hasta tu biblioteca familiar.",
      s_check_t: "Comprobando tu sesión…", s_check_m: "Un momento.",
      s_need_t: "Necesitas iniciar sesión", s_need_m: "No veo una sesión de Steam abierta en este navegador. Inicia sesión y continuaré solo.", b_login: "Iniciar sesión en Steam",
      s_open_t: "Abriendo tu biblioteca familiar…", s_open_m: "Te llevo a Family Management → Library.",
      s_tab_t: "Abriendo la pestaña Library…", s_tab_m: "Esperando a que cargue la página.",
      s_lang_t: "Cambiando Steam a inglés…", s_lang_m: "Para leer tu lista sin fallos cambiaré el idioma de Steam a inglés un momento. Lo dejaré como estaba al terminar.",
      s_nolib_t: "No encontré la biblioteca familiar",
      s_nolib_m: "No veo la pestaña Library. ¿Tu cuenta está en un grupo familiar? Ábrela a mano (Family Management → Library) y pulsa Reintentar.",
      s_read_t: "Leyendo tus juegos…", s_read_m: "Recorriendo la lista. No toques la pantalla.", s_fail_t: "No pude leer la lista",
      s_load_m: "Cargando la lista completa…", s_scan: "Recorriendo la lista… {0}", s_scan_of: "Recorriendo la lista… {0} de {1}", s_none: "No encontré juegos en la lista.",
      s_done_t: "Listo: {0} juegos", s_done_m: "{0} con AppID", s_done_extra: " y {0} sin imagen", s_done_note: " (Steam indica {0})",
      s_done_back: ". Volviendo a GeForce NOW…", b_copyjson: "Copiar JSON", b_back_now: "Volver ahora"
    },
    it: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "Lingua",
      b_auto: "[play] Analizza tutto", b_auto2: "Rileggi Steam e analizza",
      addall_n: "[add] Aggiungi i mancanti ({0})", addall_0: "[add] Niente da aggiungere",
      lib_title: "Tutti i giochi",
      b_lib: "Libreria", b_tools: "Strumenti",
      steps_sum: "Passi singoli", b_update: "Aggiorna libreria", b_cat: "Aggiorna catalogo", b_crawl: "Scansiona tutto GFN",
      b_ids: "Ottieni AppID di GFN", b_find: "Cerca i [no] su GFN", b_exp: "Esporta CSV", b_verify: "Verifica la mia libreria GFN",
      import_sum: "Importa a mano (JSON)", import_ph: "Incolla qui il JSON esportato", b_import: "Importa", search_ph: "Cerca gioco…",
      f_all: "Tutti", f_yes: "[ok] Su GFN", f_name: "[approx] Per nome", f_maybe: "[maybe] Possibili", f_no: "[no] Non su GFN",
      help_t: "Come si usa",
      h1: "Premi [play] Analizza tutto. Vieni portato su Steam (accedi se richiesto), la libreria famiglia viene letta da sola e torni qui.",
      h2: "Si scarica il catalogo di GeForce NOW e i tuoi giochi vengono abbinati tramite AppID di Steam. Se GFN non apre da solo la scheda di un gioco, tocca un gioco qualsiasi quando richiesto.",
      h3: "Controlla le etichette: [ok] su GFN, [approx] abbinato per nome, [maybe] possibile, [no] non su GFN. Per [approx] e [maybe] conferma con «Stesso gioco» o «Diverso».",
      h4: "Premi [add] Aggiungi i mancanti per inserire quei giochi nella tua libreria GFN, uno alla volta. Puoi fermarti quando vuoi e poi annullare il lotto.",
      h5: "Usa «Verifica la mia libreria GFN» per confermare cosa ha davvero salvato GFN. «Esporta CSV» ti dà l'elenco completo.",
      h_tip: "Steam viene solo letto, mai modificato. «Passi singoli» esegue ogni fase da sola se qualcosa fallisce. «Rileggi Steam» serve quando la libreria famiglia è cambiata.",
      st_nodata: "Ancora nessun dato", st_loadcat: "{0} giochi · scarico il catalogo GFN…",
      st_summary: "{0} di {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "Scarico il catalogo di GeForce NOW…", st_cat_fail: "Impossibile scaricare il catalogo ({0})",
      st_bad_json: "JSON non valido", empty_cat: "catalogo vuoto",
      tg_live: "[approx] Live (GFN)", tg_name: "[approx] Per nome", tg_maybe: "[maybe] Forse", tg_no: "[no] No",
      own_in: "[lib] Già nella tua libreria GFN", own_add: "[add] Aggiungi alla mia libreria GFN",
      own_unsure: "[warn] Non ho capito quale edizione di Steam è la tua (premi «Verifica la mia libreria GFN»)",
      via_search: " (ricerca GFN)", ids_line: "Steam {0} · GFN {1}", no_appid: "senza AppID",
      b_same: "[ok] Stesso gioco", b_other: "[no] Diverso", dec_same: "deciso a mano (stesso)", dec_other: "deciso a mano (diverso)",
      b_undo: "[undo] Annulla", gfn_suggests: "GFN suggerisce: {0}", other_appid: "{0} (altro AppID)",
      adding: "Aggiungo…", added_t: "Aggiunto [ok]", added_m: "Ora è nella tua libreria GFN. Premi «Verifica la mia libreria GFN» per confermarlo con GFN.",
      add_fail: "Impossibile aggiungere", err_generic: "errore",
      ll_main: "[lib] {0} già nella tua libreria GFN · [add] {1} da aggiungere", ll_amb: " · [warn] {0} con più edizioni",
      ll_unav: " · [pause] {0} non disponibili ora", ll_noid: " · [unk] {0} non letti", ll_review: " · [maybe] {0} da rivedere", ll_no: " · [no] {0} non esistono su GFN",
      w_steps: "Inizio|Vai su Steam|Fatto", auto_steps: "Libreria Steam|Catalogo pubblico|Catalogo completo GFN|AppID Steam|Autocontrollo|Riepilogo",
      steam_steps: "Sessione|Libreria famiglia|Lettura giochi|Ritorno",
      step_of: "Passo {0} di {1} · {2}",
      b_cancel: "Annulla", b_next: "Avanti", b_back: "Indietro", b_go_steam: "Vai su Steam", b_close: "Chiudi", b_list: "Vedi elenco", b_stop: "Ferma", b_retry: "Riprova",
      w0_t: "Importa la tua libreria famiglia",
      w0_m: "Leggo per te l'elenco dei giochi della tua libreria famiglia di Steam. È solo lettura: non cambia nulla nel tuo account. Tutto avviene in questa stessa scheda.",
      w1_t: "Vai su Steam",
      w1_m: "Ti porto alla tua libreria famiglia su Steam. Se non hai effettuato l'accesso, ti aiuto a entrare. Poi l'elenco viene scorso da solo (1–2 minuti, senza toccare lo schermo) e torni qui automaticamente.",
      w2_t: "Fatto!", w2_m: "Importati {0} giochi. Confronto con il catalogo di GeForce NOW…",
      w2_ok: "Importati {0} giochi: [ok] {1} sono su GeForce NOW, [approx] {2} corrispondono per nome e [no] {3} non ci sono.",
      w2_nocat: "Importati {0} giochi, ma non sono riuscito a scaricare il catalogo di GeForce NOW. Premi «Aggiorna catalogo» nel pannello.",
      fmt_ms: "{0} min {1} s", fmt_s: "{0} s", of_n: "{0} di {1}", eta_left: "mancano ~{0}", eta_calc: "calcolo del tempo…",
      working: "Al lavoro…", slow: "GFN risponde lentamente ({0}); sta ancora lavorando, non si è bloccato",
      l_crawl: "Scansione del catalogo", l_ids: "AppID di GFN", l_find: "Ricerca dei [no]", l_gameids: "ID dei giochi", l_lib: "La tua libreria GFN",
      l_editions: "Edizioni di Steam", l_fullcat: "Catalogo completo", a_s4_t: "AppID Steam", l_newids: "Nuovi AppID", l_checkno: "Controllo dei [no]",
      l_verify_added: "Verifica di quanto aggiunto", l_verify_lib: "Verifica della mia libreria GFN",
      act_meta: "Richiedo i dettagli (AppID Steam) di: {0}…", act_search: "Cerco su GFN: «{0}»", act_page: "Scarico la pagina {0} del catalogo GFN",
      crawl_err: "Scansione: {0}", st_stopped: "Fermato", st_ids_done: "AppID pronti [ok]", st_search_done: "Ricerca completata [ok]", st_crawl_done: "Scansione completata [ok]",
      st_reading_ids: "Leggo gli AppID di GFN… {0} di {1}", st_searching: "Cerco i [no] su GFN… {0} di {1}",
      st_crawling: "Scansione di GFN… pagina {0}", st_crawling_of: "Scansione di GFN… pagina {0} di {1}", st_crawl_start: "Avvio della scansione…",
      st_all_ids: "Tutti i giochi Steam hanno già un AppID", st_reading_n: "Leggo gli AppID di {0} giochi…",
      st_nothing_find: "Nessun [no] da cercare", st_finding: "Cerco {0} giochi su GFN…",
      st_csv_ok: "CSV esportato ({0} giochi)", st_csv_fail: "Impossibile esportare: {0}",
      csv_head: "nome|appid|stato|titolo_gfn|stato_gfn", csv_lab: "Su GFN (AppID)|Su GFN (nome)|Possibile|No", csv_sugg: "suggerisce:",
      e_no_meta_tpl: "Apri la scheda di un gioco qualsiasi su GFN (così copio la richiesta dei dettagli) e riprova.",
      e_no_tpl: "Non ho ancora visto una richiesta della pagina. Apri Giochi o cerca qualcosa e riprova.",
      e_tpl_cursor: "modello senza cursore", e_tpl_ids: "modello dei dettagli senza appIds",
      e_net: "errore di rete", e_timeout: "tempo scaduto",
      e_no_creds: "Non ho ancora visto le credenziali di GFN. Apri la libreria o la scheda di un gioco e riprova.",
      need_creds_t: "Mi servono le tue credenziali GFN",
      need_creds_m: "[go] Apri per un momento [menu] → Libreria (o la scheda di un tuo gioco). Continuo da solo appena le vedo (attendo fino a 90 s).",
      no_creds_err: "Non ho visto le credenziali di GFN. Apri [menu] → Libreria e riprova.", no_response: "nessuna risposta",
      fill_t: "Lettura degli ID GFN", fill_m: "Cerco su GFN {0} giochi che so presenti ma ancora senza ID (come cercarli a mano)",
      verify_open: "Apro per un momento la scheda di un gioco per poter interrogare GFN…", verify_q: "Chiedo a GFN lo stato di {0} giochi…",
      before_t: "Prima di aggiungere", before_m: "Leggo la tua libreria GFN per non ripetere nulla…",
      confirm_reread: "Non sono riuscito a rileggere la tua libreria GFN; i dati potrebbero essere obsoleti e potrei provare ad aggiungere giochi che hai già.\n\nContinuare comunque?",
      cancelled_t: "Annullato", cancelled_m: "Non è stato aggiunto nulla.",
      res_ed_t: "Risoluzione delle edizioni", res_ed_m: "Chiedo a GFN quale edizione di Steam corrisponde a {0} giochi con più versioni…",
      nothing_t: "Niente da aggiungere", nothing_m: "Tutti i giochi disponibili sono già nella tua libreria GFN, oppure non ho ancora i loro ID (premi «Scansiona tutto GFN»).",
      confirm_add: "Sto per aggiungere {0} giochi alla tua libreria GFN, uno alla volta (circa {1} min).\n\nÈ come premere «Ce l'ho» nella scheda di ogni gioco, e puoi fermarti quando vuoi.\n\nViene aggiunta solo la variante STEAM di ogni gioco (il suo ID GFN, verificato con l'AppID di Steam).{2}\n\nPrimi: {3}…\n\nContinuare?",
      skip_n: "\n\nSalto {0} con edizioni non risolte.",
      add_title: "Aggiunta alla tua libreria GFN",
      abort_429: "GFN chiede di andare più piano (429). ", abort_auth: "GFN ha rifiutato le credenziali ({0}). ", abort_3: "3 errori di fila. ",
      done_stopped: "Fermato a metà", done_ok: "Fatto [ok]", done_m1: "Aggiunti {0} di {1}", failed_n: "{0} falliti", verify_hint: "Resta da verificare con GFN che siano stati salvati.",
      b_undo_batch: "Annulla questo lotto", b_verify_gfn: "Verifica con GFN", undo_confirm: "Rimuovere dalla tua libreria GFN i {0} giochi appena aggiunti?",
      undo_t: "Annullamento del lotto", undo_done_t: "Lotto annullato", undo_done_m: "Rimossi {0} giochi dalla tua libreria GFN.",
      ver_done_t: "Verifica terminata", ver_fail_t: "Impossibile verificare", ver_ok_m: "GFN conferma {0} di {1} nella tua libreria.",
      ver_rest: "I restanti {0} non risultano aggiunti: premi di nuovo [add] per riprovare.", ver_all: "Tutto a posto [ok]",
      ver_fail_m: "Manca il modello dei dettagli; apri la scheda di un gioco qualsiasi e premi di nuovo Verifica.",
      vlib_t: "Libreria verificata", vlib_m: "Stato aggiornato con ciò che dice GFN adesso. I simboli [lib] e il pulsante [add] ora lo riflettono.",
      vlib_fail: "Manca il modello dei dettagli. Apri la scheda di un gioco qualsiasi e riprova.",
      a_s1_t: "Lettura della tua libreria su Steam",
      a_s1_m: "Ti porto su Steam. L'elenco viene scorso da solo (1–2 minuti) e torno qui per continuare l'analisi. Solo lettura, nulla cambia nel tuo account.",
      a_s1b_t: "Libreria Steam", a_s1b_m: "Uso quella salvata: {0} giochi (letta {1} fa).",
      ago_m: "{0} min", ago_h: "{0} h", ago_d: "{0} g",
      a_s2_t: "Catalogo pubblico di Nvidia", a_s2_m: "Scarico l'elenco pubblico di GeForce NOW (veloce, fa da base).",
      a_s2_fail: "Impossibile scaricarlo ({0}). Continuo con il catalogo completo.",
      a_s3_t: "Catalogo completo GFN", a_s3_reuse: "Ce l'ho già da {0} ({1} giochi). Lo riutilizzo.",
      a_s3_prime: "Uso da solo la ricerca di GFN (cerco un gioco e apro la sua scheda, senza avviare nulla) per capire come richiede il catalogo.",
      a_s3_manual: "Non sono riuscito a cercare da solo. [go] Tocca la lente e cerca un gioco qualsiasi; continuo dopo.",
      a_s3_nosearch: "Nessuna ricerca di GFN rilevata. Tocca la lente, cerca un gioco e riprova.",
      a_s3_dl: "Scarico il catalogo completo di GFN, pagina per pagina",
      a_s4_all: "Tutti i giochi hanno già il loro AppID.",
      a_s4_prime: "Apro da solo la scheda di un gioco (solo aprirla, non avviarla) per capire come GFN richiede i dettagli.",
      a_s4_manual: "Non sono riuscito ad aprire la scheda da solo. [go] Tocca UN gioco qualsiasi per aprire la sua scheda; continuo dopo.",
      a_s4_none: "Nessuna scheda aperta; continuo senza gli AppID (l'abbinamento sarà meno preciso).",
      a_s4_read: "Leggo l'AppID Steam di {0} giochi GFN (3 richieste alla volta)", a_s4_int: "Interrotto: {0}. Continuo con ciò che ho.",
      a_s5_t: "Autocontrollo", a_s5_m: "Confronto la tua libreria con GFN per AppID esatto e ricontrollo ciò che non quadra.",
      a_s5_ver: "Verifico {0} giochi che non compaiono, con la ricerca di GFN", a_s5_new: "Leggo l'AppID di {0} nuovi titoli",
      a_s5_lib: "Leggo lo stato della tua libreria GFN ({0} giochi)",
      a_done_t: "Analisi terminata", a_done_m: "Su {0} giochi della tua libreria famiglia:\n{1}",
      a_done_review: "\nQuelli «da rivedere» hanno lo stesso titolo ma un altro AppID; decidi ciascuno con i suoi pulsanti.",
      b_add_n: "[add] Aggiungi i {0} mancanti", b_review: "Rivedi ({0})",
      a_stop_t: "Analisi fermata", a_stop_m: "L'hai lasciata a metà. Riprendila con [play] Analizza tutto; ciò che è già stato scaricato viene riutilizzato.",
      a_err_t: "L'analisi si è fermata",
      s_login_t: "Accedi a Steam", s_login_m: "Accedi qui. Quando hai finito, continuo da solo fino alla tua libreria famiglia.",
      s_check_t: "Controllo la tua sessione…", s_check_m: "Un momento.",
      s_need_t: "Devi accedere", s_need_m: "Non vedo una sessione Steam aperta in questo browser. Accedi e continuo da solo.", b_login: "Accedi a Steam",
      s_open_t: "Apro la tua libreria famiglia…", s_open_m: "Ti porto a Family Management → Library.",
      s_tab_t: "Apro la scheda Library…", s_tab_m: "Attendo il caricamento della pagina.",
      s_lang_t: "Passo Steam all'inglese…", s_lang_m: "Per leggere la lista in modo affidabile imposto Steam in inglese per un momento. Alla fine rimetto la lingua com'era.",
      s_nolib_t: "Non ho trovato la libreria famiglia",
      s_nolib_m: "Non vedo la scheda Library. Il tuo account è in un gruppo famiglia? Aprila a mano (Family Management → Library) e premi Riprova.",
      s_read_t: "Leggo i tuoi giochi…", s_read_m: "Scorro l'elenco. Non toccare lo schermo.", s_fail_t: "Non sono riuscito a leggere l'elenco",
      s_load_m: "Carico l'elenco completo…", s_scan: "Scorro l'elenco… {0}", s_scan_of: "Scorro l'elenco… {0} di {1}", s_none: "Non ho trovato giochi nell'elenco.",
      s_done_t: "Fatto: {0} giochi", s_done_m: "{0} con AppID", s_done_extra: " e {0} senza immagine", s_done_note: " (Steam indica {0})",
      s_done_back: ". Torno a GeForce NOW…", b_copyjson: "Copia JSON", b_back_now: "Torna ora"
    },
    ja: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "言語",
      b_auto: "[play] すべて分析", b_auto2: "Steamを再読込して分析",
      addall_n: "[add] 不足分を追加 ({0})", addall_0: "[add] 追加するものはありません",
      lib_title: "すべてのゲーム",
      b_lib: "ライブラリ", b_tools: "ツール",
      steps_sum: "個別ステップ", b_update: "ライブラリを更新", b_cat: "カタログを更新", b_crawl: "GFN全体をクロール",
      b_ids: "GFNのAppIDを取得", b_find: "GFNで[no]を検索", b_exp: "CSVを書き出す", b_verify: "GFNライブラリを確認",
      import_sum: "手動でインポート (JSON)", import_ph: "書き出したJSONをここに貼り付け", b_import: "インポート", search_ph: "ゲームを検索…",
      f_all: "すべて", f_yes: "[ok] GFNにあり", f_name: "[approx] 名前一致", f_maybe: "[maybe] 候補", f_no: "[no] GFNになし",
      help_t: "使い方",
      h1: "「[play] すべて分析」を押します。Steamに移動し（必要ならログイン）、ファミリーライブラリを自動で読み取って、ここに戻ります。",
      h2: "GeForce NOWのカタログをダウンロードし、SteamのAppIDでゲームを照合します。GFNがゲームページを自動で開けない場合は、案内に従って任意のゲームを一度タップしてください。",
      h3: "タグを確認します: [ok] GFNにあり、[approx] 名前が一致、? 候補、[no] GFNになし。[approx] と [maybe] は「同じゲーム」か「別のゲーム」で確定します。",
      h4: "「[add] 不足分を追加」を押すと、それらのゲームを1つずつGFNライブラリに追加します。いつでも停止でき、あとでまとめて取り消せます。",
      h5: "「GFNライブラリを確認」で、GFNに実際に保存されている内容を確認できます。「CSVを書き出す」で全一覧を取得できます。",
      h_tip: "Steamは読み取るだけで、変更はしません。うまくいかない場合は「個別ステップ」で各段階を単独で実行できます。「Steamを再読込」はファミリーライブラリが変わったときに使います。",
      st_nodata: "データがありません", st_loadcat: "{0} 本 · GFNカタログをダウンロード中…",
      st_summary: "{1} 本中 {0} 本 · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "GeForce NOWカタログをダウンロード中…", st_cat_fail: "カタログをダウンロードできませんでした ({0})",
      st_bad_json: "JSONが無効です", empty_cat: "カタログが空です",
      tg_live: "[approx] ライブ (GFN)", tg_name: "[approx] 名前一致", tg_maybe: "[maybe] もしかして", tg_no: "[no] なし",
      own_in: "[lib] GFNライブラリに登録済み", own_add: "[add] GFNライブラリに追加",
      own_unsure: "[warn] どのSteamエディションか判別できませんでした（「GFNライブラリを確認」を押してください）",
      via_search: " (GFN検索)", ids_line: "Steam {0} · GFN {1}", no_appid: "AppIDなし",
      b_same: "[ok] 同じゲーム", b_other: "[no] 別のゲーム", dec_same: "手動で決定 (同じ)", dec_other: "手動で決定 (別)",
      b_undo: "[undo] 元に戻す", gfn_suggests: "GFNの候補: {0}", other_appid: "{0} (別のAppID)",
      adding: "追加中…", added_t: "追加しました [ok]", added_m: "GFNライブラリに入りました。「GFNライブラリを確認」でGFN側の状態を確かめてください。",
      add_fail: "追加できませんでした", err_generic: "エラー",
      ll_main: "[lib] GFNライブラリに登録済み {0} · [add] 追加予定 {1}", ll_amb: " · [warn] 複数エディション {0}",
      ll_unav: " · [pause] 現在利用不可 {0}", ll_noid: " · [unk] 未読込 {0}", ll_review: " · [maybe] 要確認 {0}", ll_no: " · [no] GFNに存在しない {0}",
      w_steps: "開始|Steamへ|完了", auto_steps: "Steamライブラリ|公開カタログ|GFN完全カタログ|Steam AppID|自己チェック|まとめ",
      steam_steps: "セッション|ファミリーライブラリ|ゲーム読み取り|戻る",
      step_of: "ステップ {0} / {1} · {2}",
      b_cancel: "キャンセル", b_next: "次へ", b_back: "戻る", b_go_steam: "Steamへ移動", b_close: "閉じる", b_list: "一覧を見る", b_stop: "停止", b_retry: "再試行",
      w0_t: "ファミリーライブラリをインポート",
      w0_m: "Steamのファミリーライブラリのゲーム一覧を代わりに読み取ります。読み取り専用で、アカウントは一切変更されません。すべてこのタブ内で行われます。",
      w1_t: "Steamへ移動",
      w1_m: "Steamのファミリーライブラリに移動します。ログインしていない場合はログインをお手伝いします。その後、一覧が自動でスクロールされ（1〜2分、画面に触れないでください）、自動でここに戻ります。",
      w2_t: "完了！", w2_m: "{0} 本をインポートしました。GeForce NOWのカタログと照合中…",
      w2_ok: "{0} 本をインポートしました: [ok] {1} 本がGeForce NOWにあり、[approx] {2} 本が名前で一致、[no] {3} 本はありません。",
      w2_nocat: "{0} 本をインポートしましたが、GeForce NOWのカタログをダウンロードできませんでした。パネルの「カタログを更新」を押してください。",
      fmt_ms: "{0}分{1}秒", fmt_s: "{0}秒", of_n: "{0} / {1}", eta_left: "残り約{0}", eta_calc: "時間を計算中…",
      working: "処理中…", slow: "GFNの応答が遅れています ({0})。処理は続いており、止まってはいません",
      l_crawl: "カタログのクロール", l_ids: "GFNのAppID", l_find: "[no]の検索", l_gameids: "ゲームID", l_lib: "あなたのGFNライブラリ",
      l_editions: "Steamエディション", l_fullcat: "完全カタログ", a_s4_t: "Steam AppID", l_newids: "新しいAppID", l_checkno: "[no]の確認",
      l_verify_added: "追加分を確認中", l_verify_lib: "GFNライブラリを確認中",
      act_meta: "詳細（SteamのAppID）を取得中: {0}…", act_search: "GFNで検索中: 「{0}」", act_page: "GFNカタログの {0} ページ目をダウンロード中",
      crawl_err: "クロール: {0}", st_stopped: "停止しました", st_ids_done: "AppIDの取得完了 [ok]", st_search_done: "検索完了 [ok]", st_crawl_done: "クロール完了 [ok]",
      st_reading_ids: "GFNのAppIDを読み取り中… {0} / {1}", st_searching: "GFNで[no]を検索中… {0} / {1}",
      st_crawling: "GFNをクロール中… {0} ページ目", st_crawling_of: "GFNをクロール中… {0} / {1} ページ", st_crawl_start: "クロールを開始中…",
      st_all_ids: "Steamのゲームはすべて取得済みです", st_reading_n: "{0} 本のAppIDを読み取り中…",
      st_nothing_find: "検索する[no]はありません", st_finding: "GFNで {0} 本を検索中…",
      st_csv_ok: "CSVを書き出しました ({0} 本)", st_csv_fail: "書き出せませんでした: {0}",
      csv_head: "名前|appid|状態|gfnタイトル|gfn状態", csv_lab: "GFNにあり (AppID)|GFNにあり (名前)|候補|なし", csv_sugg: "候補:",
      e_no_meta_tpl: "GFNで任意のゲームのページを開いて（詳細リクエストをコピーするため）、もう一度お試しください。",
      e_no_tpl: "ページからのリクエストをまだ確認できていません。ゲーム一覧を開くか何か検索して、もう一度お試しください。",
      e_tpl_cursor: "カーソルのないリクエストテンプレート", e_tpl_ids: "appIdsのない詳細テンプレート",
      e_net: "ネットワークエラー", e_timeout: "タイムアウトしました",
      e_no_creds: "GFNの認証情報をまだ確認できていません。ライブラリかゲームのページを開いて、もう一度お試しください。",
      need_creds_t: "GFNの認証情報が必要です",
      need_creds_m: "[go] [menu] → ライブラリ（または所有ゲームのページ）を少しの間開いてください。認証情報が確認できたら自動で続行します（最大90秒待機）。",
      no_creds_err: "GFNの認証情報を確認できませんでした。[menu] → ライブラリを開いて、もう一度お試しください。", no_response: "応答なし",
      fill_t: "GFNのIDを読み取り中", fill_m: "GFNに存在するがIDが未取得のゲーム {0} 本を検索中（手動で検索するのと同じ方法です）",
      verify_open: "GFNに問い合わせるため、ゲームのページを少しの間開きます…", verify_q: "{0} 本の状態をGFNに問い合わせ中…",
      before_t: "追加の前に", before_m: "重複しないよう、GFNライブラリを読み取り中…",
      confirm_reread: "GFNライブラリを再読込できませんでした。データが古い可能性があり、すでに持っているゲームを追加しようとするかもしれません。\n\nそれでも続行しますか？",
      cancelled_t: "キャンセルしました", cancelled_m: "何も追加されていません。",
      res_ed_t: "エディションを解決中", res_ed_m: "複数バージョンのある {0} 本について、どのSteamエディションが該当するかGFNに問い合わせ中…",
      nothing_t: "追加するものはありません", nothing_m: "利用可能なゲームはすべてGFNライブラリに登録済みか、まだIDがありません（「GFN全体をクロール」を押してください）。",
      confirm_add: "{0} 本のゲームをGFNライブラリに1つずつ追加します（約{1}分）。\n\n各ゲームのページで「持っている」を押すのと同じ操作で、いつでも停止できます。\n\n追加されるのは各ゲームのSTEAM版のみです（GFNのIDをSteamのAppIDと照合済み）。{2}\n\n最初の数本: {3}…\n\n続行しますか？",
      skip_n: "\n\nエディションが未解決の {0} 本はスキップします。",
      add_title: "GFNライブラリに追加中",
      abort_429: "GFNから速度を落とすよう求められました (429)。", abort_auth: "GFNが認証情報を拒否しました ({0})。", abort_3: "3回連続でエラーになりました。",
      done_stopped: "途中で停止しました", done_ok: "完了 [ok]", done_m1: "{1} 本中 {0} 本を追加しました", failed_n: "{0} 本失敗", verify_hint: "保存されたかどうかは、まだGFNで確認していません。",
      b_undo_batch: "このバッチを取り消す", b_verify_gfn: "GFNで確認", undo_confirm: "いま追加した {0} 本をGFNライブラリから削除しますか？",
      undo_t: "バッチを取り消し中", undo_done_t: "バッチを取り消しました", undo_done_m: "GFNライブラリから {0} 本を削除しました。",
      ver_done_t: "確認が完了しました", ver_fail_t: "確認できませんでした", ver_ok_m: "GFNはライブラリ内の {1} 本中 {0} 本を確認しました。",
      ver_rest: "残りの {0} 本は追加済みと表示されていません。もう一度 [add] を押して再試行してください。", ver_all: "すべて問題なし [ok]",
      ver_fail_m: "詳細テンプレートがありません。任意のゲームのページを開いて、もう一度「確認」を押してください。",
      vlib_t: "ライブラリを確認しました", vlib_m: "GFNの現在の情報で状態を更新しました。[lib]マークと[add]ボタンに反映されています。",
      vlib_fail: "詳細テンプレートがありません。任意のゲームのページを開いて、もう一度お試しください。",
      a_s1_t: "Steamでライブラリを読み取り中",
      a_s1_m: "Steamに移動します。一覧は自動でスクロールされ（1〜2分）、終わったらここに戻って分析を続けます。読み取り専用で、アカウントは変更されません。",
      a_s1b_t: "Steamライブラリ", a_s1b_m: "保存済みのものを使用: {0} 本（{1}前に読み取り）。",
      ago_m: "{0}分", ago_h: "{0}時間", ago_d: "{0}日",
      a_s2_t: "Nvidia公開カタログ", a_s2_m: "GeForce NOWの公開リストをダウンロード中（高速で、基準として使います）。",
      a_s2_fail: "ダウンロードできませんでした ({0})。完全カタログで続行します。",
      a_s3_t: "GFN完全カタログ", a_s3_reuse: "{0}前のものがすでにあります（{1} 本）。再利用します。",
      a_s3_prime: "GFNの検索を自分で操作し（ゲームを検索してそのページを開くだけで、起動はしません）、カタログの取得方法を学習します。",
      a_s3_manual: "自動で検索できませんでした。[go] 虫眼鏡をタップして任意のゲームを検索してください。その後は自動で続行します。",
      a_s3_nosearch: "GFNの検索を検出できませんでした。虫眼鏡をタップしてゲームを検索し、もう一度お試しください。",
      a_s3_dl: "GFNの完全カタログをページごとにダウンロード中",
      a_s4_all: "すべてのゲームのAppIDがそろっています。",
      a_s4_prime: "ゲームのページを自分で開き（開くだけで、起動はしません）、GFNが詳細を取得する方法を学習します。",
      a_s4_manual: "自動でページを開けませんでした。[go] 任意のゲームを一度タップしてページを開いてください。その後は自動で続行します。",
      a_s4_none: "ページが開かれませんでした。AppIDなしで続行します（照合の精度は下がります）。",
      a_s4_read: "GFNの {0} 本のSteam AppIDを読み取り中（同時に3リクエスト）", a_s4_int: "中断しました: {0}。ある分で続行します。",
      a_s5_t: "自己チェック", a_s5_m: "AppIDの完全一致でライブラリとGFNを比較し、合わない点を再確認しています。",
      a_s5_ver: "見つからなかった {0} 本をGFN自身の検索で確認中", a_s5_new: "新しい {0} タイトルのAppIDを読み取り中",
      a_s5_lib: "GFNライブラリの状態を読み取り中（{0} 本）",
      a_done_t: "分析が完了しました", a_done_m: "ファミリーライブラリの {0} 本のうち:\n{1}",
      a_done_review: "\n「要確認」は同じタイトルでAppIDが異なるものです。それぞれのボタンで判断してください。",
      b_add_n: "[add] 不足の {0} 本を追加", b_review: "確認する ({0})",
      a_stop_t: "分析を停止しました", a_stop_m: "途中で止まっています。「[play] すべて分析」で再開できます。ダウンロード済みのデータは再利用されます。",
      a_err_t: "分析が停止しました",
      s_login_t: "Steamにログイン", s_login_m: "ここでログインしてください。完了したら、ファミリーライブラリまで自動で続行します。",
      s_check_t: "セッションを確認中…", s_check_m: "少々お待ちください。",
      s_need_t: "ログインが必要です", s_need_m: "このブラウザでSteamのセッションが見つかりません。ログインすると自動で続行します。", b_login: "Steamにログイン",
      s_open_t: "ファミリーライブラリを開いています…", s_open_m: "Family Management → Library に移動します。",
      s_tab_t: "Libraryタブを開いています…", s_tab_m: "ページの読み込みを待っています。",
      s_lang_t: "Steam を英語に切り替えています…", s_lang_m: "リストを確実に読み取るため、Steam の言語を一時的に英語に切り替えます。完了したら元に戻します。",
      s_nolib_t: "ファミリーライブラリが見つかりません",
      s_nolib_m: "Libraryタブが見つかりません。アカウントはファミリーグループに入っていますか？ 手動で開き（Family Management → Library）、再試行を押してください。",
      s_read_t: "ゲームを読み取り中…", s_read_m: "一覧をスクロールしています。画面に触れないでください。", s_fail_t: "一覧を読み取れませんでした",
      s_load_m: "一覧全体を読み込み中…", s_scan: "一覧をスキャン中… {0}", s_scan_of: "一覧をスキャン中… {0} / {1}", s_none: "一覧にゲームが見つかりませんでした。",
      s_done_t: "完了: {0} 本", s_done_m: "AppIDあり {0} 本", s_done_extra: "、画像なし {0} 本", s_done_note: " (Steamの表示: {0})",
      s_done_back: "。GeForce NOWに戻ります…", b_copyjson: "JSONをコピー", b_back_now: "今すぐ戻る"
    },
    zh: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "语言",
      b_auto: "[play] 全部分析", b_auto2: "重新读取 Steam 并分析",
      addall_n: "[add] 添加缺少的游戏 ({0})", addall_0: "[add] 没有需要添加的",
      lib_title: "全部游戏",
      b_lib: "游戏库", b_tools: "工具",
      steps_sum: "单独步骤", b_update: "更新游戏库", b_cat: "更新目录", b_crawl: "抓取完整 GFN",
      b_ids: "获取 GFN 的 AppID", b_find: "在 GFN 中查找 [no]", b_exp: "导出 CSV", b_verify: "验证我的 GFN 游戏库",
      import_sum: "手动导入 (JSON)", import_ph: "在此粘贴导出的 JSON", b_import: "导入", search_ph: "搜索游戏…",
      f_all: "全部", f_yes: "[ok] 在 GFN 中", f_name: "[approx] 按名称", f_maybe: "[maybe] 可能", f_no: "[no] 不在 GFN",
      help_t: "使用方法",
      h1: "点击「[play] 全部分析」。会跳转到 Steam（需要时请登录），自动读取你的家庭库，然后回到这里。",
      h2: "下载 GeForce NOW 目录，并按 Steam AppID 匹配你的游戏。如果 GFN 没有自动打开游戏页面，请在提示时点一下任意游戏。",
      h3: "查看标签：[ok] 在 GFN 中，[approx] 按名称匹配，? 可能匹配，[no] 不在 GFN。对 [approx] 和 [maybe] 的条目，请用「同一个游戏」或「不是同一个」确认。",
      h4: "点击「[add] 添加缺少的游戏」，把这些游戏逐个加入你的 GFN 游戏库。可随时停止，之后也可以撤销这一批。",
      h5: "用「验证我的 GFN 游戏库」确认 GFN 实际保存了什么。「导出 CSV」可得到完整列表。",
      h_tip: "只读取 Steam，不会修改。出问题时，可用「单独步骤」分别运行各个阶段。家庭库有变化时，请用「重新读取 Steam」。",
      st_nodata: "暂无数据", st_loadcat: "{0} 个游戏 · 正在下载 GFN 目录…",
      st_summary: "{1} 个中的 {0} 个 · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "正在下载 GeForce NOW 目录…", st_cat_fail: "无法下载目录 ({0})",
      st_bad_json: "JSON 无效", empty_cat: "目录为空",
      tg_live: "[approx] 实时 (GFN)", tg_name: "[approx] 按名称", tg_maybe: "[maybe] 也许", tg_no: "[no] 否",
      own_in: "[lib] 已在你的 GFN 游戏库中", own_add: "[add] 添加到我的 GFN 游戏库",
      own_unsure: "[warn] 无法确认哪个 Steam 版本是你的（请点「验证我的 GFN 游戏库」）",
      via_search: " (GFN 搜索)", ids_line: "Steam {0} · GFN {1}", no_appid: "无 AppID",
      b_same: "[ok] 同一个游戏", b_other: "[no] 不是同一个", dec_same: "已手动确认（相同）", dec_other: "已手动确认（不同）",
      b_undo: "[undo] 撤销", gfn_suggests: "GFN 建议: {0}", other_appid: "{0}（另一个 AppID）",
      adding: "正在添加…", added_t: "已添加 [ok]", added_m: "已加入你的 GFN 游戏库。点「验证我的 GFN 游戏库」向 GFN 确认。",
      add_fail: "无法添加", err_generic: "错误",
      ll_main: "[lib] {0} 个已在你的 GFN 游戏库 · [add] {1} 个待添加", ll_amb: " · [warn] {0} 个有多个版本",
      ll_unav: " · [pause] {0} 个暂不可用", ll_noid: " · [unk] {0} 个未读取", ll_review: " · [maybe] {0} 个待查看", ll_no: " · [no] {0} 个不在 GFN",
      w_steps: "开始|前往 Steam|完成", auto_steps: "Steam 游戏库|公开目录|GFN 完整目录|Steam AppID|自检|总结",
      steam_steps: "登录状态|家庭库|读取游戏|返回",
      step_of: "第 {0} 步，共 {1} 步 · {2}",
      b_cancel: "取消", b_next: "下一步", b_back: "上一步", b_go_steam: "前往 Steam", b_close: "关闭", b_list: "查看列表", b_stop: "停止", b_retry: "重试",
      w0_t: "导入你的家庭库",
      w0_m: "我会替你读取 Steam 家庭库的游戏列表。这是只读操作：不会更改你的账户。全部在当前标签页内完成。",
      w1_t: "前往 Steam",
      w1_m: "我会带你前往 Steam 上的家庭库。如果你还没登录，我会帮你登录。之后列表会自动滚动（1 到 2 分钟，请勿触碰屏幕），并自动回到这里。",
      w2_t: "完成！", w2_m: "已导入 {0} 个游戏。正在与 GeForce NOW 目录比对…",
      w2_ok: "已导入 {0} 个游戏：[ok] {1} 个在 GeForce NOW 中，[approx] {2} 个按名称匹配，[no] {3} 个不在。",
      w2_nocat: "已导入 {0} 个游戏，但无法下载 GeForce NOW 目录。请点面板中的「更新目录」。",
      fmt_ms: "{0} 分 {1} 秒", fmt_s: "{0} 秒", of_n: "{0} / {1}", eta_left: "还剩约 {0}", eta_calc: "正在估算时间…",
      working: "处理中…", slow: "GFN 响应较慢（{0}）；仍在处理，并没有卡住",
      l_crawl: "目录抓取", l_ids: "GFN 的 AppID", l_find: "[no] 搜索", l_gameids: "游戏 ID", l_lib: "你的 GFN 游戏库",
      l_editions: "Steam 版本", l_fullcat: "完整目录", a_s4_t: "Steam AppID", l_newids: "新的 AppID", l_checkno: "检查 [no]",
      l_verify_added: "正在验证已添加的游戏", l_verify_lib: "正在验证我的 GFN 游戏库",
      act_meta: "正在请求详情（Steam AppID）：{0}…", act_search: "正在 GFN 中搜索：「{0}」", act_page: "正在下载 GFN 目录的第 {0} 页",
      crawl_err: "抓取：{0}", st_stopped: "已停止", st_ids_done: "AppID 已就绪 [ok]", st_search_done: "搜索完成 [ok]", st_crawl_done: "抓取完成 [ok]",
      st_reading_ids: "正在读取 GFN 的 AppID… {0} / {1}", st_searching: "正在 GFN 中搜索 [no]… {0} / {1}",
      st_crawling: "正在抓取 GFN… 第 {0} 页", st_crawling_of: "正在抓取 GFN… 第 {0} / {1} 页", st_crawl_start: "正在开始抓取…",
      st_all_ids: "所有 Steam 游戏都已有 AppID", st_reading_n: "正在读取 {0} 个游戏的 AppID…",
      st_nothing_find: "没有需要搜索的 [no]", st_finding: "正在 GFN 中搜索 {0} 个游戏…",
      st_csv_ok: "已导出 CSV（{0} 个游戏）", st_csv_fail: "无法导出：{0}",
      csv_head: "名称|appid|状态|gfn标题|gfn状态", csv_lab: "在 GFN 中 (AppID)|在 GFN 中 (名称)|可能|否", csv_sugg: "建议：",
      e_no_meta_tpl: "请在 GFN 中打开任意游戏的页面（以便我复制详情请求），然后重试。",
      e_no_tpl: "我还没有看到页面发出的请求。请打开游戏列表或搜索点什么，然后重试。",
      e_tpl_cursor: "请求模板中没有 cursor", e_tpl_ids: "详情模板中没有 appIds",
      e_net: "网络错误", e_timeout: "超时",
      e_no_creds: "我还没有看到 GFN 的凭据。请打开游戏库或某个游戏页面，然后重试。",
      need_creds_t: "我需要你的 GFN 凭据",
      need_creds_m: "[go] 请稍微打开一下 [menu] → 游戏库（或你拥有的某个游戏的页面）。一看到凭据我就会自动继续（最多等待 90 秒）。",
      no_creds_err: "没有看到 GFN 的凭据。请打开 [menu] → 游戏库后重试。", no_response: "无响应",
      fill_t: "正在读取 GFN 的 ID", fill_m: "正在 GFN 中搜索 {0} 个已知存在但还没有 ID 的游戏（等同于手动搜索）",
      verify_open: "我先打开一个游戏页面，以便向 GFN 查询…", verify_q: "正在向 GFN 查询 {0} 个游戏的状态…",
      before_t: "添加之前", before_m: "正在读取你的 GFN 游戏库，避免重复添加…",
      confirm_reread: "无法重新读取你的 GFN 游戏库；数据可能已过期，我可能会尝试添加你已拥有的游戏。\n\n仍要继续吗？",
      cancelled_t: "已取消", cancelled_m: "没有添加任何内容。",
      res_ed_t: "正在确定版本", res_ed_m: "正在向 GFN 询问 {0} 个有多个版本的游戏分别对应哪个 Steam 版本…",
      nothing_t: "没有需要添加的", nothing_m: "所有可用的游戏都已在你的 GFN 游戏库中，或者我还没有它们的 ID（请点「抓取完整 GFN」）。",
      confirm_add: "我将把 {0} 个游戏逐个添加到你的 GFN 游戏库（约 {1} 分钟）。\n\n这与在每个游戏页面点「我已拥有」相同，你可以随时停止。\n\n只会添加每个游戏的 STEAM 版本（其 GFN ID，已与 Steam AppID 核对）。{2}\n\n最先的几个：{3}…\n\n要继续吗？",
      skip_n: "\n\n将跳过 {0} 个版本尚未确定的游戏。",
      add_title: "正在添加到你的 GFN 游戏库",
      abort_429: "GFN 要求放慢速度 (429)。", abort_auth: "GFN 拒绝了凭据 ({0})。", abort_3: "连续 3 次出错。",
      done_stopped: "中途停止", done_ok: "完成 [ok]", done_m1: "已添加 {1} 个中的 {0} 个", failed_n: "{0} 个失败", verify_hint: "还需要向 GFN 确认它们是否已保存。",
      b_undo_batch: "撤销这一批", b_verify_gfn: "向 GFN 验证", undo_confirm: "要从你的 GFN 游戏库中移除刚刚添加的 {0} 个游戏吗？",
      undo_t: "正在撤销这一批", undo_done_t: "已撤销这一批", undo_done_m: "已从你的 GFN 游戏库中移除 {0} 个游戏。",
      ver_done_t: "验证完成", ver_fail_t: "无法验证", ver_ok_m: "GFN 确认你的游戏库中有 {1} 个中的 {0} 个。",
      ver_rest: "其余 {0} 个没有显示为已添加：请再次点 [add] 重试。", ver_all: "一切正常 [ok]",
      ver_fail_m: "缺少详情模板；请打开任意游戏的页面，然后再次点「验证」。",
      vlib_t: "游戏库已验证", vlib_m: "已按 GFN 当前的信息更新状态。[lib] 标记和 [add] 按钮现在反映的就是这个结果。",
      vlib_fail: "缺少详情模板。请打开任意游戏的页面后重试。",
      a_s1_t: "正在 Steam 上读取你的游戏库",
      a_s1_m: "我会带你前往 Steam。列表会自动滚动（1 到 2 分钟），然后我回到这里继续分析。只读操作，不会更改你的账户。",
      a_s1b_t: "Steam 游戏库", a_s1b_m: "使用已保存的数据：{0} 个游戏（{1}前读取）。",
      ago_m: "{0} 分钟", ago_h: "{0} 小时", ago_d: "{0} 天",
      a_s2_t: "Nvidia 公开目录", a_s2_m: "正在下载 GeForce NOW 的公开列表（速度快，用作基础）。",
      a_s2_fail: "无法下载 ({0})。继续使用完整目录。",
      a_s3_t: "GFN 完整目录", a_s3_reuse: "我已经有 {0}前的数据（{1} 个游戏）。直接复用。",
      a_s3_prime: "我会自己使用 GFN 的搜索（搜索一个游戏并打开其页面，不会启动任何东西），以了解它如何请求目录。",
      a_s3_manual: "我无法自己完成搜索。[go] 请点放大镜并搜索任意游戏；之后我会继续。",
      a_s3_nosearch: "没有捕获到 GFN 的搜索请求。请点放大镜，搜索一个游戏后重试。",
      a_s3_dl: "正在逐页下载 GFN 完整目录",
      a_s4_all: "所有游戏都已有 AppID。",
      a_s4_prime: "我会自己打开一个游戏页面（只是打开，不会启动），以了解 GFN 如何请求详情。",
      a_s4_manual: "我无法自己打开页面。[go] 请点一下任意游戏以打开其页面；之后我会继续。",
      a_s4_none: "没有打开任何页面；将在没有 AppID 的情况下继续（匹配会不太精确）。",
      a_s4_read: "正在读取 {0} 个 GFN 游戏的 Steam AppID（每次 3 个请求）", a_s4_int: "已中断：{0}。使用现有数据继续。",
      a_s5_t: "自检", a_s5_m: "正在按 AppID 精确比对你的游戏库与 GFN，并复查对不上的部分。",
      a_s5_ver: "正在用 GFN 自带的搜索验证 {0} 个未出现的游戏", a_s5_new: "正在读取 {0} 个新标题的 AppID",
      a_s5_lib: "正在读取你的 GFN 游戏库状态（{0} 个游戏）",
      a_done_t: "分析完成", a_done_m: "你的家庭库共有 {0} 个游戏：\n{1}",
      a_done_review: "\n「待查看」的游戏标题相同但 AppID 不同；请用各自的按钮逐个决定。",
      b_add_n: "[add] 添加缺少的 {0} 个", b_review: "查看 ({0})",
      a_stop_t: "分析已停止", a_stop_m: "分析在中途停止了。可用「[play] 全部分析」继续；已下载的数据会被复用。",
      a_err_t: "分析已停止",
      s_login_t: "登录 Steam", s_login_m: "请在此登录。完成后，我会自动继续前往你的家庭库。",
      s_check_t: "正在检查你的登录状态…", s_check_m: "请稍候。",
      s_need_t: "需要登录", s_need_m: "这个浏览器中没有已登录的 Steam 会话。登录后我会自动继续。", b_login: "登录 Steam",
      s_open_t: "正在打开你的家庭库…", s_open_m: "正在带你前往 Family Management → Library。",
      s_tab_t: "正在打开 Library 标签页…", s_tab_m: "正在等待页面加载。",
      s_lang_t: "正在将 Steam 切换为英文…", s_lang_m: "为了可靠地读取列表，我会暂时把 Steam 的语言切换为英文，完成后会恢复原样。",
      s_nolib_t: "没有找到家庭库",
      s_nolib_m: "没有看到 Library 标签页。你的账户在家庭组中吗？请手动打开（Family Management → Library），然后点「重试」。",
      s_read_t: "正在读取你的游戏…", s_read_m: "正在滚动列表。请勿触碰屏幕。", s_fail_t: "无法读取列表",
      s_load_m: "正在加载完整列表…", s_scan: "正在扫描列表… {0}", s_scan_of: "正在扫描列表… {0} / {1}", s_none: "列表中没有找到游戏。",
      s_done_t: "完成：{0} 个游戏", s_done_m: "{0} 个有 AppID", s_done_extra: "，{0} 个没有图片", s_done_note: "（Steam 显示 {0}）",
      s_done_back: "。正在返回 GeForce NOW…", b_copyjson: "复制 JSON", b_back_now: "立即返回"
    },
    ko: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "언어",
      b_auto: "[play] 전체 분석", b_auto2: "Steam 다시 읽고 분석",
      addall_n: "[add] 없는 게임 추가 ({0})", addall_0: "[add] 추가할 게임 없음",
      lib_title: "모든 게임",
      b_lib: "라이브러리", b_tools: "도구",
      steps_sum: "단계별 실행", b_update: "라이브러리 업데이트", b_cat: "카탈로그 업데이트", b_crawl: "GFN 전체 수집",
      b_ids: "GFN AppID 가져오기", b_find: "GFN에서 [no] 찾기", b_exp: "CSV 내보내기", b_verify: "내 GFN 라이브러리 확인",
      import_sum: "수동으로 가져오기 (JSON)", import_ph: "내보낸 JSON을 여기에 붙여넣으세요", b_import: "가져오기", search_ph: "게임 검색…",
      f_all: "전체", f_yes: "[ok] GFN에 있음", f_name: "[approx] 이름 일치", f_maybe: "[maybe] 가능성", f_no: "[no] GFN에 없음",
      help_t: "사용 방법",
      h1: "[play] 전체 분석을 누르세요. Steam으로 이동하고(요청 시 로그인), 패밀리 라이브러리를 자동으로 읽은 뒤 이곳으로 돌아옵니다.",
      h2: "GeForce NOW 카탈로그를 내려받아 Steam AppID로 게임을 대조합니다. GFN이 게임 페이지를 스스로 열지 못하면 안내에 따라 아무 게임이나 한 번 누르세요.",
      h3: "태그를 확인하세요: [ok] GFN에 있음, [approx] 이름으로 일치, [maybe] 가능성 있음, [no] GFN에 없음. [approx]와 [maybe] 항목은 「같은 게임」 또는 「다른 게임」으로 확인하세요.",
      h4: "[add] 없는 게임 추가를 누르면 해당 게임이 GFN 라이브러리에 하나씩 추가됩니다. 언제든 중단할 수 있고 나중에 일괄 취소도 가능합니다.",
      h5: "「내 GFN 라이브러리 확인」으로 GFN에 실제로 저장된 내용을 확인하세요. 「CSV 내보내기」는 전체 목록을 제공합니다.",
      h_tip: "Steam은 읽기만 하며 변경하지 않습니다. 문제가 생기면 「단계별 실행」으로 각 단계를 따로 실행하세요. 「Steam 다시 읽기」는 패밀리 라이브러리가 바뀌었을 때 사용합니다.",
      st_nodata: "아직 데이터 없음", st_loadcat: "게임 {0}개 · GFN 카탈로그 다운로드 중…",
      st_summary: "{0} / {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "GeForce NOW 카탈로그 다운로드 중…", st_cat_fail: "카탈로그를 내려받지 못했습니다 ({0})",
      st_bad_json: "잘못된 JSON", empty_cat: "빈 카탈로그",
      tg_live: "[approx] 실시간 (GFN)", tg_name: "[approx] 이름 일치", tg_maybe: "[maybe] 가능성", tg_no: "[no] 없음",
      own_in: "[lib] 이미 내 GFN 라이브러리에 있음", own_add: "[add] 내 GFN 라이브러리에 추가",
      own_unsure: "[warn] 내 Steam 에디션이 무엇인지 알 수 없습니다 (「내 GFN 라이브러리 확인」을 누르세요)",
      via_search: " (GFN 검색)", ids_line: "Steam {0} · GFN {1}", no_appid: "AppID 없음",
      b_same: "[ok] 같은 게임", b_other: "[no] 다른 게임", dec_same: "수동 결정 (같음)", dec_other: "수동 결정 (다름)",
      b_undo: "[undo] 되돌리기", gfn_suggests: "GFN 제안: {0}", other_appid: "{0} (다른 AppID)",
      adding: "추가 중…", added_t: "추가됨 [ok]", added_m: "이제 내 GFN 라이브러리에 있습니다. 「내 GFN 라이브러리 확인」을 눌러 GFN에서 확인하세요.",
      add_fail: "추가하지 못했습니다", err_generic: "오류",
      ll_main: "[lib] {0}개가 이미 내 GFN 라이브러리에 있음 · [add] {1}개 추가 가능", ll_amb: " · [warn] 에디션이 여러 개인 {0}개",
      ll_unav: " · [pause] 현재 이용 불가 {0}개", ll_noid: " · [unk] 아직 읽지 않은 {0}개", ll_review: " · [maybe] 검토할 {0}개", ll_no: " · [no] GFN에 없는 {0}개",
      w_steps: "시작|Steam으로 이동|완료", auto_steps: "Steam 라이브러리|공개 카탈로그|GFN 전체 카탈로그|Steam AppID|자체 점검|요약",
      steam_steps: "세션|패밀리 라이브러리|게임 읽기|복귀",
      step_of: "{1}단계 중 {0}단계 · {2}",
      b_cancel: "취소", b_next: "다음", b_back: "뒤로", b_go_steam: "Steam으로 이동", b_close: "닫기", b_list: "목록 보기", b_stop: "중지", b_retry: "다시 시도",
      w0_t: "패밀리 라이브러리 가져오기",
      w0_m: "Steam 패밀리 라이브러리의 게임 목록을 대신 읽어 드립니다. 읽기 전용이라 계정에는 아무 변화가 없으며, 모든 작업은 이 탭에서 진행됩니다.",
      w1_t: "Steam으로 이동",
      w1_m: "Steam의 패밀리 라이브러리로 이동합니다. 로그인되어 있지 않으면 로그인을 도와 드립니다. 그다음 목록이 자동으로 스크롤되며(1~2분, 화면을 만지지 마세요) 끝나면 스스로 이곳으로 돌아옵니다.",
      w2_t: "완료!", w2_m: "게임 {0}개를 가져왔습니다. GeForce NOW 카탈로그와 비교하는 중…",
      w2_ok: "게임 {0}개를 가져왔습니다: [ok] {1}개는 GeForce NOW에 있고, [approx] {2}개는 이름이 일치하며, [no] {3}개는 없습니다.",
      w2_nocat: "게임 {0}개를 가져왔지만 GeForce NOW 카탈로그를 내려받지 못했습니다. 패널에서 「카탈로그 업데이트」를 누르세요.",
      fmt_ms: "{0}분 {1}초", fmt_s: "{0}초", of_n: "{0} / {1}", eta_left: "약 {0} 남음", eta_calc: "시간 계산 중…",
      working: "작업 중…", slow: "GFN 응답이 느립니다 ({0}). 멈춘 것이 아니라 계속 작업 중입니다",
      l_crawl: "카탈로그 수집", l_ids: "GFN AppID", l_find: "[no] 검색", l_gameids: "게임 ID", l_lib: "내 GFN 라이브러리",
      l_editions: "Steam 에디션", l_fullcat: "전체 카탈로그", a_s4_t: "Steam AppID", l_newids: "새 AppID", l_checkno: "[no] 확인 중",
      l_verify_added: "추가된 항목 확인 중", l_verify_lib: "내 GFN 라이브러리 확인 중",
      act_meta: "다음 항목의 상세 정보(Steam AppID) 요청 중: {0}…", act_search: "GFN 검색 중: 「{0}」", act_page: "GFN 카탈로그 {0}페이지 다운로드 중",
      crawl_err: "수집: {0}", st_stopped: "중지됨", st_ids_done: "AppID 준비 완료 [ok]", st_search_done: "검색 완료 [ok]", st_crawl_done: "수집 완료 [ok]",
      st_reading_ids: "GFN AppID 읽는 중… {0} / {1}", st_searching: "GFN에서 [no] 검색 중… {0} / {1}",
      st_crawling: "GFN 수집 중… {0}페이지", st_crawling_of: "GFN 수집 중… {0} / {1}페이지", st_crawl_start: "수집 시작 중…",
      st_all_ids: "모든 Steam 게임에 이미 AppID가 있습니다", st_reading_n: "게임 {0}개의 AppID 읽는 중…",
      st_nothing_find: "검색할 [no] 항목이 없습니다", st_finding: "GFN에서 게임 {0}개 검색 중…",
      st_csv_ok: "CSV를 내보냈습니다 (게임 {0}개)", st_csv_fail: "내보내지 못했습니다: {0}",
      csv_head: "이름|appid|상태|gfn_제목|gfn_상태", csv_lab: "GFN에 있음 (AppID)|GFN에 있음 (이름)|가능성|없음", csv_sugg: "제안:",
      e_no_meta_tpl: "GFN에서 아무 게임 페이지나 열어 주세요(상세 정보 요청을 복사할 수 있도록). 그런 다음 다시 시도하세요.",
      e_no_tpl: "아직 페이지의 요청을 보지 못했습니다. 게임 목록을 열거나 무언가를 검색한 뒤 다시 시도하세요.",
      e_tpl_cursor: "커서가 없는 요청 템플릿", e_tpl_ids: "appIds가 없는 상세 정보 템플릿",
      e_net: "네트워크 오류", e_timeout: "시간 초과",
      e_no_creds: "아직 GFN 인증 정보를 보지 못했습니다. 라이브러리나 게임 페이지를 열고 다시 시도하세요.",
      need_creds_t: "GFN 인증 정보가 필요합니다",
      need_creds_m: "[go] [menu] → 라이브러리(또는 보유한 게임 페이지)를 잠깐 열어 주세요. 인증 정보가 보이면 스스로 계속합니다 (최대 90초 대기).",
      no_creds_err: "GFN 인증 정보를 보지 못했습니다. [menu] → 라이브러리를 열고 다시 시도하세요.", no_response: "응답 없음",
      fill_t: "GFN ID 읽는 중", fill_m: "GFN에 있는 것은 알지만 아직 ID가 없는 게임 {0}개를 GFN에서 검색합니다 (직접 검색하는 것과 같습니다)",
      verify_open: "GFN에 질의할 수 있도록 게임 페이지를 잠깐 여는 중…", verify_q: "게임 {0}개의 상태를 GFN에 묻는 중…",
      before_t: "추가하기 전에", before_m: "중복되지 않도록 내 GFN 라이브러리를 읽는 중…",
      confirm_reread: "내 GFN 라이브러리를 다시 읽지 못했습니다. 데이터가 오래되었을 수 있고 이미 가진 게임을 추가하려 할 수 있습니다.\n\n그래도 계속할까요?",
      cancelled_t: "취소됨", cancelled_m: "아무것도 추가되지 않았습니다.",
      res_ed_t: "에디션 확인 중", res_ed_m: "에디션이 여러 개인 게임 {0}개에 대해 어떤 Steam 에디션이 맞는지 GFN에 묻는 중…",
      nothing_t: "추가할 항목 없음", nothing_m: "이용 가능한 모든 게임이 이미 내 GFN 라이브러리에 있거나 아직 ID를 모릅니다 (「GFN 전체 수집」을 누르세요).",
      confirm_add: "게임 {0}개를 내 GFN 라이브러리에 하나씩 추가합니다 (약 {1}분).\n\n각 게임 페이지에서 「보유함」을 누르는 것과 같으며 언제든 중단할 수 있습니다.\n\n각 게임의 STEAM 버전만 추가됩니다 (GFN ID를 Steam AppID와 대조해 확인).{2}\n\n처음 몇 개: {3}…\n\n계속할까요?",
      skip_n: "\n\n에디션이 확정되지 않은 {0}개는 건너뜁니다.",
      add_title: "내 GFN 라이브러리에 추가 중",
      abort_429: "GFN이 속도를 늦춰 달라고 요청합니다 (429). ", abort_auth: "GFN이 인증 정보를 거부했습니다 ({0}). ", abort_3: "연속 3회 오류. ",
      done_stopped: "중간에 중지됨", done_ok: "완료 [ok]", done_m1: "{1}개 중 {0}개 추가됨", failed_n: "{0}개 실패", verify_hint: "저장되었는지 GFN에서 확인해야 합니다.",
      b_undo_batch: "이번 일괄 작업 취소", b_verify_gfn: "GFN에서 확인", undo_confirm: "방금 추가한 게임 {0}개를 내 GFN 라이브러리에서 제거할까요?",
      undo_t: "일괄 작업 취소 중", undo_done_t: "일괄 작업 취소됨", undo_done_m: "내 GFN 라이브러리에서 게임 {0}개를 제거했습니다.",
      ver_done_t: "확인 완료", ver_fail_t: "확인하지 못했습니다", ver_ok_m: "GFN이 {1}개 중 {0}개가 라이브러리에 있음을 확인했습니다.",
      ver_rest: "나머지 {0}개는 추가된 것으로 표시되지 않습니다. [add]를 다시 눌러 재시도하세요.", ver_all: "모두 정상 [ok]",
      ver_fail_m: "상세 정보 템플릿이 없습니다. 아무 게임 페이지를 열고 다시 확인을 누르세요.",
      vlib_t: "라이브러리 확인됨", vlib_m: "GFN이 지금 알려 주는 내용으로 상태를 업데이트했습니다. [lib] 표시와 [add] 버튼이 이를 반영합니다.",
      vlib_fail: "상세 정보 템플릿이 없습니다. 아무 게임 페이지를 열고 다시 시도하세요.",
      a_s1_t: "Steam에서 라이브러리 읽는 중",
      a_s1_m: "Steam으로 이동합니다. 목록이 자동으로 스크롤되며(1~2분) 끝나면 이곳으로 돌아와 분석을 계속합니다. 읽기 전용이며 계정에는 변화가 없습니다.",
      a_s1b_t: "Steam 라이브러리", a_s1b_m: "저장된 목록 사용: 게임 {0}개 ({1} 전에 읽음).",
      ago_m: "{0}분", ago_h: "{0}시간", ago_d: "{0}일",
      a_s2_t: "Nvidia 공개 카탈로그", a_s2_m: "GeForce NOW 공개 목록을 내려받는 중 (빠르며 기준으로 사용).",
      a_s2_fail: "내려받지 못했습니다 ({0}). 전체 카탈로그로 계속합니다.",
      a_s3_t: "GFN 전체 카탈로그", a_s3_reuse: "{0} 전에 받은 것이 있습니다 (게임 {1}개). 재사용합니다.",
      a_s3_prime: "GFN이 카탈로그를 요청하는 방식을 알아내기 위해 GFN 자체 검색을 직접 사용합니다 (게임을 검색하고 페이지를 열 뿐, 실행하지 않습니다).",
      a_s3_manual: "직접 검색하지 못했습니다. [go] 돋보기를 누르고 아무 게임이나 검색하세요. 그 뒤에 계속합니다.",
      a_s3_nosearch: "GFN 검색이 감지되지 않았습니다. 돋보기를 누르고 게임을 검색한 뒤 다시 시도하세요.",
      a_s3_dl: "GFN 전체 카탈로그를 페이지별로 내려받는 중",
      a_s4_all: "모든 게임에 이미 AppID가 있습니다.",
      a_s4_prime: "GFN이 상세 정보를 요청하는 방식을 알아내기 위해 게임 페이지를 직접 엽니다 (열기만 하고 실행하지 않습니다).",
      a_s4_manual: "페이지를 직접 열지 못했습니다. [go] 아무 게임이나 한 번 눌러 페이지를 여세요. 그 뒤에 계속합니다.",
      a_s4_none: "열린 페이지가 없습니다. AppID 없이 계속합니다 (일치 정확도가 낮아집니다).",
      a_s4_read: "GFN 게임 {0}개의 Steam AppID 읽는 중 (한 번에 3건 요청)", a_s4_int: "중단됨: {0}. 가진 데이터로 계속합니다.",
      a_s5_t: "자체 점검", a_s5_m: "내 라이브러리를 GFN과 정확한 AppID로 비교하고 맞지 않는 항목을 다시 확인합니다.",
      a_s5_ver: "표시되지 않는 게임 {0}개를 GFN 자체 검색으로 확인 중", a_s5_new: "새 타이틀 {0}개의 AppID 읽는 중",
      a_s5_lib: "내 GFN 라이브러리 상태 읽는 중 (게임 {0}개)",
      a_done_t: "분석 완료", a_done_m: "패밀리 라이브러리의 게임 {0}개 중:\n{1}",
      a_done_review: "\n「검토 필요」 항목은 제목은 같지만 AppID가 다릅니다. 각 버튼으로 하나씩 결정하세요.",
      b_add_n: "[add] 없는 {0}개 추가", b_review: "검토 ({0})",
      a_stop_t: "분석 중지됨", a_stop_m: "중간에 중단했습니다. [play] 전체 분석으로 이어서 진행하세요. 이미 받은 데이터는 재사용됩니다.",
      a_err_t: "분석이 중지되었습니다",
      s_login_t: "Steam 로그인", s_login_m: "여기에서 로그인하세요. 끝나면 스스로 패밀리 라이브러리로 계속 이동합니다.",
      s_check_t: "세션 확인 중…", s_check_m: "잠시만 기다려 주세요.",
      s_need_t: "로그인이 필요합니다", s_need_m: "이 브라우저에서 열린 Steam 세션이 보이지 않습니다. 로그인하면 스스로 계속합니다.", b_login: "Steam 로그인",
      s_open_t: "패밀리 라이브러리 여는 중…", s_open_m: "Family Management → Library로 이동합니다.",
      s_tab_t: "Library 탭 여는 중…", s_tab_m: "페이지가 로드되기를 기다리는 중.",
      s_lang_t: "Steam을 영어로 전환하는 중…", s_lang_m: "목록을 안정적으로 읽기 위해 Steam 언어를 잠시 영어로 바꿉니다. 끝나면 원래대로 되돌립니다.",
      s_nolib_t: "패밀리 라이브러리를 찾지 못했습니다",
      s_nolib_m: "Library 탭이 보이지 않습니다. 계정이 패밀리 그룹에 속해 있나요? 직접 열고(Family Management → Library) 다시 시도를 누르세요.",
      s_read_t: "게임 읽는 중…", s_read_m: "목록을 스크롤하는 중입니다. 화면을 만지지 마세요.", s_fail_t: "목록을 읽지 못했습니다",
      s_load_m: "전체 목록 불러오는 중…", s_scan: "목록 스캔 중… {0}", s_scan_of: "목록 스캔 중… {0} / {1}", s_none: "목록에서 게임을 찾지 못했습니다.",
      s_done_t: "완료: 게임 {0}개", s_done_m: "AppID가 있는 것 {0}개", s_done_extra: ", 이미지가 없는 것 {0}개", s_done_note: " (Steam 표시: {0})",
      s_done_back: ". GeForce NOW로 돌아가는 중…", b_copyjson: "JSON 복사", b_back_now: "지금 돌아가기"
    },
    fr: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "Langue",
      b_auto: "[play] Tout analyser", b_auto2: "Relire Steam et analyser",
      addall_n: "[add] Ajouter ce qui manque ({0})", addall_0: "[add] Rien à ajouter",
      lib_title: "Tous les jeux",
      b_lib: "Bibliothèque", b_tools: "Outils",
      steps_sum: "Étapes individuelles", b_update: "Mettre à jour la bibliothèque", b_cat: "Mettre à jour le catalogue", b_crawl: "Parcourir tout GFN",
      b_ids: "Obtenir les AppID GFN", b_find: "Chercher les [no] sur GFN", b_exp: "Exporter en CSV", b_verify: "Vérifier ma bibliothèque GFN",
      import_sum: "Importer à la main (JSON)", import_ph: "Collez ici le JSON exporté", b_import: "Importer", search_ph: "Rechercher un jeu…",
      f_all: "Tous", f_yes: "[ok] Sur GFN", f_name: "[approx] Par nom", f_maybe: "[maybe] Possible", f_no: "[no] Pas sur GFN",
      help_t: "Mode d'emploi",
      h1: "Appuyez sur [play] Tout analyser. Vous êtes conduit sur Steam (connectez-vous si on vous le demande), votre bibliothèque familiale est lue automatiquement et vous revenez ici.",
      h2: "Le catalogue GeForce NOW est téléchargé et vos jeux sont associés par AppID Steam. Si GFN n'ouvre pas de page de jeu de lui-même, touchez un jeu quelconque quand on vous le demande.",
      h3: "Vérifiez les étiquettes : [ok] sur GFN, [approx] associé par nom, [maybe] correspondance possible, [no] pas sur GFN. Pour les [approx] et les ?, confirmez avec « Même jeu » ou « Jeu différent ».",
      h4: "Appuyez sur [add] Ajouter ce qui manque pour placer ces jeux dans votre bibliothèque GFN, un par un. Vous pouvez arrêter à tout moment et annuler le lot ensuite.",
      h5: "Utilisez « Vérifier ma bibliothèque GFN » pour confirmer ce que GFN a réellement enregistré. « Exporter en CSV » vous donne la liste complète.",
      h_tip: "Steam n'est que lu, jamais modifié. « Étapes individuelles » lance chaque phase séparément en cas de problème. « Relire Steam » sert quand votre bibliothèque familiale a changé.",
      st_nodata: "Pas encore de données", st_loadcat: "{0} jeux · téléchargement du catalogue GFN…",
      st_summary: "{0} sur {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "Téléchargement du catalogue GeForce NOW…", st_cat_fail: "Impossible de télécharger le catalogue ({0})",
      st_bad_json: "JSON invalide", empty_cat: "catalogue vide",
      tg_live: "[approx] En direct (GFN)", tg_name: "[approx] Par nom", tg_maybe: "[maybe] Peut-être", tg_no: "[no] Non",
      own_in: "[lib] Déjà dans votre bibliothèque GFN", own_add: "[add] Ajouter à ma bibliothèque GFN",
      own_unsure: "[warn] Impossible de savoir quelle édition Steam est la vôtre (appuyez sur « Vérifier ma bibliothèque GFN »)",
      via_search: " (recherche GFN)", ids_line: "Steam {0} · GFN {1}", no_appid: "sans AppID",
      b_same: "[ok] Même jeu", b_other: "[no] Jeu différent", dec_same: "décidé manuellement (même jeu)", dec_other: "décidé manuellement (différent)",
      b_undo: "[undo] Annuler", gfn_suggests: "GFN suggère : {0}", other_appid: "{0} (AppID différent)",
      adding: "Ajout…", added_t: "Ajouté [ok]", added_m: "Il est maintenant dans votre bibliothèque GFN. Appuyez sur « Vérifier ma bibliothèque GFN » pour le confirmer auprès de GFN.",
      add_fail: "Ajout impossible", err_generic: "erreur",
      ll_main: "[lib] {0} déjà dans votre bibliothèque GFN · [add] {1} à ajouter", ll_amb: " · [warn] {0} avec plusieurs éditions",
      ll_unav: " · [pause] {0} indisponibles pour le moment", ll_noid: " · [unk] {0} pas encore lus", ll_review: " · [maybe] {0} à examiner", ll_no: " · [no] {0} pas sur GFN",
      w_steps: "Début|Aller sur Steam|Terminé", auto_steps: "Bibliothèque Steam|Catalogue public|Catalogue GFN complet|AppID Steam|Auto-vérification|Résumé",
      steam_steps: "Session|Bibliothèque familiale|Lecture des jeux|Retour",
      step_of: "Étape {0} sur {1} · {2}",
      b_cancel: "Annuler", b_next: "Suivant", b_back: "Retour", b_go_steam: "Aller sur Steam", b_close: "Fermer", b_list: "Voir la liste", b_stop: "Arrêter", b_retry: "Réessayer",
      w0_t: "Importer votre bibliothèque familiale",
      w0_m: "Je vais lire pour vous la liste des jeux de votre bibliothèque familiale Steam. C'est en lecture seule : rien ne change sur votre compte. Tout se passe dans cet onglet.",
      w1_t: "Aller sur Steam",
      w1_m: "Je vous conduis à votre bibliothèque familiale sur Steam. Si vous n'êtes pas connecté, je vous aide à vous identifier. La liste défile ensuite automatiquement (1 à 2 minutes, ne touchez pas l'écran) et vous revenez ici tout seul.",
      w2_t: "Terminé !", w2_m: "{0} jeux importés. Comparaison avec le catalogue GeForce NOW…",
      w2_ok: "{0} jeux importés : [ok] {1} sont sur GeForce NOW, [approx] {2} correspondent par nom et [no] {3} n'y sont pas.",
      w2_nocat: "{0} jeux importés, mais je n'ai pas pu télécharger le catalogue GeForce NOW. Appuyez sur « Mettre à jour le catalogue » dans le panneau.",
      fmt_ms: "{0} min {1} s", fmt_s: "{0} s", of_n: "{0} sur {1}", eta_left: "~{0} restantes", eta_calc: "calcul du temps…",
      working: "En cours…", slow: "GFN met du temps à répondre ({0}) ; le travail continue, rien n'est bloqué",
      l_crawl: "Parcours du catalogue", l_ids: "AppID GFN", l_find: "Recherche des [no]", l_gameids: "ID des jeux", l_lib: "Votre bibliothèque GFN",
      l_editions: "Éditions Steam", l_fullcat: "Catalogue complet", a_s4_t: "AppID Steam", l_newids: "Nouveaux AppID", l_checkno: "Vérification des [no]",
      l_verify_added: "Vérification des ajouts", l_verify_lib: "Vérification de ma bibliothèque GFN",
      act_meta: "Demande des détails (AppID Steam) pour : {0}…", act_search: "Recherche sur GFN : « {0} »", act_page: "Téléchargement de la page {0} du catalogue GFN",
      crawl_err: "Parcours : {0}", st_stopped: "Arrêté", st_ids_done: "AppID prêts [ok]", st_search_done: "Recherche terminée [ok]", st_crawl_done: "Parcours terminé [ok]",
      st_reading_ids: "Lecture des AppID GFN… {0} sur {1}", st_searching: "Recherche des [no] sur GFN… {0} sur {1}",
      st_crawling: "Parcours de GFN… page {0}", st_crawling_of: "Parcours de GFN… page {0} sur {1}", st_crawl_start: "Démarrage du parcours…",
      st_all_ids: "Tous les jeux Steam ont déjà un AppID", st_reading_n: "Lecture des AppID de {0} jeux…",
      st_nothing_find: "Aucun [no] à rechercher", st_finding: "Recherche de {0} jeux sur GFN…",
      st_csv_ok: "CSV exporté ({0} jeux)", st_csv_fail: "Export impossible : {0}",
      csv_head: "nom|appid|statut|titre_gfn|statut_gfn", csv_lab: "Sur GFN (AppID)|Sur GFN (nom)|Possible|Non", csv_sugg: "suggère :",
      e_no_meta_tpl: "Ouvrez la page d'un jeu quelconque sur GFN (pour que je puisse copier la requête de détails) et réessayez.",
      e_no_tpl: "Je n'ai pas encore vu de requête de la page. Ouvrez Jeux ou lancez une recherche, puis réessayez.",
      e_tpl_cursor: "modèle de requête sans curseur", e_tpl_ids: "modèle de détails sans appIds",
      e_net: "erreur réseau", e_timeout: "délai dépassé",
      e_no_creds: "Je n'ai pas encore vu les identifiants GFN. Ouvrez la bibliothèque ou la page d'un jeu et réessayez.",
      need_creds_t: "J'ai besoin de vos identifiants GFN",
      need_creds_m: "[go] Ouvrez un instant [menu] → Bibliothèque (ou la page d'un jeu que vous possédez). Je continue tout seul dès que je les vois (attente jusqu'à 90 s).",
      no_creds_err: "Je n'ai pas vu les identifiants GFN. Ouvrez [menu] → Bibliothèque et réessayez.", no_response: "pas de réponse",
      fill_t: "Lecture des ID GFN", fill_m: "Recherche sur GFN de {0} jeux dont je sais qu'ils y sont mais dont je n'ai pas encore l'ID (comme si vous les cherchiez à la main)",
      verify_open: "J'ouvre un instant la page d'un jeu pour pouvoir interroger GFN…", verify_q: "Demande à GFN l'état de {0} jeux…",
      before_t: "Avant d'ajouter", before_m: "Lecture de votre bibliothèque GFN pour ne rien répéter…",
      confirm_reread: "Je n'ai pas pu relire votre bibliothèque GFN ; les données peuvent être périmées et je risque d'ajouter des jeux que vous avez déjà.\n\nContinuer quand même ?",
      cancelled_t: "Annulé", cancelled_m: "Rien n'a été ajouté.",
      res_ed_t: "Résolution des éditions", res_ed_m: "Je demande à GFN quelle édition Steam correspond à {0} jeux ayant plusieurs versions…",
      nothing_t: "Rien à ajouter", nothing_m: "Tous les jeux disponibles sont déjà dans votre bibliothèque GFN, ou je n'ai pas encore leur ID (appuyez sur « Parcourir tout GFN »).",
      confirm_add: "Je vais ajouter {0} jeux à votre bibliothèque GFN, un par un (environ {1} min).\n\nC'est équivalent à appuyer sur « Je le possède » sur chaque page de jeu, et vous pouvez arrêter quand vous voulez.\n\nSeule la variante STEAM de chaque jeu est ajoutée (son ID GFN, vérifié avec l'AppID Steam).{2}\n\nLes premiers : {3}…\n\nContinuer ?",
      skip_n: "\n\nJ'ignore {0} jeux dont l'édition n'est pas résolue.",
      add_title: "Ajout à votre bibliothèque GFN",
      abort_429: "GFN demande de ralentir (429). ", abort_auth: "GFN a rejeté les identifiants ({0}). ", abort_3: "3 erreurs de suite. ",
      done_stopped: "Arrêté en cours de route", done_ok: "Terminé [ok]", done_m1: "{0} ajoutés sur {1}", failed_n: "{0} en échec", verify_hint: "Reste à vérifier auprès de GFN qu'ils ont bien été enregistrés.",
      b_undo_batch: "Annuler ce lot", b_verify_gfn: "Vérifier avec GFN", undo_confirm: "Retirer de votre bibliothèque GFN les {0} jeux que je viens d'ajouter ?",
      undo_t: "Annulation du lot", undo_done_t: "Lot annulé", undo_done_m: "{0} jeux retirés de votre bibliothèque GFN.",
      ver_done_t: "Vérification terminée", ver_fail_t: "Vérification impossible", ver_ok_m: "GFN confirme {0} sur {1} dans votre bibliothèque.",
      ver_rest: "Les {0} restants ne figurent pas comme ajoutés : appuyez de nouveau sur [add] pour les réessayer.", ver_all: "Tout est bon [ok]",
      ver_fail_m: "Le modèle de détails est manquant ; ouvrez la page d'un jeu quelconque et appuyez de nouveau sur Vérifier.",
      vlib_t: "Bibliothèque vérifiée", vlib_m: "État mis à jour avec ce que dit GFN en ce moment. Les marques [lib] et le bouton [add] en tiennent désormais compte.",
      vlib_fail: "Le modèle de détails est manquant. Ouvrez la page d'un jeu quelconque et réessayez.",
      a_s1_t: "Lecture de votre bibliothèque sur Steam",
      a_s1_m: "Je vous conduis sur Steam. La liste défile automatiquement (1 à 2 minutes) et je reviens ici pour poursuivre l'analyse. Lecture seule, rien ne change sur votre compte.",
      a_s1b_t: "Bibliothèque Steam", a_s1b_m: "Utilisation de la version enregistrée : {0} jeux (lue il y a {1}).",
      ago_m: "{0} min", ago_h: "{0} h", ago_d: "{0} j",
      a_s2_t: "Catalogue public Nvidia", a_s2_m: "Téléchargement de la liste publique GeForce NOW (rapide, sert de base).",
      a_s2_fail: "Téléchargement impossible ({0}). Je continue avec le catalogue complet.",
      a_s3_t: "Catalogue GFN complet", a_s3_reuse: "Je l'ai déjà depuis {0} ({1} jeux). Je le réutilise.",
      a_s3_prime: "J'utilise moi-même la recherche de GFN (je cherche un jeu et j'ouvre sa page, sans rien lancer) pour apprendre comment il demande le catalogue.",
      a_s3_manual: "Je n'ai pas pu chercher seul. [go] Touchez la loupe et cherchez un jeu quelconque ; je continuerai ensuite.",
      a_s3_nosearch: "Aucune recherche GFN n'a été capturée. Touchez la loupe, cherchez un jeu et réessayez.",
      a_s3_dl: "Téléchargement du catalogue GFN complet, page par page",
      a_s4_all: "Tous les jeux ont déjà leur AppID.",
      a_s4_prime: "J'ouvre moi-même la page d'un jeu (je l'ouvre seulement, sans le lancer) pour apprendre comment GFN demande les détails.",
      a_s4_manual: "Je n'ai pas pu ouvrir la page seul. [go] Touchez UN jeu quelconque pour ouvrir sa page ; je continuerai ensuite.",
      a_s4_none: "Aucune page n'a été ouverte ; je continue sans les AppID (la correspondance sera moins précise).",
      a_s4_read: "Lecture de l'AppID Steam de {0} jeux GFN (3 requêtes à la fois)", a_s4_int: "Interrompu : {0}. Je continue avec ce que j'ai.",
      a_s5_t: "Auto-vérification", a_s5_m: "Comparaison de votre bibliothèque avec GFN par AppID exact et revérification de ce qui ne colle pas.",
      a_s5_ver: "Vérification de {0} jeux qui n'apparaissent pas, avec la recherche propre de GFN", a_s5_new: "Lecture de l'AppID de {0} nouveaux titres",
      a_s5_lib: "Lecture de l'état de votre bibliothèque GFN ({0} jeux)",
      a_done_t: "Analyse terminée", a_done_m: "Sur {0} jeux de votre bibliothèque familiale :\n{1}",
      a_done_review: "\nLes « à examiner » ont le même titre mais un AppID différent ; décidez pour chacun avec ses boutons.",
      b_add_n: "[add] Ajouter les {0} manquants", b_review: "Examiner ({0})",
      a_stop_t: "Analyse arrêtée", a_stop_m: "Vous l'avez interrompue en cours de route. Reprenez avec [play] Tout analyser ; ce qui a déjà été téléchargé est réutilisé.",
      a_err_t: "L'analyse s'est arrêtée",
      s_login_t: "Connexion à Steam", s_login_m: "Connectez-vous ici. Quand vous aurez fini, je continuerai tout seul vers votre bibliothèque familiale.",
      s_check_t: "Vérification de votre session…", s_check_m: "Un instant.",
      s_need_t: "Vous devez vous connecter", s_need_m: "Je ne vois pas de session Steam ouverte dans ce navigateur. Connectez-vous et je continue tout seul.", b_login: "Se connecter à Steam",
      s_open_t: "Ouverture de votre bibliothèque familiale…", s_open_m: "Je vous conduis à Family Management → Library.",
      s_tab_t: "Ouverture de l'onglet Library…", s_tab_m: "En attente du chargement de la page.",
      s_lang_t: "Passage de Steam en anglais…", s_lang_m: "Pour lire votre liste de façon fiable, je passe Steam en anglais un instant. Je remets la langue d'origine à la fin.",
      s_nolib_t: "Bibliothèque familiale introuvable",
      s_nolib_m: "Je ne vois pas l'onglet Library. Votre compte fait-il partie d'un groupe familial ? Ouvrez-le à la main (Family Management → Library) et appuyez sur Réessayer.",
      s_read_t: "Lecture de vos jeux…", s_read_m: "Défilement de la liste. Ne touchez pas l'écran.", s_fail_t: "Impossible de lire la liste",
      s_load_m: "Chargement de la liste complète…", s_scan: "Analyse de la liste… {0}", s_scan_of: "Analyse de la liste… {0} sur {1}", s_none: "Je n'ai trouvé aucun jeu dans la liste.",
      s_done_t: "Terminé : {0} jeux", s_done_m: "{0} avec AppID", s_done_extra: " et {0} sans image", s_done_note: " (Steam indique {0})",
      s_done_back: ". Retour vers GeForce NOW…", b_copyjson: "Copier le JSON", b_back_now: "Revenir maintenant"
    },
    ru: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "Язык",
      b_auto: "[play] Проанализировать всё", b_auto2: "Перечитать Steam и проанализировать",
      addall_n: "[add] Добавить недостающее ({0})", addall_0: "[add] Нечего добавлять",
      lib_title: "Все игры",
      b_lib: "Библиотека", b_tools: "Инструменты",
      steps_sum: "Отдельные шаги", b_update: "Обновить библиотеку", b_cat: "Обновить каталог", b_crawl: "Обойти весь GFN",
      b_ids: "Получить AppID GFN", b_find: "Найти [no] в GFN", b_exp: "Экспорт в CSV", b_verify: "Проверить мою библиотеку GFN",
      import_sum: "Импорт вручную (JSON)", import_ph: "Вставьте сюда экспортированный JSON", b_import: "Импортировать", search_ph: "Поиск игры…",
      f_all: "Все", f_yes: "[ok] Есть в GFN", f_name: "[approx] По названию", f_maybe: "[maybe] Возможно", f_no: "[no] Нет в GFN",
      help_t: "Как пользоваться",
      h1: "Нажмите [play] Проанализировать всё. Вы перейдёте в Steam (войдите, если попросят), семейная библиотека будет прочитана автоматически, и вы вернётесь сюда.",
      h2: "Каталог GeForce NOW загружается, а ваши игры сопоставляются по Steam AppID. Если GFN сам не открывает страницу игры, нажмите на любую игру, когда попросят.",
      h3: "Проверьте метки: [ok] есть в GFN, [approx] совпадение по названию, [maybe] возможное совпадение, [no] нет в GFN. Для [approx] и [maybe] подтвердите кнопками «Та же игра» или «Другая».",
      h4: "Нажмите [add] Добавить недостающее, чтобы по одной добавить эти игры в вашу библиотеку GFN. Остановиться можно в любой момент, а затем отменить всю партию.",
      h5: "«Проверить мою библиотеку GFN» покажет, что GFN реально сохранил. «Экспорт в CSV» выдаст полный список.",
      h_tip: "Steam только читается, но никогда не изменяется. «Отдельные шаги» запускают каждый этап отдельно, если что-то пошло не так. «Перечитать Steam» нужен, если семейная библиотека изменилась.",
      st_nodata: "Данных пока нет", st_loadcat: "Игр: {0} · загрузка каталога GFN…",
      st_summary: "{0} из {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "Загрузка каталога GeForce NOW…", st_cat_fail: "Не удалось загрузить каталог ({0})",
      st_bad_json: "Некорректный JSON", empty_cat: "пустой каталог",
      tg_live: "[approx] Вживую (GFN)", tg_name: "[approx] По названию", tg_maybe: "[maybe] Возможно", tg_no: "[no] Нет",
      own_in: "[lib] Уже в вашей библиотеке GFN", own_add: "[add] Добавить в мою библиотеку GFN",
      own_unsure: "[warn] Не удалось определить, какое из изданий Steam ваше (нажмите «Проверить мою библиотеку GFN»)",
      via_search: " (поиск GFN)", ids_line: "Steam {0} · GFN {1}", no_appid: "нет AppID",
      b_same: "[ok] Та же игра", b_other: "[no] Другая", dec_same: "решено вручную (та же)", dec_other: "решено вручную (другая)",
      b_undo: "[undo] Отменить", gfn_suggests: "GFN предлагает: {0}", other_appid: "{0} (другой AppID)",
      adding: "Добавление…", added_t: "Добавлено [ok]", added_m: "Теперь игра в вашей библиотеке GFN. Нажмите «Проверить мою библиотеку GFN», чтобы подтвердить это у GFN.",
      add_fail: "Не удалось добавить", err_generic: "ошибка",
      ll_main: "[lib] {0} уже в вашей библиотеке GFN · [add] {1} к добавлению", ll_amb: " · [warn] {0} с несколькими изданиями",
      ll_unav: " · [pause] {0} сейчас недоступны", ll_noid: " · [unk] {0} ещё не прочитаны", ll_review: " · [maybe] {0} на проверку", ll_no: " · [no] {0} нет в GFN",
      w_steps: "Начало|Переход в Steam|Готово", auto_steps: "Библиотека Steam|Публичный каталог|Полный каталог GFN|AppID Steam|Самопроверка|Итог",
      steam_steps: "Сессия|Семейная библиотека|Чтение игр|Возврат",
      step_of: "Шаг {0} из {1} · {2}",
      b_cancel: "Отмена", b_next: "Далее", b_back: "Назад", b_go_steam: "Перейти в Steam", b_close: "Закрыть", b_list: "Показать список", b_stop: "Стоп", b_retry: "Повторить",
      w0_t: "Импорт семейной библиотеки",
      w0_m: "Я прочитаю за вас список игр из вашей семейной библиотеки Steam. Только чтение: в вашем аккаунте ничего не меняется. Всё происходит в этой же вкладке.",
      w1_t: "Переход в Steam",
      w1_m: "Я отведу вас в семейную библиотеку в Steam. Если вы не вошли, помогу войти. Затем список автоматически прокручивается (1–2 минуты, не трогайте экран), и вы сами вернётесь сюда.",
      w2_t: "Готово!", w2_m: "Импортировано игр: {0}. Сравниваю с каталогом GeForce NOW…",
      w2_ok: "Импортировано игр: {0}. [ok] {1} есть в GeForce NOW, [approx] {2} совпали по названию, [no] {3} нет.",
      w2_nocat: "Импортировано игр: {0}, но каталог GeForce NOW загрузить не удалось. Нажмите «Обновить каталог» в панели.",
      fmt_ms: "{0} мин {1} с", fmt_s: "{0} с", of_n: "{0} из {1}", eta_left: "осталось ~{0}", eta_calc: "считаю время…",
      working: "Работаю…", slow: "GFN отвечает медленно ({0}); работа продолжается, зависания нет",
      l_crawl: "Обход каталога", l_ids: "AppID GFN", l_find: "Поиск [no]", l_gameids: "ID игр", l_lib: "Ваша библиотека GFN",
      l_editions: "Издания Steam", l_fullcat: "Полный каталог", a_s4_t: "AppID Steam", l_newids: "Новые AppID", l_checkno: "Проверка [no]",
      l_verify_added: "Проверка добавленного", l_verify_lib: "Проверка моей библиотеки GFN",
      act_meta: "Запрашиваю сведения (Steam AppID) для: {0}…", act_search: "Поиск в GFN: «{0}»", act_page: "Загрузка страницы {0} каталога GFN",
      crawl_err: "Обход: {0}", st_stopped: "Остановлено", st_ids_done: "AppID готовы [ok]", st_search_done: "Поиск завершён [ok]", st_crawl_done: "Обход завершён [ok]",
      st_reading_ids: "Чтение AppID GFN… {0} из {1}", st_searching: "Поиск [no] в GFN… {0} из {1}",
      st_crawling: "Обход GFN… страница {0}", st_crawling_of: "Обход GFN… страница {0} из {1}", st_crawl_start: "Начинаю обход…",
      st_all_ids: "У всех игр Steam уже есть AppID", st_reading_n: "Чтение AppID для игр: {0}…",
      st_nothing_find: "Нет [no] для поиска", st_finding: "Поиск игр в GFN: {0}…",
      st_csv_ok: "CSV экспортирован (игр: {0})", st_csv_fail: "Не удалось экспортировать: {0}",
      csv_head: "название|appid|статус|название_gfn|статус_gfn", csv_lab: "Есть в GFN (AppID)|Есть в GFN (название)|Возможно|Нет", csv_sugg: "предлагает:",
      e_no_meta_tpl: "Откройте страницу любой игры в GFN (чтобы я мог скопировать запрос сведений) и повторите попытку.",
      e_no_tpl: "Я ещё не видел запросов со страницы. Откройте «Игры» или выполните поиск и повторите попытку.",
      e_tpl_cursor: "шаблон запроса без курсора", e_tpl_ids: "шаблон сведений без appIds",
      e_net: "сетевая ошибка", e_timeout: "время ожидания истекло",
      e_no_creds: "Я ещё не видел учётные данные GFN. Откройте библиотеку или страницу игры и повторите попытку.",
      need_creds_t: "Нужны ваши учётные данные GFN",
      need_creds_m: "[go] На минуту откройте [menu] → Библиотека (или страницу игры, которая у вас есть). Как только я их увижу, продолжу сам (ожидание до 90 с).",
      no_creds_err: "Я не увидел учётные данные GFN. Откройте [menu] → Библиотека и повторите попытку.", no_response: "нет ответа",
      fill_t: "Чтение ID GFN", fill_m: "Ищу в GFN игры ({0}), которые там точно есть, но их ID у меня ещё нет (как если бы вы искали их вручную)",
      verify_open: "На минуту открываю страницу игры, чтобы опросить GFN…", verify_q: "Запрашиваю у GFN статус игр: {0}…",
      before_t: "Перед добавлением", before_m: "Читаю вашу библиотеку GFN, чтобы ничего не дублировать…",
      confirm_reread: "Не удалось заново прочитать вашу библиотеку GFN; данные могут быть устаревшими, и я могу попытаться добавить уже имеющиеся игры.\n\nВсё равно продолжить?",
      cancelled_t: "Отменено", cancelled_m: "Ничего не добавлено.",
      res_ed_t: "Определение изданий", res_ed_m: "Спрашиваю GFN, какое издание Steam соответствует играм с несколькими версиями ({0})…",
      nothing_t: "Нечего добавлять", nothing_m: "Все доступные игры уже в вашей библиотеке GFN, либо их ID у меня ещё нет (нажмите «Обойти весь GFN»).",
      confirm_add: "Я добавлю игры в вашу библиотеку GFN по одной: {0} (примерно {1} мин).\n\nЭто то же самое, что нажать «Игра у меня есть» на странице каждой игры; остановиться можно в любой момент.\n\nДобавляется только STEAM-вариант каждой игры (его ID в GFN, сверенный с Steam AppID).{2}\n\nПервые игры: {3}…\n\nПродолжить?",
      skip_n: "\n\nПропускаю игры с неопределёнными изданиями: {0}.",
      add_title: "Добавление в вашу библиотеку GFN",
      abort_429: "GFN просит снизить темп (429). ", abort_auth: "GFN отклонил учётные данные ({0}). ", abort_3: "3 ошибки подряд. ",
      done_stopped: "Остановлено на полпути", done_ok: "Готово [ok]", done_m1: "Добавлено {0} из {1}", failed_n: "Не удалось: {0}", verify_hint: "Осталось проверить у GFN, что они сохранились.",
      b_undo_batch: "Отменить эту партию", b_verify_gfn: "Проверить в GFN", undo_confirm: "Удалить из вашей библиотеки GFN только что добавленные игры ({0})?",
      undo_t: "Отмена партии", undo_done_t: "Партия отменена", undo_done_m: "Из вашей библиотеки GFN удалено игр: {0}.",
      ver_done_t: "Проверка завершена", ver_fail_t: "Не удалось проверить", ver_ok_m: "GFN подтверждает {0} из {1} в вашей библиотеке.",
      ver_rest: "Остальные ({0}) не числятся добавленными: нажмите [add] ещё раз, чтобы повторить.", ver_all: "Всё в порядке [ok]",
      ver_fail_m: "Отсутствует шаблон сведений; откройте страницу любой игры и снова нажмите «Проверить».",
      vlib_t: "Библиотека проверена", vlib_m: "Статус обновлён по тому, что GFN сообщает сейчас. Отметки [lib] и кнопка [add] теперь это учитывают.",
      vlib_fail: "Отсутствует шаблон сведений. Откройте страницу любой игры и повторите попытку.",
      a_s1_t: "Чтение вашей библиотеки в Steam",
      a_s1_m: "Я отведу вас в Steam. Список прокручивается автоматически (1–2 минуты), после чего я вернусь сюда продолжить анализ. Только чтение, в аккаунте ничего не меняется.",
      a_s1b_t: "Библиотека Steam", a_s1b_m: "Использую сохранённую: игр {0} (прочитана {1} назад).",
      ago_m: "{0} мин", ago_h: "{0} ч", ago_d: "{0} дн.",
      a_s2_t: "Публичный каталог Nvidia", a_s2_m: "Загружаю публичный список GeForce NOW (быстро, служит основой).",
      a_s2_fail: "Не удалось загрузить ({0}). Продолжаю с полным каталогом.",
      a_s3_t: "Полный каталог GFN", a_s3_reuse: "Он у меня уже есть, загружен {0} назад (игр: {1}). Использую его.",
      a_s3_prime: "Я сам воспользуюсь поиском GFN (найду игру и открою её страницу, ничего не запуская), чтобы узнать, как GFN запрашивает каталог.",
      a_s3_manual: "Не получилось выполнить поиск самому. [go] Нажмите на лупу и найдите любую игру; потом я продолжу.",
      a_s3_nosearch: "Поиск GFN не был перехвачен. Нажмите на лупу, найдите игру и повторите попытку.",
      a_s3_dl: "Загрузка полного каталога GFN страница за страницей",
      a_s4_all: "У всех игр уже есть AppID.",
      a_s4_prime: "Я сам открою страницу игры (только открою, не запуская), чтобы узнать, как GFN запрашивает сведения.",
      a_s4_manual: "Не получилось открыть страницу самому. [go] Один раз нажмите на ЛЮБУЮ игру, чтобы открыть её страницу; потом я продолжу.",
      a_s4_none: "Ни одна страница не открылась; продолжаю без AppID (сопоставление будет менее точным).",
      a_s4_read: "Чтение Steam AppID игр GFN: {0} (по 3 запроса одновременно)", a_s4_int: "Прервано: {0}. Продолжаю с тем, что есть.",
      a_s5_t: "Самопроверка", a_s5_m: "Сравниваю вашу библиотеку с GFN по точному AppID и перепроверяю то, что не сходится.",
      a_s5_ver: "Проверка игр, которые не нашлись ({0}), через собственный поиск GFN", a_s5_new: "Чтение AppID новых игр: {0}",
      a_s5_lib: "Чтение статуса вашей библиотеки GFN (игр: {0})",
      a_done_t: "Анализ завершён", a_done_m: "Из {0} игр вашей семейной библиотеки:\n{1}",
      a_done_review: "\nИгры «на проверку» имеют то же название, но другой AppID; решите по каждой кнопками.",
      b_add_n: "[add] Добавить недостающие ({0})", b_review: "Проверить ({0})",
      a_stop_t: "Анализ остановлен", a_stop_m: "Вы прервали его на полпути. Продолжите через [play] Проанализировать всё; уже загруженное будет использовано повторно.",
      a_err_t: "Анализ остановился",
      s_login_t: "Вход в Steam", s_login_m: "Войдите здесь. Когда закончите, я сам продолжу путь к вашей семейной библиотеке.",
      s_check_t: "Проверяю вашу сессию…", s_check_m: "Одну минуту.",
      s_need_t: "Нужно войти", s_need_m: "Я не вижу открытой сессии Steam в этом браузере. Войдите, и я продолжу сам.", b_login: "Войти в Steam",
      s_open_t: "Открываю вашу семейную библиотеку…", s_open_m: "Перехожу в Family Management → Library.",
      s_tab_t: "Открываю вкладку Library…", s_tab_m: "Жду загрузки страницы.",
      s_lang_t: "Переключаю Steam на английский…", s_lang_m: "Чтобы надёжно прочитать список, я ненадолго переключу язык Steam на английский. Когда закончу, верну прежний.",
      s_nolib_t: "Не удалось найти семейную библиотеку",
      s_nolib_m: "Я не вижу вкладку Library. Ваш аккаунт состоит в семейной группе? Откройте её вручную (Family Management → Library) и нажмите «Повторить».",
      s_read_t: "Читаю ваши игры…", s_read_m: "Прокручиваю список. Не трогайте экран.", s_fail_t: "Не удалось прочитать список",
      s_load_m: "Загружаю полный список…", s_scan: "Сканирую список… {0}", s_scan_of: "Сканирую список… {0} из {1}", s_none: "В списке игр не найдено.",
      s_done_t: "Готово: игр {0}", s_done_m: "с AppID: {0}", s_done_extra: " и без изображения: {0}", s_done_note: " (Steam сообщает {0})",
      s_done_back: ". Возвращаюсь в GeForce NOW…", b_copyjson: "Копировать JSON", b_back_now: "Вернуться сейчас"
    },
    ar: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "اللغة",
      b_auto: "[play] تحليل الكل", b_auto2: "إعادة قراءة Steam والتحليل",
      addall_n: "[add] إضافة الناقص ({0})", addall_0: "[add] لا شيء لإضافته",
      lib_title: "كل الألعاب",
      b_lib: "المكتبة", b_tools: "الأدوات",
      steps_sum: "خطوات منفصلة", b_update: "تحديث المكتبة", b_cat: "تحديث الكتالوج", b_crawl: "استعراض كل GFN",
      b_ids: "جلب AppID من GFN", b_find: "البحث عن [no] في GFN", b_exp: "تصدير CSV", b_verify: "التحقق من مكتبتي في GFN",
      import_sum: "استيراد يدوي (JSON)", import_ph: "الصق هنا ملف JSON الذي صدّرته", b_import: "استيراد", search_ph: "ابحث عن لعبة…",
      f_all: "الكل", f_yes: "[ok] في GFN", f_name: "[approx] بالاسم", f_maybe: "[maybe] محتمل", f_no: "[no] ليست في GFN",
      help_t: "طريقة الاستخدام",
      h1: "اضغط [play] تحليل الكل. سيتم نقلك إلى Steam (سجّل الدخول إذا طُلب منك)، وتُقرأ مكتبتك العائلية تلقائيًا ثم تعود إلى هنا.",
      h2: "يتم تنزيل كتالوج GeForce NOW ومطابقة ألعابك بحسب Steam AppID. إذا لم يفتح GFN صفحة اللعبة بنفسه، فاضغط على أي لعبة مرة واحدة عند الطلب.",
      h3: "راجع الوسوم: [ok] في GFN، [approx] مطابقة بالاسم، [maybe] تطابق محتمل، [no] ليست في GFN. بالنسبة إلى [approx] و [maybe] أكّد باختيار «نفس اللعبة» أو «لعبة مختلفة».",
      h4: "اضغط [add] إضافة الناقص لإضافة هذه الألعاب إلى مكتبتك في GFN واحدة تلو الأخرى. يمكنك التوقف في أي وقت ثم التراجع عن الدفعة.",
      h5: "استخدم «التحقق من مكتبتي في GFN» لتأكيد ما حفظه GFN فعلًا. يعطيك «تصدير CSV» القائمة الكاملة.",
      h_tip: "Steam للقراءة فقط ولا يتم تعديله أبدًا. «خطوات منفصلة» تشغّل كل مرحلة على حدة إذا فشل شيء. «إعادة قراءة Steam» للحالة التي تتغير فيها مكتبتك العائلية.",
      st_nodata: "لا توجد بيانات بعد", st_loadcat: "{0} لعبة · جارٍ تنزيل كتالوج GFN…",
      st_summary: "{0} من {1} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "جارٍ تنزيل كتالوج GeForce NOW…", st_cat_fail: "تعذّر تنزيل الكتالوج ({0})",
      st_bad_json: "JSON غير صالح", empty_cat: "كتالوج فارغ",
      tg_live: "[approx] مباشر (GFN)", tg_name: "[approx] بالاسم", tg_maybe: "[maybe] ربما", tg_no: "[no] لا",
      own_in: "[lib] موجودة بالفعل في مكتبتك في GFN", own_add: "[add] إضافة إلى مكتبتي في GFN",
      own_unsure: "[warn] تعذّر تحديد أي إصدار من Steam هو إصدارك (اضغط «التحقق من مكتبتي في GFN»)",
      via_search: " (بحث GFN)", ids_line: "Steam {0} · GFN {1}", no_appid: "بلا AppID",
      b_same: "[ok] نفس اللعبة", b_other: "[no] لعبة مختلفة", dec_same: "قرار يدوي (نفسها)", dec_other: "قرار يدوي (مختلفة)",
      b_undo: "[undo] تراجع", gfn_suggests: "يقترح GFN: {0}", other_appid: "{0} (AppID مختلف)",
      adding: "جارٍ الإضافة…", added_t: "تمت الإضافة [ok]", added_m: "أصبحت الآن في مكتبتك في GFN. اضغط «التحقق من مكتبتي في GFN» لتأكيد ذلك لدى GFN.",
      add_fail: "تعذّرت الإضافة", err_generic: "خطأ",
      ll_main: "[lib] {0} موجودة بالفعل في مكتبتك في GFN · [add] {1} للإضافة", ll_amb: " · [warn] {0} بعدة إصدارات",
      ll_unav: " · [pause] {0} غير متاحة حاليًا", ll_noid: " · [unk] {0} لم تُقرأ بعد", ll_review: " · [maybe] {0} للمراجعة", ll_no: " · [no] {0} ليست في GFN",
      w_steps: "البداية|الانتقال إلى Steam|تم", auto_steps: "مكتبة Steam|الكتالوج العام|كتالوج GFN الكامل|AppID في Steam|فحص ذاتي|ملخص",
      steam_steps: "الجلسة|المكتبة العائلية|قراءة الألعاب|العودة",
      step_of: "الخطوة {0} من {1} · {2}",
      b_cancel: "إلغاء", b_next: "التالي", b_back: "رجوع", b_go_steam: "الانتقال إلى Steam", b_close: "إغلاق", b_list: "عرض القائمة", b_stop: "إيقاف", b_retry: "إعادة المحاولة",
      w0_t: "استيراد مكتبتك العائلية",
      w0_m: "سأقرأ لك قائمة ألعاب مكتبتك العائلية في Steam. القراءة فقط: لن يتغير أي شيء في حسابك. كل شيء يتم في هذا التبويب نفسه.",
      w1_t: "الانتقال إلى Steam",
      w1_m: "سآخذك إلى مكتبتك العائلية في Steam. إذا لم تكن مسجّلًا للدخول فسأساعدك على ذلك. بعدها يتم تمرير القائمة تلقائيًا (من دقيقة إلى دقيقتين، لا تلمس الشاشة) وتعود إلى هنا من تلقاء نفسك.",
      w2_t: "تم!", w2_m: "تم استيراد {0} لعبة. جارٍ المقارنة مع كتالوج GeForce NOW…",
      w2_ok: "تم استيراد {0} لعبة: [ok] {1} موجودة في GeForce NOW، و[approx] {2} تطابقت بالاسم، و[no] {3} غير موجودة.",
      w2_nocat: "تم استيراد {0} لعبة، لكن تعذّر تنزيل كتالوج GeForce NOW. اضغط «تحديث الكتالوج» في اللوحة.",
      fmt_ms: "{0} د {1} ث", fmt_s: "{0} ث", of_n: "{0} من {1}", eta_left: "متبقٍ ~{0}", eta_calc: "جارٍ حساب الوقت…",
      working: "جارٍ العمل…", slow: "GFN بطيء في الاستجابة ({0})؛ ما زال العمل جاريًا ولم يتجمّد",
      l_crawl: "استعراض الكتالوج", l_ids: "AppID في GFN", l_find: "بحث [no]", l_gameids: "معرّفات الألعاب", l_lib: "مكتبتك في GFN",
      l_editions: "إصدارات Steam", l_fullcat: "الكتالوج الكامل", a_s4_t: "AppID في Steam", l_newids: "AppID جديدة", l_checkno: "فحص [no]",
      l_verify_added: "التحقق مما أُضيف", l_verify_lib: "التحقق من مكتبتي في GFN",
      act_meta: "جارٍ طلب التفاصيل (Steam AppID) لـ: {0}…", act_search: "البحث في GFN: «{0}»", act_page: "جارٍ تنزيل الصفحة {0} من كتالوج GFN",
      crawl_err: "الاستعراض: {0}", st_stopped: "تم الإيقاف", st_ids_done: "AppID جاهزة [ok]", st_search_done: "اكتمل البحث [ok]", st_crawl_done: "اكتمل الاستعراض [ok]",
      st_reading_ids: "جارٍ قراءة AppID من GFN… {0} من {1}", st_searching: "جارٍ البحث عن [no] في GFN… {0} من {1}",
      st_crawling: "جارٍ استعراض GFN… الصفحة {0}", st_crawling_of: "جارٍ استعراض GFN… الصفحة {0} من {1}", st_crawl_start: "جارٍ بدء الاستعراض…",
      st_all_ids: "كل ألعاب Steam لديها AppID بالفعل", st_reading_n: "جارٍ قراءة AppID لـ {0} لعبة…",
      st_nothing_find: "لا توجد [no] للبحث عنها", st_finding: "جارٍ البحث عن {0} لعبة في GFN…",
      st_csv_ok: "تم تصدير CSV ({0} لعبة)", st_csv_fail: "تعذّر التصدير: {0}",
      csv_head: "الاسم|appid|الحالة|عنوان_gfn|حالة_gfn", csv_lab: "في GFN (AppID)|في GFN (الاسم)|محتمل|لا", csv_sugg: "يقترح:",
      e_no_meta_tpl: "افتح صفحة أي لعبة في GFN (لأتمكن من نسخ طلب التفاصيل) ثم أعد المحاولة.",
      e_no_tpl: "لم أرَ بعد أي طلب من الصفحة. افتح «الألعاب» أو ابحث عن شيء ثم أعد المحاولة.",
      e_tpl_cursor: "قالب الطلب بلا مؤشر", e_tpl_ids: "قالب التفاصيل بلا appIds",
      e_net: "خطأ في الشبكة", e_timeout: "انتهت المهلة",
      e_no_creds: "لم أرَ بعد بيانات اعتماد GFN. افتح المكتبة أو صفحة لعبة ثم أعد المحاولة.",
      need_creds_t: "أحتاج إلى بيانات اعتماد GFN الخاصة بك",
      need_creds_m: "[go] افتح [menu] ← المكتبة (أو صفحة لعبة تملكها) للحظة. سأتابع من تلقاء نفسي فور رؤيتها (انتظار حتى 90 ثانية).",
      no_creds_err: "لم أرَ بيانات اعتماد GFN. افتح [menu] ← المكتبة ثم أعد المحاولة.", no_response: "لا استجابة",
      fill_t: "جارٍ قراءة معرّفات GFN", fill_m: "أبحث في GFN عن {0} لعبة أعرف أنها موجودة هناك لكن ليس لدي معرّفها بعد (كأنك تبحث عنها يدويًا)",
      verify_open: "أفتح صفحة لعبة للحظة لأتمكن من الاستعلام من GFN…", verify_q: "أسأل GFN عن حالة {0} لعبة…",
      before_t: "قبل الإضافة", before_m: "جارٍ قراءة مكتبتك في GFN كي لا أكرر شيئًا…",
      confirm_reread: "تعذّرت إعادة قراءة مكتبتك في GFN؛ قد تكون البيانات قديمة وقد أحاول إضافة ألعاب تملكها بالفعل.\n\nهل تريد المتابعة على أي حال؟",
      cancelled_t: "تم الإلغاء", cancelled_m: "لم تتم إضافة أي شيء.",
      res_ed_t: "تحديد الإصدارات", res_ed_m: "أسأل GFN عن إصدار Steam المطابق لـ {0} لعبة لها عدة نسخ…",
      nothing_t: "لا شيء لإضافته", nothing_m: "كل الألعاب المتاحة موجودة بالفعل في مكتبتك في GFN، أو ليس لدي معرّفاتها بعد (اضغط «استعراض كل GFN»).",
      confirm_add: "سأضيف {0} لعبة إلى مكتبتك في GFN واحدة تلو الأخرى (نحو {1} دقيقة).\n\nهذا يعادل الضغط على «أملكها» في صفحة كل لعبة، ويمكنك التوقف متى شئت.\n\nتُضاف فقط نسخة STEAM من كل لعبة (معرّفها في GFN بعد مطابقته مع Steam AppID).{2}\n\nأول الألعاب: {3}…\n\nهل تريد المتابعة؟",
      skip_n: "\n\nسأتخطى {0} لعبة لم تُحسم إصداراتها.",
      add_title: "الإضافة إلى مكتبتك في GFN",
      abort_429: "يطلب GFN التمهّل (429). ", abort_auth: "رفض GFN بيانات الاعتماد ({0}). ", abort_3: "3 أخطاء متتالية. ",
      done_stopped: "توقّف في المنتصف", done_ok: "تم [ok]", done_m1: "أُضيفت {0} من {1}", failed_n: "فشلت {0}", verify_hint: "بقي التحقق لدى GFN من أنها حُفظت.",
      b_undo_batch: "التراجع عن هذه الدفعة", b_verify_gfn: "التحقق عبر GFN", undo_confirm: "هل تريد إزالة الألعاب الـ {0} التي أضفتها للتو من مكتبتك في GFN؟",
      undo_t: "جارٍ التراجع عن الدفعة", undo_done_t: "تم التراجع عن الدفعة", undo_done_m: "تمت إزالة {0} لعبة من مكتبتك في GFN.",
      ver_done_t: "انتهى التحقق", ver_fail_t: "تعذّر التحقق", ver_ok_m: "يؤكد GFN وجود {0} من {1} في مكتبتك.",
      ver_rest: "الـ {0} المتبقية غير مدرجة كمضافة: اضغط [add] مرة أخرى لإعادة المحاولة.", ver_all: "كل شيء سليم [ok]",
      ver_fail_m: "قالب التفاصيل مفقود؛ افتح صفحة أي لعبة واضغط «تحقق» مرة أخرى.",
      vlib_t: "تم التحقق من المكتبة", vlib_m: "تم تحديث الحالة بما يقوله GFN الآن. العلامات [lib] وزر [add] تعكس ذلك الآن.",
      vlib_fail: "قالب التفاصيل مفقود. افتح صفحة أي لعبة وأعد المحاولة.",
      a_s1_t: "قراءة مكتبتك في Steam",
      a_s1_m: "سآخذك إلى Steam. يتم تمرير القائمة تلقائيًا (من دقيقة إلى دقيقتين) ثم أعود إلى هنا لمتابعة التحليل. للقراءة فقط ولا يتغير شيء في حسابك.",
      a_s1b_t: "مكتبة Steam", a_s1b_m: "أستخدم النسخة المحفوظة: {0} لعبة (قُرئت قبل {1}).",
      ago_m: "{0} د", ago_h: "{0} س", ago_d: "{0} يوم",
      a_s2_t: "كتالوج Nvidia العام", a_s2_m: "جارٍ تنزيل قائمة GeForce NOW العامة (سريعة وتُستخدم كأساس).",
      a_s2_fail: "تعذّر تنزيلها ({0}). أتابع بالكتالوج الكامل.",
      a_s3_t: "كتالوج GFN الكامل", a_s3_reuse: "لدي نسخة منه منذ {0} ({1} لعبة). سأعيد استخدامها.",
      a_s3_prime: "سأستخدم بحث GFN بنفسي (أبحث عن لعبة وأفتح صفحتها دون تشغيل أي شيء) لأعرف كيف يطلب الكتالوج.",
      a_s3_manual: "لم أتمكن من البحث بنفسي. [go] اضغط على المكبّرة وابحث عن أي لعبة؛ وسأتابع بعد ذلك.",
      a_s3_nosearch: "لم يتم التقاط أي بحث في GFN. اضغط على المكبّرة وابحث عن لعبة ثم أعد المحاولة.",
      a_s3_dl: "جارٍ تنزيل كتالوج GFN الكامل صفحة بصفحة",
      a_s4_all: "كل الألعاب لديها AppID بالفعل.",
      a_s4_prime: "سأفتح صفحة لعبة بنفسي (فتحها فقط دون تشغيلها) لأعرف كيف يطلب GFN التفاصيل.",
      a_s4_manual: "لم أتمكن من فتح الصفحة بنفسي. [go] اضغط على أي لعبة مرة واحدة لفتح صفحتها؛ وسأتابع بعد ذلك.",
      a_s4_none: "لم تُفتح أي صفحة؛ سأتابع بدون AppID (ستكون المطابقة أقل دقة).",
      a_s4_read: "جارٍ قراءة Steam AppID لـ {0} لعبة في GFN (3 طلبات في كل مرة)", a_s4_int: "حدث انقطاع: {0}. أتابع بما لدي.",
      a_s5_t: "فحص ذاتي", a_s5_m: "أقارن مكتبتك مع GFN بحسب AppID الدقيق وأعيد فحص ما لا يتطابق.",
      a_s5_ver: "التحقق من {0} لعبة لم تظهر، باستخدام بحث GFN نفسه", a_s5_new: "جارٍ قراءة AppID لـ {0} عنوانًا جديدًا",
      a_s5_lib: "جارٍ قراءة حالة مكتبتك في GFN ({0} لعبة)",
      a_done_t: "انتهى التحليل", a_done_m: "من أصل {0} لعبة في مكتبتك العائلية:\n{1}",
      a_done_review: "\nالألعاب «للمراجعة» لها العنوان نفسه لكن بـ AppID مختلف؛ قرّر في كل منها بأزرارها.",
      b_add_n: "[add] إضافة الـ {0} الناقصة", b_review: "مراجعة ({0})",
      a_stop_t: "تم إيقاف التحليل", a_stop_m: "تركته في المنتصف. تابعه عبر [play] تحليل الكل؛ وسيُعاد استخدام ما تم تنزيله.",
      a_err_t: "توقّف التحليل",
      s_login_t: "تسجيل الدخول إلى Steam", s_login_m: "سجّل الدخول هنا. عندما تنتهي سأتابع من تلقاء نفسي إلى مكتبتك العائلية.",
      s_check_t: "جارٍ فحص جلستك…", s_check_m: "لحظة من فضلك.",
      s_need_t: "عليك تسجيل الدخول", s_need_m: "لا أرى جلسة Steam مفتوحة في هذا المتصفح. سجّل الدخول وسأتابع من تلقاء نفسي.", b_login: "تسجيل الدخول إلى Steam",
      s_open_t: "جارٍ فتح مكتبتك العائلية…", s_open_m: "آخذك إلى Family Management ← Library.",
      s_tab_t: "جارٍ فتح تبويب Library…", s_tab_m: "بانتظار تحميل الصفحة.",
      s_lang_t: "جارٍ تحويل Steam إلى الإنجليزية…", s_lang_m: "لقراءة قائمتك بشكل موثوق سأحوّل لغة Steam إلى الإنجليزية للحظات، وسأعيدها كما كانت عند الانتهاء.",
      s_nolib_t: "لم أجد المكتبة العائلية",
      s_nolib_m: "لا أرى تبويب Library. هل حسابك ضمن مجموعة عائلية؟ افتحه يدويًا (Family Management ← Library) ثم اضغط «إعادة المحاولة».",
      s_read_t: "جارٍ قراءة ألعابك…", s_read_m: "يتم تمرير القائمة. لا تلمس الشاشة.", s_fail_t: "تعذّرت قراءة القائمة",
      s_load_m: "جارٍ تحميل القائمة الكاملة…", s_scan: "جارٍ فحص القائمة… {0}", s_scan_of: "جارٍ فحص القائمة… {0} من {1}", s_none: "لم أجد أي لعبة في القائمة.",
      s_done_t: "تم: {0} لعبة", s_done_m: "{0} بها AppID", s_done_extra: " و{0} بلا صورة", s_done_note: " (يُظهر Steam {0})",
      s_done_back: ". جارٍ العودة إلى GeForce NOW…", b_copyjson: "نسخ JSON", b_back_now: "العودة الآن"
    },
    hi: {
      fab: "[game] GFN Matcher", title: "GFN Matcher", language: "भाषा",
      b_auto: "[play] सब कुछ विश्लेषित करें", b_auto2: "Steam दोबारा पढ़ें और विश्लेषण करें",
      addall_n: "[add] जो नहीं है उसे जोड़ें ({0})", addall_0: "[add] जोड़ने के लिए कुछ नहीं",
      lib_title: "सभी गेम",
      b_lib: "लाइब्रेरी", b_tools: "टूल",
      steps_sum: "अलग-अलग चरण", b_update: "लाइब्रेरी अपडेट करें", b_cat: "कैटलॉग अपडेट करें", b_crawl: "पूरा GFN स्कैन करें",
      b_ids: "GFN AppID प्राप्त करें", b_find: "GFN पर [no] खोजें", b_exp: "CSV निर्यात करें", b_verify: "मेरी GFN लाइब्रेरी जाँचें",
      import_sum: "हाथ से आयात करें (JSON)", import_ph: "निर्यात किया हुआ JSON यहाँ चिपकाएँ", b_import: "आयात करें", search_ph: "गेम खोजें…",
      f_all: "सभी", f_yes: "[ok] GFN पर है", f_name: "[approx] नाम से", f_maybe: "[maybe] संभव", f_no: "[no] GFN पर नहीं",
      help_t: "उपयोग कैसे करें",
      h1: "[play] सब कुछ विश्लेषित करें दबाएँ। आप Steam पर पहुँचेंगे (माँगे जाने पर लॉग इन करें), आपकी फ़ैमिली लाइब्रेरी अपने-आप पढ़ी जाएगी और आप यहाँ लौट आएँगे।",
      h2: "GeForce NOW कैटलॉग डाउनलोड होता है और आपके गेम Steam AppID से मिलाए जाते हैं। यदि GFN गेम का पेज अपने-आप नहीं खोलता, तो कहे जाने पर किसी भी गेम को एक बार टैप करें।",
      h3: "टैग देखें: [ok] GFN पर है, [approx] नाम से मिला, [maybe] संभावित मिलान, [no] GFN पर नहीं। [approx] और [maybe] वालों के लिए «वही गेम» या «अलग गेम» से पुष्टि करें।",
      h4: "[add] जो नहीं है उसे जोड़ें दबाकर उन गेम को एक-एक करके अपनी GFN लाइब्रेरी में डालें। आप कभी भी रुक सकते हैं और बाद में पूरे बैच को वापस ले सकते हैं।",
      h5: "GFN ने असल में क्या सहेजा है, यह पक्का करने के लिए «मेरी GFN लाइब्रेरी जाँचें» इस्तेमाल करें। «CSV निर्यात करें» पूरी सूची देता है।",
      h_tip: "Steam को केवल पढ़ा जाता है, कभी बदला नहीं जाता। कुछ गड़बड़ हो तो «अलग-अलग चरण» हर चरण को अलग से चलाते हैं। «Steam दोबारा पढ़ें» तब काम आता है जब आपकी फ़ैमिली लाइब्रेरी बदल गई हो।",
      st_nodata: "अभी कोई डेटा नहीं", st_loadcat: "{0} गेम · GFN कैटलॉग डाउनलोड हो रहा है…",
      st_summary: "{1} में से {0} · [ok] {2} · [approx] {3} · [maybe] {4} · [no] {5}",
      st_cat_dl: "GeForce NOW कैटलॉग डाउनलोड हो रहा है…", st_cat_fail: "कैटलॉग डाउनलोड नहीं हो सका ({0})",
      st_bad_json: "अमान्य JSON", empty_cat: "खाली कैटलॉग",
      tg_live: "[approx] लाइव (GFN)", tg_name: "[approx] नाम से", tg_maybe: "[maybe] शायद", tg_no: "[no] नहीं",
      own_in: "[lib] पहले से आपकी GFN लाइब्रेरी में है", own_add: "[add] मेरी GFN लाइब्रेरी में जोड़ें",
      own_unsure: "[warn] पता नहीं चल सका कि Steam का कौन-सा संस्करण आपका है («मेरी GFN लाइब्रेरी जाँचें» दबाएँ)",
      via_search: " (GFN खोज)", ids_line: "Steam {0} · GFN {1}", no_appid: "AppID नहीं",
      b_same: "[ok] वही गेम", b_other: "[no] अलग गेम", dec_same: "हाथ से तय किया (वही)", dec_other: "हाथ से तय किया (अलग)",
      b_undo: "[undo] पूर्ववत करें", gfn_suggests: "GFN सुझाता है: {0}", other_appid: "{0} (अलग AppID)",
      adding: "जोड़ा जा रहा है…", added_t: "जोड़ दिया गया [ok]", added_m: "अब यह आपकी GFN लाइब्रेरी में है। GFN से पुष्टि के लिए «मेरी GFN लाइब्रेरी जाँचें» दबाएँ।",
      add_fail: "जोड़ा नहीं जा सका", err_generic: "त्रुटि",
      ll_main: "[lib] {0} पहले से आपकी GFN लाइब्रेरी में · [add] {1} जोड़ने योग्य", ll_amb: " · [warn] {0} कई संस्करणों वाले",
      ll_unav: " · [pause] {0} अभी उपलब्ध नहीं", ll_noid: " · [unk] {0} अभी पढ़े नहीं गए", ll_review: " · [maybe] {0} समीक्षा के लिए", ll_no: " · [no] {0} GFN पर नहीं",
      w_steps: "शुरू|Steam पर जाएँ|पूरा", auto_steps: "Steam लाइब्रेरी|सार्वजनिक कैटलॉग|पूरा GFN कैटलॉग|Steam AppID|स्व-जाँच|सारांश",
      steam_steps: "सत्र|फ़ैमिली लाइब्रेरी|गेम पढ़ना|वापसी",
      step_of: "चरण {0} / {1} · {2}",
      b_cancel: "रद्द करें", b_next: "आगे", b_back: "पीछे", b_go_steam: "Steam पर जाएँ", b_close: "बंद करें", b_list: "सूची देखें", b_stop: "रोकें", b_retry: "दोबारा कोशिश करें",
      w0_t: "अपनी फ़ैमिली लाइब्रेरी आयात करें",
      w0_m: "मैं आपकी Steam फ़ैमिली लाइब्रेरी के गेमों की सूची आपके लिए पढ़ लूँगा। यह केवल पढ़ने के लिए है: आपके खाते में कुछ नहीं बदलता। सब कुछ इसी टैब में होता है।",
      w1_t: "Steam पर जाएँ",
      w1_m: "मैं आपको Steam पर आपकी फ़ैमिली लाइब्रेरी तक ले जाऊँगा। यदि आप लॉग इन नहीं हैं, तो साइन इन करने में मदद करूँगा। फिर सूची अपने-आप स्क्रॉल होती है (1–2 मिनट, स्क्रीन को न छुएँ) और आप खुद-ब-खुद यहाँ लौट आते हैं।",
      w2_t: "हो गया!", w2_m: "{0} गेम आयात हुए। GeForce NOW कैटलॉग से तुलना हो रही है…",
      w2_ok: "{0} गेम आयात हुए: [ok] {1} GeForce NOW पर हैं, [approx] {2} नाम से मिले और [no] {3} नहीं हैं।",
      w2_nocat: "{0} गेम आयात हुए, लेकिन GeForce NOW कैटलॉग डाउनलोड नहीं हो सका। पैनल में «कैटलॉग अपडेट करें» दबाएँ।",
      fmt_ms: "{0} मिनट {1} सेकंड", fmt_s: "{0} सेकंड", of_n: "{1} में से {0}", eta_left: "लगभग {0} बाकी", eta_calc: "समय का अनुमान लग रहा है…",
      working: "काम चल रहा है…", slow: "GFN जवाब देने में धीमा है ({0}); काम जारी है, यह अटका नहीं है",
      l_crawl: "कैटलॉग स्कैन", l_ids: "GFN AppID", l_find: "[no] खोज", l_gameids: "गेम ID", l_lib: "आपकी GFN लाइब्रेरी",
      l_editions: "Steam संस्करण", l_fullcat: "पूरा कैटलॉग", a_s4_t: "Steam AppID", l_newids: "नए AppID", l_checkno: "[no] की जाँच",
      l_verify_added: "जो जोड़ा गया उसकी जाँच", l_verify_lib: "मेरी GFN लाइब्रेरी की जाँच",
      act_meta: "इनका विवरण (Steam AppID) माँगा जा रहा है: {0}…", act_search: "GFN में खोज: «{0}»", act_page: "GFN कैटलॉग का पेज {0} डाउनलोड हो रहा है",
      crawl_err: "स्कैन: {0}", st_stopped: "रोका गया", st_ids_done: "AppID तैयार [ok]", st_search_done: "खोज पूरी [ok]", st_crawl_done: "स्कैन पूरा [ok]",
      st_reading_ids: "GFN AppID पढ़े जा रहे हैं… {1} में से {0}", st_searching: "GFN पर [no] खोजे जा रहे हैं… {1} में से {0}",
      st_crawling: "GFN स्कैन हो रहा है… पेज {0}", st_crawling_of: "GFN स्कैन हो रहा है… {1} में से पेज {0}", st_crawl_start: "स्कैन शुरू हो रहा है…",
      st_all_ids: "हर Steam गेम का AppID पहले से है", st_reading_n: "{0} गेमों के AppID पढ़े जा रहे हैं…",
      st_nothing_find: "खोजने के लिए कोई [no] नहीं", st_finding: "GFN पर {0} गेम खोजे जा रहे हैं…",
      st_csv_ok: "CSV निर्यात हुआ ({0} गेम)", st_csv_fail: "निर्यात नहीं हो सका: {0}",
      csv_head: "नाम|appid|स्थिति|gfn_शीर्षक|gfn_स्थिति", csv_lab: "GFN पर है (AppID)|GFN पर है (नाम)|संभव|नहीं", csv_sugg: "सुझाव:",
      e_no_meta_tpl: "GFN पर किसी भी गेम का पेज खोलें (ताकि मैं विवरण का अनुरोध कॉपी कर सकूँ) और फिर कोशिश करें।",
      e_no_tpl: "मैंने अभी पेज से कोई अनुरोध नहीं देखा है। Games खोलें या कुछ खोजें और फिर कोशिश करें।",
      e_tpl_cursor: "बिना कर्सर वाला अनुरोध टेम्पलेट", e_tpl_ids: "बिना appIds वाला विवरण टेम्पलेट",
      e_net: "नेटवर्क त्रुटि", e_timeout: "समय समाप्त",
      e_no_creds: "मैंने अभी GFN के क्रेडेंशियल नहीं देखे हैं। लाइब्रेरी या किसी गेम का पेज खोलें और फिर कोशिश करें।",
      need_creds_t: "मुझे आपके GFN क्रेडेंशियल चाहिए",
      need_creds_m: "[go] कुछ देर के लिए [menu] → Library (या अपने किसी गेम का पेज) खोलें। जैसे ही वे दिखेंगे, मैं अपने-आप आगे बढ़ूँगा (90 सेकंड तक प्रतीक्षा)।",
      no_creds_err: "मुझे GFN के क्रेडेंशियल नहीं दिखे। [menu] → Library खोलें और फिर कोशिश करें।", no_response: "कोई जवाब नहीं",
      fill_t: "GFN ID पढ़े जा रहे हैं", fill_m: "GFN में {0} ऐसे गेम खोज रहा हूँ जो वहाँ हैं पर जिनका ID अभी मेरे पास नहीं है (वैसे ही जैसे आप हाथ से खोजते)",
      verify_open: "GFN से पूछने के लिए कुछ देर एक गेम का पेज खोल रहा हूँ…", verify_q: "{0} गेमों की स्थिति GFN से पूछ रहा हूँ…",
      before_t: "जोड़ने से पहले", before_m: "आपकी GFN लाइब्रेरी पढ़ रहा हूँ ताकि कुछ दोहराया न जाए…",
      confirm_reread: "मैं आपकी GFN लाइब्रेरी दोबारा नहीं पढ़ सका; डेटा पुराना हो सकता है और मैं ऐसे गेम जोड़ने की कोशिश कर सकता हूँ जो आपके पास पहले से हैं।\n\nफिर भी आगे बढ़ें?",
      cancelled_t: "रद्द किया गया", cancelled_m: "कुछ भी नहीं जोड़ा गया।",
      res_ed_t: "संस्करण तय किए जा रहे हैं", res_ed_m: "GFN से पूछ रहा हूँ कि कई संस्करणों वाले {0} गेमों के लिए कौन-सा Steam संस्करण सही है…",
      nothing_t: "जोड़ने के लिए कुछ नहीं", nothing_m: "सभी उपलब्ध गेम पहले से आपकी GFN लाइब्रेरी में हैं, या उनके ID अभी मेरे पास नहीं हैं («पूरा GFN स्कैन करें» दबाएँ)।",
      confirm_add: "मैं {0} गेम आपकी GFN लाइब्रेरी में एक-एक करके जोड़ने जा रहा हूँ (लगभग {1} मिनट)।\n\nयह हर गेम के पेज पर «मेरे पास है» दबाने जैसा ही है, और आप जब चाहें रुक सकते हैं।\n\nहर गेम का केवल STEAM संस्करण जोड़ा जाता है (उसका GFN ID, Steam AppID से मिलान किया हुआ)।{2}\n\nशुरुआती गेम: {3}…\n\nआगे बढ़ें?",
      skip_n: "\n\nजिन {0} गेमों के संस्करण तय नहीं हुए, उन्हें छोड़ रहा हूँ।",
      add_title: "आपकी GFN लाइब्रेरी में जोड़ा जा रहा है",
      abort_429: "GFN धीमा करने को कह रहा है (429)। ", abort_auth: "GFN ने क्रेडेंशियल अस्वीकार कर दिए ({0})। ", abort_3: "लगातार 3 त्रुटियाँ। ",
      done_stopped: "बीच में रोका गया", done_ok: "हो गया [ok]", done_m1: "{1} में से {0} जोड़े गए", failed_n: "{0} विफल", verify_hint: "GFN से यह जाँचना बाकी है कि वे सहेजे गए या नहीं।",
      b_undo_batch: "यह बैच वापस लें", b_verify_gfn: "GFN से जाँचें", undo_confirm: "अभी जोड़े गए {0} गेम आपकी GFN लाइब्रेरी से हटा दें?",
      undo_t: "बैच वापस लिया जा रहा है", undo_done_t: "बैच वापस लिया गया", undo_done_m: "आपकी GFN लाइब्रेरी से {0} गेम हटा दिए गए।",
      ver_done_t: "जाँच पूरी हुई", ver_fail_t: "जाँच नहीं हो सकी", ver_ok_m: "GFN ने {1} में से {0} का आपकी लाइब्रेरी में होना पुष्ट किया।",
      ver_rest: "बाकी {0} जोड़े गए के रूप में नहीं दिख रहे: दोबारा कोशिश के लिए [add] फिर दबाएँ।", ver_all: "सब ठीक है [ok]",
      ver_fail_m: "विवरण टेम्पलेट नहीं मिला; किसी भी गेम का पेज खोलें और फिर से «जाँचें» दबाएँ।",
      vlib_t: "लाइब्रेरी जाँची गई", vlib_m: "स्थिति को अभी GFN जो बताता है उसके अनुसार अपडेट किया गया। [lib] निशान और [add] बटन अब उसी को दिखाते हैं।",
      vlib_fail: "विवरण टेम्पलेट नहीं मिला। किसी भी गेम का पेज खोलें और फिर कोशिश करें।",
      a_s1_t: "Steam पर आपकी लाइब्रेरी पढ़ी जा रही है",
      a_s1_m: "मैं आपको Steam पर ले जाऊँगा। सूची अपने-आप स्क्रॉल होती है (1–2 मिनट) और विश्लेषण जारी रखने के लिए मैं यहाँ लौट आता हूँ। केवल पढ़ना, आपके खाते में कुछ नहीं बदलता।",
      a_s1b_t: "Steam लाइब्रेरी", a_s1b_m: "सहेजी हुई का उपयोग: {0} गेम ({1} पहले पढ़ी गई)।",
      ago_m: "{0} मिनट", ago_h: "{0} घंटे", ago_d: "{0} दिन",
      a_s2_t: "Nvidia का सार्वजनिक कैटलॉग", a_s2_m: "GeForce NOW की सार्वजनिक सूची डाउनलोड हो रही है (तेज़ है, आधार के रूप में उपयोग होती है)।",
      a_s2_fail: "डाउनलोड नहीं हो सका ({0})। पूरे कैटलॉग से आगे बढ़ रहा हूँ।",
      a_s3_t: "पूरा GFN कैटलॉग", a_s3_reuse: "यह मेरे पास {0} पहले से है ({1} गेम)। इसी का दोबारा उपयोग कर रहा हूँ।",
      a_s3_prime: "यह समझने के लिए कि GFN कैटलॉग कैसे माँगता है, मैं GFN की अपनी खोज खुद इस्तेमाल करूँगा (गेम खोजूँगा और उसका पेज खोलूँगा, कुछ चलाए बिना)।",
      a_s3_manual: "मैं खुद खोज नहीं कर सका। [go] आवर्धक शीशे को टैप करें और कोई भी गेम खोजें; उसके बाद मैं आगे बढ़ूँगा।",
      a_s3_nosearch: "GFN की कोई खोज पकड़ में नहीं आई। आवर्धक शीशे को टैप करें, कोई गेम खोजें और फिर कोशिश करें।",
      a_s3_dl: "पूरा GFN कैटलॉग पेज-दर-पेज डाउनलोड हो रहा है",
      a_s4_all: "हर गेम का AppID पहले से है।",
      a_s4_prime: "यह समझने के लिए कि GFN विवरण कैसे माँगता है, मैं खुद एक गेम का पेज खोलूँगा (सिर्फ़ खोलूँगा, चलाऊँगा नहीं)।",
      a_s4_manual: "मैं पेज खुद नहीं खोल सका। [go] उसका पेज खोलने के लिए किसी भी एक गेम को एक बार टैप करें; उसके बाद मैं आगे बढ़ूँगा।",
      a_s4_none: "कोई पेज नहीं खुला; AppID के बिना आगे बढ़ रहा हूँ (मिलान कम सटीक होगा)।",
      a_s4_read: "{0} GFN गेमों का Steam AppID पढ़ा जा रहा है (एक बार में 3 अनुरोध)", a_s4_int: "बाधित: {0}। जो मेरे पास है उसी से आगे बढ़ रहा हूँ।",
      a_s5_t: "स्व-जाँच", a_s5_m: "आपकी लाइब्रेरी को GFN से सटीक AppID के आधार पर मिलाया जा रहा है और जो मेल नहीं खाता उसे दोबारा जाँचा जा रहा है।",
      a_s5_ver: "जो {0} गेम नहीं दिख रहे, उन्हें GFN की अपनी खोज से जाँच रहा हूँ", a_s5_new: "{0} नए शीर्षकों का AppID पढ़ रहा हूँ",
      a_s5_lib: "आपकी GFN लाइब्रेरी की स्थिति पढ़ रहा हूँ ({0} गेम)",
      a_done_t: "विश्लेषण पूरा हुआ", a_done_m: "आपकी फ़ैमिली लाइब्रेरी के {0} गेमों में से:\n{1}",
      a_done_review: "\n«समीक्षा के लिए» वालों का शीर्षक वही है पर AppID अलग है; हर एक का फ़ैसला उसके बटनों से करें।",
      b_add_n: "[add] बाकी {0} जोड़ें", b_review: "समीक्षा ({0})",
      a_stop_t: "विश्लेषण रोका गया", a_stop_m: "आपने इसे बीच में छोड़ दिया। [play] सब कुछ विश्लेषित करें से फिर शुरू करें; जो पहले डाउनलोड हो चुका है उसका दोबारा उपयोग होगा।",
      a_err_t: "विश्लेषण रुक गया",
      s_login_t: "Steam में लॉग इन करें", s_login_m: "यहीं लॉग इन करें। पूरा होने पर मैं अपने-आप आपकी फ़ैमिली लाइब्रेरी की ओर बढ़ूँगा।",
      s_check_t: "आपका सत्र जाँचा जा रहा है…", s_check_m: "एक पल।",
      s_need_t: "आपको लॉग इन करना होगा", s_need_m: "इस ब्राउज़र में मुझे कोई खुला Steam सत्र नहीं दिख रहा। लॉग इन करें और मैं अपने-आप आगे बढ़ूँगा।", b_login: "Steam में लॉग इन करें",
      s_open_t: "आपकी फ़ैमिली लाइब्रेरी खुल रही है…", s_open_m: "आपको Family Management → Library पर ले जा रहा हूँ।",
      s_tab_t: "Library टैब खुल रहा है…", s_tab_m: "पेज लोड होने की प्रतीक्षा है।",
      s_lang_t: "Steam को अंग्रेज़ी में बदला जा रहा है…", s_lang_m: "आपकी सूची भरोसे से पढ़ने के लिए मैं कुछ देर Steam की भाषा अंग्रेज़ी कर दूँगा। काम पूरा होने पर उसे वापस पहले जैसा कर दूँगा।",
      s_nolib_t: "फ़ैमिली लाइब्रेरी नहीं मिली",
      s_nolib_m: "मुझे Library टैब नहीं दिख रहा। क्या आपका खाता किसी फ़ैमिली ग्रुप में है? इसे हाथ से खोलें (Family Management → Library) और «दोबारा कोशिश करें» दबाएँ।",
      s_read_t: "आपके गेम पढ़े जा रहे हैं…", s_read_m: "सूची स्क्रॉल हो रही है। स्क्रीन को न छुएँ।", s_fail_t: "सूची पढ़ी नहीं जा सकी",
      s_load_m: "पूरी सूची लोड हो रही है…", s_scan: "सूची स्कैन हो रही है… {0}", s_scan_of: "सूची स्कैन हो रही है… {1} में से {0}", s_none: "सूची में कोई गेम नहीं मिला।",
      s_done_t: "हो गया: {0} गेम", s_done_m: "{0} में AppID है", s_done_extra: " और {0} में चित्र नहीं है", s_done_note: " (Steam {0} बताता है)",
      s_done_back: "। GeForce NOW पर लौट रहा हूँ…", b_copyjson: "JSON कॉपी करें", b_back_now: "अभी लौटें"
    }
  };
  let lang = (() => { const s = ls.get("sf_lang"); return s && Object.keys(LANGS).includes(s) ? s : "en"; })();
  const t = (k, ...a) => {
    const s = (T[lang] && T[lang][k]) || T.en[k] || k;
    return s.replace(/\{(\d+)\}/g, (m, i) => (a[i] == null ? "" : a[i]));
  };
  const tl = (k) => t(k).split("|");
  const errText = (e) => (e && T.en["e_" + e] ? t("e_" + e) : String(e == null ? "" : e));


  const LIVE_KEY = "sf_live";
  const liveNorm = (t) =>
    String(t).replace(/[™®©]/g, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
  // lo que va cazando el gancho de GraphQL; se guarda para no repetir trabajo
  const live = { map: {}, dirty: false };
  if (IS_GFN) {
    try { live.map = JSON.parse(ls.get(LIVE_KEY)) || {}; } catch (e) { live.map = {}; }
    const harvest = (node, depth) => {
      if (!node || typeof node !== "object" || depth > 12) return;
      if (Array.isArray(node)) { for (const x of node) harvest(x, depth + 1); return; }
      if (typeof node.title === "string" && node.title.length > 1 && (Array.isArray(node.variants) || node.__typename === "App" || node.id || node.appStore)) {
        const vs = Array.isArray(node.variants) ? node.variants : [];
        const stores = [...new Set(vs.map((v) => v && v.appStore).filter(Boolean))];
        const st = vs.map((v) => v && v.gfn && v.gfn.status).find(Boolean) || "";
        const apps = [];
        const pairs = {};
        for (const v of vs) {
          if (!v || !/steam/i.test(v.appStore || "")) continue;
          const m = String(v.storeUrl || "").match(/\/app\/(\d+)/);
          if (m) { apps.push(Number(m[1])); if (v.id) pairs[String(v.id)] = Number(m[1]); }
        }
        const k = liveNorm(node.title);
        if (k) {
          const prev = live.map[k];
          const a = [...new Set([...((prev && prev.a) || []), ...apps])];
          const sv = vs.filter((v) => v && v.id && /steam/i.test(v.appStore || ""));
          const v = [...new Set([...((prev && prev.v) || []), ...sv.map((x) => String(x.id))])];
          const hasLib = sv.some((x) => x.gfn && x.gfn.library);
          const o = hasLib ? sv.some((x) => x.gfn && x.gfn.library && x.gfn.library.selected === true) : !!(prev && prev.o);
          const vp = Object.assign({}, (prev && prev.vp) || {}, pairs);
          const hasVp = Object.keys(vp).length > 0;
          const rec = { t: node.title, id: String(node.id || (prev && prev.id) || ""), s: stores, st, a, v, o, at: prev ? prev.at : Date.now() };
          if (hasVp) rec.vp = vp;
          if (!prev || JSON.stringify(prev.vp || {}) !== JSON.stringify(vp) || prev.st !== rec.st || prev.s.join() !== rec.s.join() || ((prev.a || []).join() !== a.join()) || ((prev.v || []).join() !== v.join()) || !!prev.o !== o) { live.map[k] = rec; live.dirty = true; }
        }
      }
      for (const key in node) harvest(node[key], depth + 1);
    };
    const flush = () => { if (live.dirty) { live.dirty = false; ls.set(LIVE_KEY, JSON.stringify(live.map)); window.dispatchEvent(new Event("sf-live")); } };
    // ojo: esto se serializa y corre dentro de la página, no puede usar nada de afuera
    function pageHook() {
      if (document.documentElement.getAttribute("data-sf-hooked")) return;
      document.documentElement.setAttribute("data-sf-hooked", "1");
      const emit = (u, t) => { try { document.dispatchEvent(new CustomEvent("sf-gql", { detail: JSON.stringify({ u: String(u), t }) })); } catch (e) {} };
      const rx = /gxn\.nvidia\.com\/graphql/;
      const op = XMLHttpRequest.prototype.open, sd = XMLHttpRequest.prototype.send;
      const srh = XMLHttpRequest.prototype.setRequestHeader;
      const tpl = { url: "", h: {}, wc: false };
      const tplm = { url: "", h: {}, wc: false };
      const auth = { h: null, wc: false };
      const mark = (k) => { try { const st = new Set((document.documentElement.getAttribute("data-sf-tpl") || "").split(",").filter(Boolean)); st.add(k); document.documentElement.setAttribute("data-sf-tpl", [...st].join(",")); } catch (e) {} };
      XMLHttpRequest.prototype.open = function (m, u) { this.__sfu = String(u); this.__sfh = {}; return op.apply(this, arguments); };
      XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { (this.__sfh = this.__sfh || {})[k] = v; } catch (e) {} return srh.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function () {
        if (rx.test(this.__sfu || "")) {
          this.addEventListener("load", () => {
            try {
              const t = this.responseType === "json" ? JSON.stringify(this.response) : this.responseText;
              if (this.__sfh && Object.keys(this.__sfh).some((k) => /^authorization$/i.test(k))) { auth.h = Object.assign({}, this.__sfh); auth.wc = !!this.withCredentials; mark("auth"); }
              if (this.status === 200 && /requestType=apps(&|$)/.test(this.__sfu) && /cursor/.test(decodeURIComponent(this.__sfu))) {
                tpl.url = this.__sfu; tpl.h = Object.assign({}, this.__sfh); tpl.wc = !!this.withCredentials; mark("apps");
              }
              if (this.status === 200 && /requestType=appMetaData(&|$)/.test(this.__sfu)) {
                tplm.url = this.__sfu; tplm.h = Object.assign({}, this.__sfh); tplm.wc = !!this.withCredentials; mark("meta");
              }
              emit(this.__sfu, t);
            } catch (e) {}
          });
        }
        return sd.apply(this, arguments);
      };
      let stop = false;
      const prog = (o) => { try { document.dispatchEvent(new CustomEvent("sf-crawl-prog", { detail: JSON.stringify(o) })); } catch (e) {} };
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const mkUrl = (cursor, search) => {
        const u = new URL(tpl.url, location.href);
        let ok = false;
        for (const [k, v] of Array.from(u.searchParams.entries())) {
          let o; try { o = JSON.parse(v); } catch (e) { continue; }
          const tgt = o && typeof o === "object" ? (o.variables && "cursor" in o.variables ? o.variables : ("cursor" in o ? o : null)) : null;
          if (!tgt) continue;
          tgt.cursor = cursor; tgt.searchString = search || ""; tgt.filters = {};
          u.searchParams.set(k, JSON.stringify(o)); ok = true;
        }
        if (!ok) throw new Error("tpl_cursor");
        return u.toString();
      };
      const req = (url, T) => new Promise((res, rej) => {
        T = T || tpl;
        const x = new XMLHttpRequest();
        op.call(x, "GET", url);
        for (const k in T.h) { try { srh.call(x, k, T.h[k]); } catch (e) {} }
        x.withCredentials = T.wc;
        x.onload = () => (x.status === 200 ? res(x.responseText) : rej(new Error("HTTP " + x.status)));
        x.onerror = () => rej(new Error("net"));
        x.timeout = 60000; x.ontimeout = () => rej(new Error("timeout"));
        sd.call(x);
      });
      document.addEventListener("sf-crawl-stop", () => { stop = true; });
      const mkMeta = (ids) => {
        const u = new URL(tplm.url, location.href);
        let ok = false;
        for (const [k, v] of Array.from(u.searchParams.entries())) {
          let o; try { o = JSON.parse(v); } catch (e) { continue; }
          const tgt = o && typeof o === "object" ? (o.variables && "appIds" in o.variables ? o.variables : ("appIds" in o ? o : null)) : null;
          if (!tgt) continue;
          tgt.appIds = ids;
          u.searchParams.set(k, JSON.stringify(o)); ok = true;
        }
        if (!ok) throw new Error("tpl_ids");
        return u.toString();
      };
      document.addEventListener("sf-meta-start", async (ev) => {
        stop = false;
        let ids = [];
        try { ids = JSON.parse(ev.detail); } catch (e) { return; }
        if (!tplm.url) { prog({ err: "no_meta_tpl" }); return; }
        const B = 30, batches = [];
        for (let i = 0; i < ids.length; i += B) batches.push(ids.slice(i, i + B));
        let next = 0, done = 0;
        const worker = async () => {
          while (!stop) {
            const i = next++;
            if (i >= batches.length) return;
            const url = mkMeta(batches[i]);
            prog({ pre: true, kind: "meta", ids: batches[i].slice(0, 3) });
            let t;
            try { t = await req(url, tplm); } catch (e) { await sleep(1500); t = await req(url, tplm); }
            emit(url, t);
            done++;
            prog({ meta: true, n: done, total: batches.length });
            await sleep(250);
          }
        };
        try {
          await Promise.all([worker(), worker(), worker()]);
          prog({ done: true, meta: true, stopped: stop, n: done });
        } catch (e) { stop = true; prog({ err: String(e.message || e), n: done }); }
      });
      document.addEventListener("sf-own", (ev) => {
        let d; try { d = JSON.parse(ev.detail); } catch (e) { return; }
        const res = (o) => prog({ own: Object.assign({ op: d.op, vid: d.vid }, o) });
        const T = auth.h ? auth : (tpl.url ? tpl : tplm);
        if (!T.h || !Object.keys(T.h).some((k) => /^authorization$/i.test(k))) { res({ ok: false, err: "no_creds" }); return; }
        let loc = "es_MX";
        try { const u = new URL((tpl.url || tplm.url), location.href); const v = JSON.parse(u.searchParams.get("variables") || "{}"); if (v && v.locale) loc = v.locale; } catch (e) {}
        const q = d.op === "remove"
          ? "mutation RemoveOwnedVariant($cmsId: String!, $locale: String!) { removeOwnedVariant(language: $locale, variantId: $cmsId) { app { id } } }"
          : "mutation AddOwnedVariant($cmsId: String!, $locale: String!) { addOwnedVariant(language: $locale, variantId: $cmsId) { app { id } } }";
        const x = new XMLHttpRequest();
        op.call(x, "POST", "https://apps.gxn.nvidia.com/graphql");
        for (const k in T.h) { if (/^(content-type|accept|x-request-id|traceparent)$/i.test(k)) continue; try { srh.call(x, k, T.h[k]); } catch (e) {} }
        try { srh.call(x, "Content-Type", "application/json"); srh.call(x, "Accept", "application/json"); srh.call(x, "x-request-id", (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))); } catch (e) {}
        x.withCredentials = T.wc; x.timeout = 30000;
        x.onload = () => {
          let j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
          const err = j && j.errors && j.errors[0] && j.errors[0].message;
          res({ ok: x.status === 200 && !err, status: x.status, err: err || (x.status !== 200 ? "HTTP " + x.status : ""), resp: String(x.responseText).slice(0, 200) });
        };
        x.onerror = () => res({ ok: false, err: "net" });
        x.ontimeout = () => res({ ok: false, err: "timeout" });
        sd.call(x, JSON.stringify({ query: q, variables: { cmsId: String(d.vid), locale: loc } }));
      });
      document.addEventListener("sf-search-start", async (ev) => {
        stop = false;
        let names = [];
        try { names = JSON.parse(ev.detail); } catch (e) { return; }
        if (!tpl.url) { prog({ err: "no_tpl" }); return; }
        let n = 0;
        try {
          for (const q of names) {
            const clean = String(q).replace(/[™®©]/g, "").trim();
            const url = mkUrl("", clean);
            prog({ pre: true, kind: "search", q: clean });
            let t;
            try { t = await req(url); } catch (e) { await sleep(1500); t = await req(url); }
            emit(url, t);
            try {
              const it = (JSON.parse(t).data.apps.items || []).slice(0, 3).map((x) => x.title);
              prog({ hit: { q, t: it } });
            } catch (e) {}
            n++;
            prog({ n, total: names.length, search: true });
            if (stop) { prog({ done: true, stopped: true, search: true, n }); return; }
            await sleep(400);
          }
          prog({ done: true, search: true, n });
        } catch (e) { prog({ err: String(e.message || e), n }); }
      });
      document.addEventListener("sf-crawl-start", async () => {
        stop = false;
        if (!tpl.url) { prog({ err: "no_tpl" }); return; }
        let cursor = "", n = 0, total = 0;
        try {
          for (;;) {
            const url = mkUrl(cursor);
            prog({ pre: true, kind: "crawl", n: n + 1, total });
            let t;
            try { t = await req(url); } catch (e) { await sleep(1500); t = await req(url); }
            emit(url, t);
            const pi = JSON.parse(t).data.apps.pageInfo;
            n++; total = pi.totalCount || total;
            prog({ n, total, pages: total ? Math.ceil(total / 50) : 0 });
            if (stop) { prog({ done: true, stopped: true, n }); return; }
            if (!pi.hasNextPage || !pi.endCursor || pi.endCursor === cursor) break;
            cursor = pi.endCursor;
            await sleep(350);
          }
          prog({ done: true, n });
        } catch (e) { prog({ err: String(e.message || e), n }); }
      });
      const of = window.fetch;
      window.fetch = function (input) {
        const url = typeof input === "string" ? input : input && input.url;
        const pr = of.apply(this, arguments);
        if (rx.test(String(url))) pr.then((r) => r.clone().text().then((t) => emit(url, t)).catch(() => {})).catch(() => {});
        return pr;
      };
    }
    document.addEventListener("sf-gql", (ev) => {
      try {
        const d = JSON.parse(ev.detail);
        const j = JSON.parse(d.t);
        harvest(j, 0); flush();
      } catch (e) {}
    });
    try {
      const sc = document.createElement("script");
      sc.textContent = "(" + pageHook.toString() + ")();";
      (document.head || document.documentElement).appendChild(sc);
      sc.remove();
    } catch (e) {}
    try { if (!document.documentElement.getAttribute("data-sf-hooked")) pageHook(); } catch (e) {}
  }

  if (IS_GFN) {
    const m = location.hash.match(/^#sf=(.+)$/);
    if (m) {
      try {
        const p = normalize(dec(m[1]));
        if (p.games.length) { ls.set(KEY, JSON.stringify(p)); ls.set(JUST, "1"); }
      } catch (e) {}
      cleanUrl();
    }
  }
  if (IS_STEAM) {
    const g = location.hash.match(/^#sf=go(?:\.([a-z]{2}))?$/);
    if (g) {
      if (g[1] && LANGS[g[1]]) { lang = g[1]; ls.set("sf_lang", lang); }
      ls.set(FLAG, JSON.stringify({ t: Date.now() }));
      cleanUrl();
    }
  }

  function addStyle() {
    const el = document.createElement("style");
    el.textContent = `
      .sf-i{width:1.15em;height:1.15em;vertical-align:-.2em;flex:none}
      #sf-btn{display:inline-flex;align-items:center;gap:6px;position:fixed;left:16px;bottom:16px;z-index:2147483646;background:#76b900;color:#000;border:0;border-radius:20px;
        padding:8px 14px;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.5)}
      #sf-panel{position:fixed;left:16px;bottom:60px;z-index:2147483646;width:380px;max-width:calc(100vw - 32px);max-height:75vh;
        display:none;flex-direction:column;background:#16181d;color:#e6e6e6;border:1px solid #333;border-radius:10px;padding:12px;
        font:13px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.6)}
      #sf-panel.open{display:flex}
      #sf-panel h1{font-size:15px;margin:0 0 8px;color:#e6e6e6}
      #sf-panel .sf-row{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
      #sf-panel button{background:#76b900;color:#000;border:0;border-radius:6px;padding:6px 12px;font-weight:600;cursor:pointer}
      #sf-panel input,#sf-panel select,#sf-panel textarea{background:#23262d;color:#e6e6e6;border:1px solid #333;border-radius:6px;padding:5px;font:12px system-ui,sans-serif}
      #sf-panel input{flex:1;min-width:0}
      #sf-panel textarea{width:100%;box-sizing:border-box;height:70px;resize:vertical;margin:6px 0}
      #sf-panel details{margin-bottom:8px;color:#9aa0a6;font-size:12px}
      #sf-status{color:#9aa0a6;font-size:12px}
      #sf-list{list-style:none;margin:0;padding:0;overflow-y:auto}
      #sf-list li{display:flex;justify-content:space-between;gap:8px;padding:5px 2px;border-bottom:1px solid #262a31}
      .sf-tag{font-size:11px;padding:1px 6px;border-radius:8px;background:#2d3340;white-space:nowrap}
      .sf-tag.mine{background:#2f4a14}
      .sf-tag.gfn{background:#2f4a14;color:#bfe27a}
      .sf-tag.warn{background:#5a4514;color:#f0c674}
      .sf-tag.nm{background:#2d3f5a;color:#9cc4f0}
      .sf-tag.no{background:#2d3340;color:#9aa0a6}
      .sf-sub{font-size:11px;color:#9aa0a6}
      .sf-bar{height:6px;background:#2d3340;border-radius:4px;overflow:hidden;margin:4px 0}
      .sf-bar i{display:block;height:100%;width:0;background:#76b900;transition:width .4s}
      #sf-eta{font-size:12px;color:#cfd3d8}
      #sf-act{font-size:12px;color:#9cc4f0;margin-top:2px;word-break:break-word}
      .sf-mini{font-size:11px;padding:2px 8px;margin:4px 6px 0 0;border-radius:8px;border:0;background:#2d3340;color:#e8eaed}
      #sf-list li>div{min-width:0}
      .sf-ov{position:fixed;z-index:2147483647;font:14px system-ui,sans-serif;color:#e6e6e6}
      .sf-modal{inset:0;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:16px}
      .sf-banner{left:0;right:0;bottom:0;display:flex;justify-content:center;padding:12px;pointer-events:none}
      .sf-card{background:#16181d;border:1px solid #333;border-radius:12px;padding:16px;width:100%;max-width:420px;box-sizing:border-box;
        pointer-events:auto;box-shadow:0 8px 32px rgba(0,0,0,.7)}
      .sf-steps{display:flex;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap}
      .sf-dot{width:22px;height:22px;border-radius:50%;background:#2d3340;color:#9aa0a6;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:600}
      .sf-dot.on{background:#76b900;color:#000}
      .sf-dot.done{background:#2f4a14;color:#bfe27a}
      .sf-sl{margin-inline-start:6px;color:#9aa0a6;font-size:12px}
      .sf-t{font-size:17px;margin:0 0 6px;color:#fff}
      .sf-m{white-space:pre-line;margin:0 0 12px;line-height:1.45;color:#c9cdd2}
      .sf-bar{height:6px;background:#2d3340;border-radius:3px;overflow:hidden;margin-bottom:12px}
      .sf-bar i{display:block;height:100%;width:0;background:#76b900;transition:width .3s}
      .sf-btns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
      .sf-btns button{background:#2d3340;color:#e6e6e6;border:0;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
      .sf-btns button.sf-primary{background:#76b900;color:#000}
      #sf-panel .sf-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
      #sf-panel .sf-head h1{margin:0}
      #sf-panel .sf-ico{background:#2d3340;color:#e6e6e6;font-size:16px;padding:2px 8px;line-height:1.4}
      #sf-langs button{background:#2d3340;color:#e6e6e6;font-weight:500;padding:4px 10px}
      #sf-langs button.on{background:#76b900;color:#000}
      #sf-help{flex:none;margin:8px 0 0;max-height:32vh;overflow-y:auto}
      #sf-help summary{cursor:pointer;color:#e6e6e6}
      #sf-help ol{margin:6px 0 0;padding-inline-start:18px;line-height:1.4}
      #sf-help li{margin-bottom:4px}
      #sf-panel .sf-big{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px;font-size:15px;border-radius:10px}
      .sf-two{display:flex;gap:8px;margin-bottom:8px}
      #sf-panel .sf-sec{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:#23262d;color:#e6e6e6;border:1px solid #333;padding:9px 8px;border-radius:10px}
      #sf-panel .sf-sec.on{border-color:#76b900}
      #sf-panel .sf-sec b{color:#9aa0a6;font-weight:500}
      .sf-menu{border:1px solid #333;border-radius:10px;margin-bottom:8px;overflow:hidden;background:#1b1e24}
      #sf-panel .sf-mi{display:flex;align-items:center;gap:8px;width:100%;text-align:start;background:transparent;color:#e6e6e6;border:0;border-bottom:1px solid #262a31;border-radius:0;padding:10px 12px;font-weight:500}
      .sf-menu>.sf-mi:last-child{border-bottom:0}
      .sf-chev{margin-inline-start:auto;display:inline-flex}
      .sf-chev .sf-i{transition:transform .2s}
      .sf-sec.on>.sf-chev .sf-i{transform:rotate(180deg)}
      .sf-mi .sf-chev .sf-i{transform:rotate(-90deg)}
      #sf-panel[dir=rtl] .sf-mi .sf-chev .sf-i{transform:rotate(90deg)}
      .sf-mi.on .sf-chev .sf-i,#sf-panel[dir=rtl] .sf-mi.on .sf-chev .sf-i{transform:rotate(0)}
      #sf-stepsub{background:#14161a;border-bottom:1px solid #262a31}
      #sf-panel #sf-stepsub button{display:block;width:100%;text-align:start;background:transparent;color:#cfd3d8;border:0;border-radius:0;font-weight:500;padding:8px 12px;padding-inline-start:32px}
      #sf-importbox{margin-bottom:8px}
      #sf-panel #sf-addall{width:100%;background:transparent;color:#bfe27a;border:1px solid #76b900;padding:9px;border-radius:10px}
      #sf-libview{flex-direction:column;min-height:0;flex:1 1 auto}
      .sf-hr{display:flex;gap:6px;align-items:center}
      #sf-panel a.sf-ico{display:inline-flex;align-items:center;border-radius:6px;text-decoration:none}
      #sf-panel.lib{height:75vh}
      #sf-panel.lib>:not(#sf-libview){display:none}
      .sf-libhead{display:flex;align-items:center;gap:10px;margin-bottom:10px}
      .sf-libhead h1{margin:0}
      .sf-libhead h1 span{color:#9aa0a6;font-weight:400;margin-inline-start:6px}
      #sf-panel .sf-back{background:transparent;color:#e6e6e6;padding:4px 6px;border-radius:8px}
      .sf-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
      #sf-panel .sf-chip{background:#23262d;color:#e6e6e6;border:1px solid #333;border-radius:16px;padding:5px 11px;font-weight:500}
      #sf-panel .sf-chip b{color:#9aa0a6;font-weight:500;margin-inline-start:4px}
      #sf-panel .sf-chip.on{background:#76b900;color:#000;border-color:#76b900}
      #sf-panel .sf-chip.on b{color:#1d2b00}
      #sf-panel .sf-cancelb{width:100%;display:flex;justify-content:center;align-items:center;gap:6px;background:transparent;color:#ff8a80;border:1px solid #b3261e;padding:9px;border-radius:10px}
      #sf-fabx{display:none;align-items:center;gap:6px;position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483646;background:#b3261e;color:#fff;border:0;border-radius:20px;padding:8px 16px;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.5)}
      #sf-fabx.run{display:inline-flex}
      #sf-panel.open~#sf-fabx{display:none!important}
    `;
    (document.head || document.documentElement).appendChild(el);
  }

  function card(opts) {
    const modal = !opts || opts.modal !== false;
    const wrap = document.createElement("div");
    wrap.className = "sf-ov " + (modal ? "sf-modal" : "sf-banner");
    wrap.dir = lang === "ar" ? "rtl" : "ltr";
    wrap.innerHTML = '<div class="sf-card"><div class="sf-steps"></div><h2 class="sf-t"></h2><p class="sf-m"></p><div class="sf-bar" style="display:none"><i></i></div><div class="sf-btns"></div></div>';
    document.body.appendChild(wrap);
    const q = (s) => wrap.querySelector(s);
    const st = { steps: [], active: 0, title: "", msg: "", progress: null };
    return {
      set(o) {
        Object.assign(st, o);
        q(".sf-steps").innerHTML = !st.steps.length ? "" :
          st.steps.map((l, i) => `<span class="sf-dot ${i < st.active ? "done" : i === st.active ? "on" : ""}">${i < st.active ? ic("ok") : i + 1}</span>`).join("") +
          `<span class="sf-sl">${rich(t("step_of", st.active + 1, st.steps.length, st.steps[st.active] || ""))}</span>`;
        q(".sf-t").innerHTML = rich(st.title);
        q(".sf-m").innerHTML = rich(st.msg);
        const bar = q(".sf-bar");
        if (st.progress == null) bar.style.display = "none";
        else { bar.style.display = ""; bar.firstChild.style.width = Math.round(Math.max(0, Math.min(1, st.progress)) * 100) + "%"; }
        if (o.buttons) {
          const box = q(".sf-btns");
          box.innerHTML = "";
          for (const b of o.buttons) {
            const el = document.createElement("button");
            el.innerHTML = rich(b.label);
            if (b.primary) el.className = "sf-primary";
            el.addEventListener("click", b.fn);
            box.appendChild(el);
          }
        }
      },
      remove() { wrap.remove(); },
    };
  }

  function gfnMain() {
    const CAT_KEY = "sf_catalog";
    const CAT_URL = "https://static.nvidiagrid.net/supported-public-game-list/locales/gfnpc-en-US.json";
    const CAT_TTL = 24 * 3600 * 1000;

    const load = () => {
      try { const p = JSON.parse(ls.get(KEY)); if (p && Array.isArray(p.games)) return p; } catch (e) {}
      return { games: [], scannedAt: 0 };
    };
    let payload = load();
    let catalog = null;
    let byApp = new Map();
    let byName = new Map();

    const norm = (s) =>
      String(s).replace(/[™®©]/g, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

    const HITS_KEY = "sf_hits";
    let hits = {};
    try { hits = JSON.parse(ls.get(HITS_KEY)) || {}; } catch (e) { hits = {}; }
    const mcache = new Map();
    let cands = [];
    const STOP = new Set(["the","a","an","of","and","edition","definitive","remastered","remaster","goty","game","year","deluxe","complete","collection","ultimate","standard","directors","cut","hd","enhanced","anniversary","s"]);
    const isNum = (t) => /^(\d+|ii|iii|iv|vi|vii|viii|ix|x)$/.test(t);
    const toks = (str) => new Set(norm(str).split(" ").filter((t) => t && !STOP.has(t)));
    const sim = (a, b) => {
      if (!a.size || !b.size) return 0;
      const na = [...a].filter(isNum).sort().join(","), nb = [...b].filter(isNum).sort().join(",");
      if (na !== nb) return 0;
      let i = 0;
      for (const t of a) if (b.has(t)) i++;
      return i / (a.size + b.size - i);
    };
    const baseKey = (str) => norm(String(str).split(":")[0]);
    function indexCatalog(cat) {
      byApp = new Map();
      byName = new Map();
      mcache.clear();
      for (const it of cat.items) {
        const appid = it[0];
        const e = { appid, title: it[1], status: it[2], opt: !!it[3] };
        if (appid && !byApp.has(appid)) byApp.set(appid, e);
        const k = norm(it[1]);
        if (k && (!byName.has(k) || (appid && !byName.get(k).appid))) byName.set(k, e);
      }
      for (const k in live.map) {
        const l = live.map[k];
        if (l.s && l.s.length && !l.s.some((x) => /steam/i.test(x))) continue;
        const mergeLive = (ex) => { if (!ex.v) { ex.v = l.v || []; ex.vp = l.vp || {}; ex.o = !!l.o; ex.id = l.id; ex.lst = l.st; ex.a = ex.a || l.a || []; } };
        for (const a of l.a || []) { const ex = byApp.get(a); if (!ex) byApp.set(a, { appid: a, title: l.t, status: l.st, lst: l.st, id: l.id, opt: false, live: true, v: l.v || [], vp: l.vp || {}, o: !!l.o }); else mergeLive(ex); }
        { const ex = byName.get(k); if (!ex) byName.set(k, { appid: 0, title: l.t, status: l.st, lst: l.st, id: l.id, opt: false, live: true, a: l.a || [], v: l.v || [], vp: l.vp || {}, o: !!l.o }); else mergeLive(ex); }
      }
      {
        const tkey = (t) => [...toks(t)].sort().join(" ");
        const liveByTk = new Map();
        for (const k in live.map) {
          const l = live.map[k];
          if (l.s && l.s.length && !l.s.some((x) => /steam/i.test(x))) continue;
          if (!l.v || !l.v.length) continue;
          const key = tkey(l.t);
          if (key && !liveByTk.has(key)) liveByTk.set(key, l);
        }
        const seenE = new Set();
        for (const ex of [...byApp.values(), ...byName.values()]) {
          if (seenE.has(ex)) continue;
          seenE.add(ex);
          if (ex.v) continue;
          const l = liveByTk.get(tkey(ex.title));
          if (l) { ex.v = l.v; ex.vp = l.vp || {}; ex.o = !!l.o; ex.id = l.id; ex.lst = l.st; ex.a = ex.a || l.a || []; ex.viaTk = true; }
        }
      }
      cands = [];
      for (const e of byName.values()) cands.push({ e, tk: toks(e.title), bk: baseKey(e.title) });
    }
    function cachedCatalog() {
      try { const c = JSON.parse(ls.get(CAT_KEY)); if (c && Array.isArray(c.items) && c.items.length) return c; } catch (e) {}
      return null;
    }
    async function fetchCatalog() {
      const r = await fetch(CAT_URL);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      if (!Array.isArray(j) || !j.length) throw new Error(t("empty_cat"));
      const items = j.filter((g) => g && g.title).map((g) => {
        const u = String(g.steamUrl || "");
        const m = u.match(/\/app\/(\d+)/) || u.match(/(\d+)\/?$/);
        return [m ? Number(m[1]) : 0, String(g.title), String(g.status || ""), g.isFullyOptimized ? 1 : 0];
      });
      return { t: Date.now(), items };
    }
    async function ensureCatalog(force) {
      const cached = cachedCatalog();
      if (cached && !force && Date.now() - cached.t < CAT_TTL) { catalog = cached; indexCatalog(cached); return; }
      try {
        catalog = await fetchCatalog();
        ls.set(CAT_KEY, JSON.stringify(catalog));
        indexCatalog(catalog);
      } catch (e) {
        if (cached) { catalog = cached; indexCatalog(cached); } else throw e;
      }
    }

    // appid primero, luego nombre exacto, luego tokens; lo que sobre cae en "no"
    function matchCompute(g) {
      if (g.appid && byApp.has(g.appid)) return { k: "yes", e: byApp.get(g.appid) };
      const e = byName.get(norm(g.name));
      if (e) return { k: "name", e };
      const tk = toks(g.name);
      let best = null;
      for (const c of cands) { if (tk.size && sim(tk, c.tk) >= 0.999) { best = c.e; break; } }
      if (best) {
        const ga = best.a && best.a.length ? best.a : best.appid ? [best.appid] : [];
        if (g.appid && ga.length && !ga.includes(g.appid)) return { k: "no", hint: [t("other_appid", best.title)], auto: true };
        return { k: "maybe", e: best, score: 1 };
      }
      const h = hits[g.name];
      if (h && h.length) {
        const sc = sim(tk, toks(h[0]));
        if (sc >= 0.999) return { k: "maybe", e: { title: h[0], status: "", live: true, via: true }, score: sc };
        return { k: "no", hint: h };
      }
      return { k: "no" };
    }
    const DEC_KEY = "sf_decide";
    let dec = {};
    try { dec = JSON.parse(ls.get(DEC_KEY)) || {}; } catch (e) { dec = {}; }
    const gkey = (g) => (g.appid || 0) + "|" + g.name;
    const matchGame = (g) => {
      const key = gkey(g);
      let m = mcache.get(key);
      if (!m) {
        m = matchCompute(g);
        const d = dec[key];
        if (d && (m.k === "name" || m.k === "maybe")) m = d === "y" ? { k: "yes", e: m.e, dec: "y" } : { k: "no", hint: [m.e.title], dec: "n" };
        mcache.set(key, m);
      }
      return m;
    };
    function counts() {
      const c = { yes: 0, name: 0, maybe: 0, no: 0 };
      for (const g of payload.games) c[matchGame(g).k]++;
      return c;
    }
    const tagHtml = (m) => {
      if (m.k === "yes") {
        const ok = !m.e.status || m.e.status === "AVAILABLE";
        return ok ? '<span class="sf-tag gfn">' + rich(t("f_yes")) + "</span>" : '<span class="sf-tag warn">' + ic("warn") + " " + esc(m.e.status.toLowerCase()) + "</span>";
      }
      if (m.k === "name") return '<span class="sf-tag nm">' + (m.e.live ? rich(t("tg_live")) : rich(t("tg_name"))) + "</span>";
      if (m.k === "maybe") return '<span class="sf-tag nm">' + rich(t("tg_maybe")) + "</span>";
      if (m.k === "no") return '<span class="sf-tag no">' + rich(t("tg_no")) + "</span>";
      return "";
    };

    const btn = document.createElement("button");
    btn.id = "sf-btn";
    btn.innerHTML = rich(t("fab"));
    const panel = document.createElement("div");
    panel.id = "sf-panel";
    panel.innerHTML = `
      <div class="sf-head"><h1 data-i="title"></h1><span class="sf-hr"><a id="sf-gh" class="sf-ico" href="https://github.com/karmadev0/gfn-matcher" target="_blank" rel="noopener noreferrer" title="GitHub">${ic("github")}</a><button id="sf-lang" class="sf-ico">${ic("globe")}</button></span></div>
      <div id="sf-langs" class="sf-row" style="display:none">${Object.keys(LANGS).map((k) => `<button data-lang="${k}">${LANGS[k]}</button>`).join("")}</div>
      <div class="sf-row"><button id="sf-auto" class="sf-big" data-i="b_auto"></button></div>
      <div class="sf-row" id="sf-cancelrow" style="display:none"><button id="sf-cancel" class="sf-cancelb">${ic("no")}<span data-i="b_cancel"></span></button></div>
      <div class="sf-two">
        <button id="sf-libbtn" class="sf-sec">${ic("lib")}<span data-i="b_lib"></span><b id="sf-libn"></b></button>
        <button id="sf-toolsbtn" class="sf-sec">${ic("tool")}<span data-i="b_tools"></span><span class="sf-chev">${ic("chev")}</span></button>
      </div>
      <div id="sf-menu" class="sf-menu" style="display:none">
        <button id="sf-auto2" class="sf-mi">${ic("refresh")}<span data-i="b_auto2"></span></button>
        <button id="sf-stepsbtn" class="sf-mi">${ic("steps")}<span data-i="steps_sum"></span><span class="sf-chev">${ic("chev")}</span></button>
        <div id="sf-stepsub" style="display:none"><button id="sf-update" data-i="b_update"></button><button id="sf-cat" data-i="b_cat"></button><button id="sf-crawl" data-i="b_crawl" data-busy="1"></button><button id="sf-ids" data-i="b_ids" data-busy="1"></button><button id="sf-find" data-i="b_find" data-busy="1"></button></div>
        <button id="sf-verify" class="sf-mi">${ic("shield")}<span data-i="b_verify"></span></button>
        <button id="sf-exp" class="sf-mi">${ic("fexport")}<span data-i="b_exp"></span></button>
        <button id="sf-importbtn" class="sf-mi">${ic("fimport")}<span data-i="import_sum"></span></button>
      </div>
      <div id="sf-importbox" style="display:none">
        <textarea id="sf-in" data-ph="import_ph"></textarea>
        <button id="sf-import" data-i="b_import"></button>
      </div>
      <div class="sf-row"><button id="sf-addall"></button></div>
      <div class="sf-row"><span id="sf-status"></span></div>
      <div id="sf-lib" class="sf-sub" style="margin:4px 0 8px"></div>
      <div id="sf-prog" style="display:none"><div class="sf-bar"><i id="sf-bari"></i></div><div id="sf-eta"></div><div id="sf-act"></div></div>
      <div id="sf-libview" style="display:none">
      <div class="sf-libhead"><button id="sf-back" class="sf-back">${ic("back")}</button><h1><span style="margin:0;color:inherit;font-weight:inherit" data-i="lib_title"></span><span id="sf-libcount"></span></h1></div>
      <div class="sf-row"><input id="sf-q" type="search" data-ph="search_ph"></div>
      <div class="sf-chips">${["all", "yes", "name", "maybe", "no"].map((k) => `<button class="sf-chip" data-f="${k}"></button>`).join("")}</div>
      <select id="sf-gfn" style="display:none">
        <option value="all" data-i="f_all"></option>
        <option value="yes" data-i="f_yes"></option>
        <option value="name" data-i="f_name"></option>
        <option value="maybe" data-i="f_maybe"></option>
        <option value="no" data-i="f_no"></option>
      </select>
      <ul id="sf-list"></ul>
      </div>
      <details id="sf-help"><summary data-i="help_t"></summary>
        <ol><li data-i="h1"></li><li data-i="h2"></li><li data-i="h3"></li><li data-i="h4"></li><li data-i="h5"></li></ol>
        <div class="sf-sub" data-i="h_tip"></div>
      </details>`;
    const fabx = document.createElement("button");
    fabx.id = "sf-fabx";
    document.body.append(btn, panel, fabx);
    const $ = (id) => panel.querySelector("#" + id);

    let stick = { t: "", until: 0 };
    let eligible = [];
    let ambiguous = [];
    const pickVid = (e, appid) => {
      if (!e || !e.v || !e.v.length) return "";
      if (e.vp && Object.keys(e.vp).length) { const hit = Object.keys(e.vp).find((k) => e.vp[k] === appid); return hit || ""; }
      if (e.viaTk) return "";
      return e.v.length === 1 ? e.v[0] : "";
    };
    const batch = { on: false, stop: false };
    let noteCard = null;
    function notice(title, msg, btns, progress) {
      if (!noteCard) noteCard = card({ modal: false });
      noteCard.set({ steps: [], title, msg, progress: progress == null ? null : progress, buttons: btns || [{ label: t("b_close"), primary: true, fn: () => { noteCard.remove(); noteCard = null; } }] });
    }
    function render(msg) {
      const games = Array.isArray(payload.games) ? payload.games : [];
      const q = $("sf-q").value.trim().toLowerCase();
      const f = $("sf-gfn").value;
      const c = { yes: 0, name: 0, maybe: 0, no: 0 };
      const rows = [];
      const elig = [];
      const amb = [];
      for (const g of games) {
        const m = catalog ? matchGame(g) : { k: "?" };
        if (c[m.k] !== undefined) c[m.k]++;
        if (m.k === "yes" && m.e && m.e.v && m.e.v.length && !m.e.o && (!(m.e.lst || m.e.status) || (m.e.lst || m.e.status) === "AVAILABLE")) {
          const pv = pickVid(m.e, g.appid);
          if (pv) elig.push({ g, vid: pv, title: g.name, e: m.e }); else amb.push({ g, e: m.e });
        }
        if ((!q || g.name.toLowerCase().includes(q)) && (f === "all" || f === m.k)) rows.push({ g, m });
      }
      $("sf-list").innerHTML = rows
        .map(({ g, m }) =>
          `<li><div><span>${esc(g.name)}</span>${m.k === "yes" && m.e && m.e.v && m.e.v.length ? (m.e.o ? `<div class="sf-sub">${rich(t("own_in"))}</div>` : pickVid(m.e, g.appid) ? `<button class="sf-mini" data-act="own" data-vid="${esc(pickVid(m.e, g.appid))}">${rich(t("own_add"))}</button>` : `<div class="sf-sub">${rich(t("own_unsure"))}</div>`) : ""}${m.k === "name" || m.k === "maybe" ? `<div class="sf-sub">↳ ${esc(m.e.title)}${m.k === "maybe" && m.e.via ? rich(t("via_search")) : ""}</div><div class="sf-sub">${rich(t("ids_line", g.appid || "?", ((m.e.a && m.e.a.length ? m.e.a : (m.e.appid ? [m.e.appid] : [])).join(", ")) || t("no_appid")))}</div><button class="sf-mini" data-act="y" data-key="${esc(gkey(g))}">${rich(t("b_same"))}</button><button class="sf-mini" data-act="n" data-key="${esc(gkey(g))}">${rich(t("b_other"))}</button>` : m.dec ? `<div class="sf-sub">${esc(m.dec === "y" ? t("dec_same") : t("dec_other"))}</div><button class="sf-mini" data-act="u" data-key="${esc(gkey(g))}">${rich(t("b_undo"))}</button>` : m.k === "no" && m.hint ? `<div class="sf-sub">${rich(t("gfn_suggests", m.hint.join(" · ")))}</div>` : ""}</div>${tagHtml(m)}</li>`)
        .join("");
      eligible = elig; ambiguous = amb;
      { const cur = $("sf-gfn").value, num = { all: games.length, yes: c.yes, name: c.name, maybe: c.maybe, no: c.no };
        panel.querySelectorAll("[data-f]").forEach((b) => { const k = b.dataset.f; b.innerHTML = esc(plain(t("f_" + k))) + " <b>" + num[k] + "</b>"; b.classList.toggle("on", k === cur); });
        const lc = $("sf-libcount"); if (lc) lc.textContent = games.length; }
      { const ln = $("sf-libn"); if (ln) ln.textContent = games.length || ""; }
      { const lb = $("sf-lib"); if (lb) lb.innerHTML = catalog ? rich(libLine(libStats())) : ""; }
      { const ab = $("sf-addall"); if (ab) ab.innerHTML = rich(elig.length ? t("addall_n", elig.length) : t("addall_0")); }
      if (msg) stick = { t: msg, until: Date.now() + 20000 };
      if (msg || Date.now() < stick.until) $("sf-status").innerHTML = rich(msg || stick.t);
      else if (!games.length) $("sf-status").innerHTML = rich(t("st_nodata"));
      else if (!catalog) $("sf-status").innerHTML = rich(t("st_loadcat", games.length));
      else $("sf-status").innerHTML = rich(t("st_summary", rows.length, games.length, c.yes, c.name, c.maybe, c.no));
    }

    function wizard(start) {
      const steps = tl("w_steps");
      const c = card({ modal: true });
      const show = (n) => {
        if (n === 0) {
          c.set({
            steps, active: 0, progress: null,
            title: t("w0_t"),
            msg: t("w0_m"),
            buttons: [{ label: t("b_cancel"), fn: c.remove }, { label: t("b_next"), primary: true, fn: () => show(1) }],
          });
        } else if (n === 1) {
          c.set({
            steps, active: 1, progress: null,
            title: t("w1_t"),
            msg: t("w1_m"),
            buttons: [{ label: t("b_back"), fn: () => show(0) }, { label: t("b_go_steam"), primary: true, fn: () => { location.href = STEAM_LIB + "#sf=go." + lang; } }],
          });
        } else {
          payload = load();
          const n = payload.games.length;
          const done = [
            { label: t("b_close"), fn: c.remove },
            { label: t("b_list"), primary: true, fn: () => { c.remove(); panel.classList.add("open"); showLib(true); } },
          ];
          c.set({
            steps, active: 2, progress: null,
            title: t("w2_t"),
            msg: t("w2_m", n),
            buttons: done,
          });
          render();
          ensureCatalog(false)
            .then(() => {
              render();
              const k = counts();
              c.set({ msg: t("w2_ok", n, k.yes, k.name, k.no) });
            })
            .catch(() => c.set({ msg: t("w2_nocat", n) }));
        }
      };
      show(start || 0);
    }

    const showLib = (on) => { $("sf-libview").style.display = on ? "flex" : "none"; panel.classList.toggle("lib", on); $("sf-libbtn").classList.toggle("on", on); };
    $("sf-back").addEventListener("click", () => showLib(false));
    panel.querySelector(".sf-chips").addEventListener("click", (ev) => { const b = ev.target.closest("[data-f]"); if (!b) return; $("sf-gfn").value = b.dataset.f; render(); });
    const setMenu = (on) => {
      $("sf-menu").style.display = on ? "block" : "none";
      $("sf-toolsbtn").classList.toggle("on", on);
      if (!on) { $("sf-stepsub").style.display = "none"; $("sf-stepsbtn").classList.remove("on"); }
    };
    $("sf-libbtn").addEventListener("click", () => showLib(true));
    $("sf-toolsbtn").addEventListener("click", () => setMenu($("sf-menu").style.display === "none"));
    $("sf-stepsbtn").addEventListener("click", () => {
      const on = $("sf-stepsub").style.display === "none";
      $("sf-stepsub").style.display = on ? "block" : "none";
      $("sf-stepsbtn").classList.toggle("on", on);
    });
    $("sf-importbtn").addEventListener("click", () => { const b = $("sf-importbox"); b.style.display = b.style.display === "none" ? "block" : "none"; });
    $("sf-import").addEventListener("click", () => { $("sf-importbox").style.display = "none"; });
    $("sf-menu").addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b || b.id === "sf-stepsbtn" || b.dataset.busy) return;
      setMenu(false);
    });
    btn.addEventListener("click", () => {
      if (!payload.games.length) runAuto(0, true);
      else panel.classList.toggle("open");
    });
    $("sf-update").addEventListener("click", () => { panel.classList.remove("open"); wizard(0); });
    $("sf-cat").addEventListener("click", async () => {
      render(t("st_cat_dl"));
      try { await ensureCatalog(true); render(); }
      catch (e) { render(t("st_cat_fail", e.message)); }
    });
    $("sf-import").addEventListener("click", () => {
      try {
        const p = normalize(JSON.parse($("sf-in").value));
        if (!p.games.length) throw new Error();
        payload = p;
        ls.set(KEY, JSON.stringify(p));
        $("sf-in").value = "";
        render();
      } catch (e) { render(t("st_bad_json")); }
    });
    $("sf-q").addEventListener("input", () => render());
    $("sf-gfn").addEventListener("change", () => render());
    const P = { on: false, t0: 0, n: 0, total: 0, last: 0, steps: [], act: "", label: "" };
    const fmt = (ms) => { const sec = Math.max(0, Math.round(ms / 1000)), m = Math.floor(sec / 60); return m ? t("fmt_ms", m, sec % 60) : t("fmt_s", sec); };
    function progStart(label) { Object.assign(P, { on: true, t0: Date.now(), last: Date.now(), n: 0, total: 0, steps: [], act: "", label }); $("sf-prog").style.display = "block"; tick(); }
    function progStep(n, total) {
      const now = Date.now();
      if (n > P.n) { P.steps.push((now - P.last) / (n - P.n)); if (P.steps.length > 12) P.steps.shift(); }
      P.n = n; P.total = total || P.total; P.last = now;
    }
    function progEnd() { P.on = false; $("sf-prog").style.display = "none"; }
    function tick() {
      if (!P.on) return;
      const now = Date.now(), el = now - P.t0;
      const avg = P.steps.length ? P.steps.reduce((a, b) => a + b, 0) / P.steps.length : 0;
      const eta = avg && P.total ? avg * (P.total - P.n) : 0;
      $("sf-bari").style.width = (P.total ? Math.min(100, (P.n / P.total) * 100) : 3) + "%";
      $("sf-eta").innerHTML = rich(P.label + (P.total ? " · " + t("of_n", P.n, P.total) : "") + " · " + fmt(el) + (eta ? " · " + t("eta_left", fmt(eta)) : " · " + t("eta_calc")));
      let act = "";
      if (el > 15000) {
        act = "[search] " + (P.act || t("working"));
        if (now - P.last > 30000) act += " · " + t("slow", fmt(now - P.last));
      }
      $("sf-act").innerHTML = rich(act);
      if (auto.on && auto.c) auto.c.set({ progress: P.total ? Math.min(1, P.n / P.total) : null, msg: auto.msg + " — " + $("sf-eta").textContent + (act ? " — " + act : "") });
      setTimeout(tick, 1000);
    }
    const auto = { on: false, stop: false, c: null, msg: "" };
    const idTitle = () => { const m = new Map(); for (const l of Object.values(live.map)) if (l.id) m.set(l.id, l.t); return m; };
    let busy = false;
    let taskResolve = null;
    function task(ev, detail, label) {
      return new Promise((res) => {
        busy = true; taskResolve = res; progStart(label);
        document.dispatchEvent(detail !== undefined ? new CustomEvent(ev, { detail: JSON.stringify(detail) }) : new Event(ev));
      });
    }
    const idle = () => { progEnd(); busy = false; $("sf-crawl").textContent = t("b_crawl"); $("sf-find").innerHTML = rich(t("b_find")); $("sf-ids").textContent = t("b_ids"); };
    document.addEventListener("sf-crawl-prog", (ev) => {
      try {
        const d = JSON.parse(ev.detail);
        if (d.own) return;
        if (d.hit) { hits[d.hit.q] = d.hit.t; return; }
        if (d.pre) {
          if (d.kind === "meta") { const mp = idTitle(); P.act = t("act_meta", d.ids.map((i) => mp.get(i) || "…").join(", ")); }
          else if (d.kind === "search") P.act = t("act_search", d.q);
          else P.act = t("act_page", d.n);
          return;
        }
        if (d.n && (d.pages || d.total)) progStep(d.n, d.pages || d.total);
        if (d.err) { idle(); render(t("crawl_err", errText(d.err))); if (taskResolve) { const r = taskResolve; taskResolve = null; r(d); } return; }
        if (d.done) {
          idle();
          ls.set(HITS_KEY, JSON.stringify(hits));
          if (catalog) indexCatalog(catalog); else mcache.clear();
          if (taskResolve) { const r = taskResolve; taskResolve = null; r(d); }
          render(d.stopped ? t("st_stopped") : d.meta ? t("st_ids_done") : d.search ? t("st_search_done") : t("st_crawl_done"));
          return;
        }
        if (d.meta) { render(t("st_reading_ids", d.n, d.total)); return; }
        if (d.search) { render(t("st_searching", d.n, d.total)); return; }
        if (catalog) indexCatalog(catalog);
        render(d.pages ? t("st_crawling_of", d.n, d.pages) : t("st_crawling", d.n));
      } catch (e) {}
    });
    $("sf-list").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-act]");
      if (!b) return;
      const k = b.getAttribute("data-key"), a = b.getAttribute("data-act");
      if (a === "own") {
        b.disabled = true; b.textContent = t("adding");
        const vid = b.getAttribute("data-vid");
        ownCall("add", vid).then((r) => {
          if (r.ok) { notice(t("added_t"), t("added_m")); }
          else notice(t("add_fail"), String(r.err || t("err_generic")));
          render();
        });
        return;
      }
      if (a === "u") delete dec[k]; else dec[k] = a;
      ls.set(DEC_KEY, JSON.stringify(dec));
      mcache.clear(); render();
    });
    $("sf-crawl").addEventListener("click", () => {
      if (busy) { document.dispatchEvent(new Event("sf-crawl-stop")); return; }
      busy = true; $("sf-crawl").textContent = t("b_stop"); progStart(t("l_crawl"));
      render(t("st_crawl_start"));
      document.dispatchEvent(new Event("sf-crawl-start"));
    });
    $("sf-ids").addEventListener("click", () => {
      if (busy) { document.dispatchEvent(new Event("sf-crawl-stop")); return; }
      const ids = Object.values(live.map).filter((l) => l.id && (!l.s || !l.s.length || l.s.some((x) => /steam/i.test(x))) && !(l.a && l.a.length)).map((l) => l.id);
      if (!ids.length) { render(t("st_all_ids")); return; }
      busy = true; $("sf-ids").textContent = t("b_stop"); progStart(t("l_ids"));
      render(t("st_reading_n", ids.length));
      document.dispatchEvent(new CustomEvent("sf-meta-start", { detail: JSON.stringify(ids) }));
    });
    $("sf-find").addEventListener("click", () => {
      if (busy) { document.dispatchEvent(new Event("sf-crawl-stop")); return; }
      const names = payload.games.filter((g) => matchGame(g).k === "no" || (matchGame(g).k === "maybe" && !hits[g.name])).map((g) => g.name);
      if (!names.length) { render(t("st_nothing_find")); return; }
      busy = true; $("sf-find").textContent = t("b_stop"); progStart(t("l_find"));
      render(t("st_finding", names.length));
      document.dispatchEvent(new CustomEvent("sf-search-start", { detail: JSON.stringify(names) }));
    });
    $("sf-exp").addEventListener("click", () => {
      const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const cl = tl("csv_lab");
      const lab = { yes: cl[0], name: cl[1], maybe: cl[2], no: cl[3] };
      const rows = [tl("csv_head")];
      for (const g of payload.games) {
        const m = catalog ? matchGame(g) : { k: "?" };
        rows.push([g.name, g.appid || "", lab[m.k] || "?", m.e ? m.e.title : (m.hint ? t("csv_sugg") + " " + m.hint.join(" | ") : ""), m.e ? m.e.status : ""]);
      }
      const csv = "\ufeff" + rows.map((r) => r.map(q).join(",")).join("\n");
      try {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        a.download = "steam-familiar-gfn.csv";
        document.body.appendChild(a); a.click(); a.remove();
        render(t("st_csv_ok", rows.length - 1));
      } catch (e) { render(t("st_csv_fail", e.message)); }
    });
    const ownWait = new Map();
    async function ownCall(op, vid) {
      if (!hasTpl("auth")) {
        notice(t("need_creds_t"), t("need_creds_m"));
        const ok = await waitFor(() => hasTpl("auth"), 90000).catch(() => false);
        if (!ok) return { ok: false, err: t("no_creds_err") };
        await wait(500);
      }
      return new Promise((res) => {
        ownWait.set(op + ":" + vid, res);
        document.dispatchEvent(new CustomEvent("sf-own", { detail: JSON.stringify({ op, vid: String(vid) }) }));
        setTimeout(() => { if (ownWait.has(op + ":" + vid)) { ownWait.delete(op + ":" + vid); res({ ok: false, err: t("no_response") }); } }, 35000);
      });
    }
    document.addEventListener("sf-crawl-prog", (ev) => {
      try {
        const d = JSON.parse(ev.detail);
        if (!d.own) return;
        const o = d.own.err ? Object.assign({}, d.own, { err: errText(d.own.err) }) : d.own, key = o.op + ":" + o.vid;
        if (o.ok) {
          for (const l of Object.values(live.map)) if (l.v && l.v.includes(String(o.vid))) l.o = o.op === "add";
          ls.set(LIVE_KEY, JSON.stringify(live.map));
          for (const e of byApp.values()) if (e.v && e.v.includes(String(o.vid))) e.o = o.op === "add";
          for (const e of byName.values()) if (e.v && e.v.includes(String(o.vid))) e.o = o.op === "add";
        }
        const r = ownWait.get(key);
        if (r) { ownWait.delete(key); r(o); }
        if (!batch.on) render();
      } catch (e) {}
    });
    function libStats() {
      const L = { total: payload.games.length, owned: 0, toAdd: 0, amb: 0, unav: 0, review: 0, no: 0, noid: 0 };
      if (!catalog) return L;
      for (const g of payload.games) {
        const m = matchGame(g);
        if (m.k === "yes") {
          const e = m.e;
          if (!e || !e.v || !e.v.length) L.noid++;
          else if (e.o) L.owned++;
          else if ((e.lst || e.status) && (e.lst || e.status) !== "AVAILABLE") L.unav++;
          else if (pickVid(e, g.appid)) L.toAdd++;
          else L.amb++;
        } else if (m.k === "name" || m.k === "maybe") L.review++;
        else L.no++;
      }
      return L;
    }
    const libLine = (L) => t("ll_main", L.owned, L.toAdd) + (L.amb ? t("ll_amb", L.amb) : "") + (L.unav ? t("ll_unav", L.unav) : "") + (L.noid ? t("ll_noid", L.noid) : "") + (L.review ? t("ll_review", L.review) : "") + t("ll_no", L.no);
    const libIds = () => {
      const out = new Set();
      for (const g of payload.games) { const m = catalog ? matchGame(g) : null; if (m && m.k === "yes" && m.e && m.e.v && m.e.v.length) { const id = m.e.id || uuidOf(m.e.v[0]); if (id) out.add(id); } }
      return [...out];
    };
    async function fillMissingIds() {
      if (!catalog || !hasTpl("apps")) return 0;
      const names = [];
      for (const g of payload.games) { const m = matchGame(g); if (m.k === "yes" && m.e && (!m.e.v || !m.e.v.length) && m.e.title) names.push(m.e.title); }
      const uniq = [...new Set(names)];
      if (!uniq.length) return 0;
      const msg = t("fill_m", uniq.length);
      if (auto.on) auto.msg = msg; else notice(t("fill_t"), msg);
      await task("sf-search-start", uniq, t("l_gameids"));
      mcache.clear(); indexCatalog(catalog); render();
      return uniq.length;
    }
    const uuidOf = (vid) => { for (const l of Object.values(live.map)) if (l.v && l.v.includes(String(vid))) return l.id; return ""; };
    async function verifyIds(vids, label) {
      const ids = [...new Set(vids.map(uuidOf).filter(Boolean))];
      if (!ids.length) return false;
      if (!hasTpl("meta")) { notice(label, t("verify_open")); try { await primeTpl(["meta"]); } catch (e) {} }
      if (!hasTpl("meta")) return false;
      notice(label, t("verify_q", ids.length));
      const r = await task("sf-meta-start", ids, label);
      return !r.err;
    }
    async function addAll() {
      if (batch.on) { batch.stop = true; return; }
      notice(t("before_t"), t("before_m"));
      await fillMissingIds();
      const ids0 = libIds();
      if (ids0.length) {
        if (!hasTpl("meta")) { try { await primeTpl(["meta"]); } catch (e) {} }
        let okRead = false;
        if (hasTpl("meta")) { const r0 = await task("sf-meta-start", ids0, t("l_lib")); okRead = !r0.err; await wait(600); render(); }
        if (!okRead && !confirm(t("confirm_reread"))) { notice(t("cancelled_t"), t("cancelled_m")); return; }
      }
      if (ambiguous.length && hasTpl("meta")) {
        const ids = [...new Set(ambiguous.map((x) => x.e.id || uuidOf(x.e.v[0])).filter(Boolean))];
        if (ids.length) { notice(t("res_ed_t"), t("res_ed_m", ids.length)); await task("sf-meta-start", ids, t("l_editions")); await wait(600); render(); }
      }
      const list = eligible.slice();
      const skipped = ambiguous.length;
      if (!list.length) { notice(t("nothing_t"), t("nothing_m")); return; }
      if (!confirm(t("confirm_add", list.length, Math.max(1, Math.ceil(list.length * 1.3 / 60)), skipped ? t("skip_n", skipped) : "", list.slice(0, 5).map((x) => x.title).join(", ")))) return;
      batch.on = true; batch.stop = false;
      panel.classList.remove("open");
      const added = [], failed = [];
      const t0 = Date.now();
      let streak = 0, abort = "";
      for (let i = 0; i < list.length; i++) {
        if (batch.stop) break;
        const it = list[i];
        const el = Date.now() - t0, eta = i ? (el / i) * (list.length - i) : 0;
        notice(t("add_title"), t("of_n", i + 1, list.length) + " · " + it.title + (eta ? " · " + t("eta_left", fmt(eta)) : ""), [{ label: t("b_stop"), fn: () => { batch.stop = true; } }], i / list.length);
        const r = await ownCall("add", it.vid);
        if (r.ok) { added.push(it); streak = 0; }
        else {
          failed.push({ title: it.title, err: r.err || t("err_generic") }); streak++;
          if (r.status === 401 || r.status === 403 || r.status === 429 || streak >= 3) { abort = (r.status === 429 ? t("abort_429") : r.status === 401 || r.status === 403 ? t("abort_auth", r.status) : t("abort_3")) + (r.err || ""); break; }
        }
        await wait(800);
      }
      batch.on = false;
      render();
      const stopped = batch.stop || abort;
      notice(stopped ? t("done_stopped") : t("done_ok"),
        t("done_m1", added.length, list.length) + (failed.length ? " · " + t("failed_n", failed.length) + " (" + failed.slice(0, 3).map((f) => f.title + ": " + f.err).join("; ") + (failed.length > 3 ? "…" : "") + ")" : "") + (abort ? ". " + abort : "") + ". " + t("verify_hint"),
        [
          { label: t("b_close"), fn: () => { noteCard.remove(); noteCard = null; } },
          { label: t("b_undo_batch"), fn: async () => { if (!confirm(t("undo_confirm", added.length))) return; batch.on = true; batch.stop = false; let n = 0; for (const x of added) { if (batch.stop) break; notice(t("undo_t"), t("of_n", ++n, added.length) + " · " + x.title, [{ label: t("b_stop"), fn: () => { batch.stop = true; } }], n / added.length); await ownCall("remove", x.vid); await wait(800); } batch.on = false; render(); notice(t("undo_done_t"), t("undo_done_m", n)); } },
          { label: t("b_verify_gfn"), primary: true, fn: async () => { const ok = await verifyIds(added.map((x) => x.vid), t("l_verify_added")); mcache.clear(); render(); const good = added.filter((x) => { const l = Object.values(live.map).find((q) => q.v && q.v.includes(String(x.vid))); return l && l.o; }).length; notice(ok ? t("ver_done_t") : t("ver_fail_t"), ok ? t("ver_ok_m", good, added.length) + (good < added.length ? " " + t("ver_rest", added.length - good) : " " + t("ver_all")) : t("ver_fail_m")); } },
        ], 1);
    }
    $("sf-addall").addEventListener("click", addAll);
    $("sf-verify").addEventListener("click", async () => {
      const vids = []; for (const g of payload.games) { const m = catalog ? matchGame(g) : null; if (m && m.k === "yes" && m.e && m.e.v && m.e.v.length) vids.push(m.e.v[0]); }
      const ok = await verifyIds(vids, t("l_verify_lib"));
      mcache.clear(); if (catalog) indexCatalog(catalog); render();
      notice(ok ? t("vlib_t") : t("ver_fail_t"), ok ? t("vlib_m") : t("vlib_fail"));
    });
    const hasTpl = (k) => (document.documentElement.getAttribute("data-sf-tpl") || "").split(",").includes(k);
    const pendingMetaIds = () => Object.values(live.map).filter((l) => l.id && (!l.s || !l.s.length || l.s.some((x) => /steam/i.test(x))) && !(l.a && l.a.length)).map((l) => l.id);
    const CRAWL_AT = "sf_crawl_at";
    const ago = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 60 ? t("ago_m", m) : m < 1440 ? t("ago_h", Math.round(m / 60)) : t("ago_d", Math.round(m / 1440)); };
    async function waitFor(fn, ms) {
      const t0 = Date.now();
      while (!fn()) { if (auto.stop) throw new Error("stopped"); if (Date.now() - t0 > ms) return false; await wait(500); }
      return true;
    }
    // GFN solo manda las peticiones que necesito cuando abres algo, así que lo abro yo
    async function primeTpl(wants) {
      if (wants.every(hasTpl)) return true;
      const vis = (e) => e && e.offsetParent !== null;
      const findInput = () => [...document.querySelectorAll("input")].find((e) => vis(e) && (e.type === "search" || e.getAttribute("role") === "searchbox"));
      for (const name of ["Cyberpunk 2077", "Fortnite", "Counter-Strike 2"]) {
        if (auto.stop) throw new Error("stopped");
        let inp = findInput();
        if (!inp) {
          const lupa = [...document.querySelectorAll("button,a,[role=button]")].find((e) => vis(e) && /search|buscar|lupa/i.test((e.getAttribute("aria-label") || "") + e.className + e.id + (e.title || "") + e.innerHTML.slice(0, 300)));
          if (!lupa) continue;
          lupa.click();
          await wait(1200);
          inp = findInput();
        }
        if (!inp) continue;
        inp.focus();
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(inp, name);
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
        if (wants.includes("apps") && !hasTpl("apps")) await waitFor(() => hasTpl("apps"), 9000);
        if (!wants.includes("meta") || hasTpl("meta")) { if (wants.every(hasTpl)) return true; continue; }
        const rx = new RegExp(name.replace(/[^\w\s-]/g, "\\$&"), "i");
        let hit = null;
        for (let i = 0; i < 14 && !hit; i++) {
          await wait(500);
          hit = [...document.querySelectorAll("p,span,div,h2,h3")].find((e) => !e.children.length && rx.test(e.textContent) && vis(e) && !panel.contains(e) && e !== inp);
        }
        if (!hit) continue;
        hit.click();
        if (await waitFor(() => hasTpl("meta"), 10000)) {
          await wait(800);
          try { history.back(); } catch (e) {}
          await wait(1200);
          if (wants.every(hasTpl)) return true;
        }
      }
      return false;
    }
    function stopAuto() { auto.stop = true; document.dispatchEvent(new Event("sf-crawl-stop")); }
    async function runAuto(from, refresh) {
      if (auto.on) return;
      auto.on = true; auto.stop = false;
      panel.classList.remove("open");
      const names = tl("auto_steps");
      const c = card({ modal: false });
      auto.c = c;
      const S = (i, title, msg) => { auto.msg = msg; c.set({ steps: names, active: i, title, msg, progress: null, buttons: [{ label: t("b_stop"), fn: stopAuto }] }); };
      try {
        if (from < 1) {
          if (refresh || !payload.games.length) {
            S(0, t("a_s1_t"), t("a_s1_m"));
            ls.set(AUTO_KEY, String(Date.now()));
            await wait(2500);
            if (auto.stop) throw new Error("stopped");
            location.href = STEAM_LIB + "#sf=go." + lang;
            return;
          }
          S(0, t("a_s1b_t"), t("a_s1b_m", payload.games.length, ago(payload.scannedAt)));
          await wait(1200);
        }
        S(1, t("a_s2_t"), t("a_s2_m"));
        try { await ensureCatalog(false); } catch (e) { S(1, t("a_s2_t"), t("a_s2_fail", e.message)); await wait(1500); }
        indexCatalog(catalog || { items: [] }); render();
        const fresh = Object.keys(live.map).length > 6000 && (() => { const vals = Object.values(live.map); return vals.length && vals.filter((l) => l.v && l.v.length).length / vals.length > 0.9; })() && Date.now() - Number(ls.get(CRAWL_AT) || 0) < 6 * 3600 * 1000;
        if (fresh) {
          S(2, t("a_s3_t"), t("a_s3_reuse", ago(Number(ls.get(CRAWL_AT))), Object.keys(live.map).length));
          await wait(1200);
        } else {
          S(2, t("a_s3_t"), t("a_s3_prime"));
          try { await primeTpl(["apps", "meta"]); } catch (e) { if (e.message === "stopped") throw e; }
          if (!hasTpl("apps")) {
            S(2, t("a_s3_t"), t("a_s3_manual"));
            if (!(await waitFor(() => hasTpl("apps"), 120000))) throw new Error(t("a_s3_nosearch"));
          }
          auto.msg = t("a_s3_dl");
          const r = await task("sf-crawl-start", undefined, t("l_fullcat"));
          if (r.err && Object.keys(live.map).length < 1000) throw new Error(errText(r.err));
          if (!r.err && !r.stopped) ls.set(CRAWL_AT, String(Date.now()));
        }
        if (auto.stop) throw new Error("stopped");
        let ids = pendingMetaIds();
        if (!ids.length) { S(3, t("a_s4_t"), t("a_s4_all")); await wait(1000); }
        else {
          S(3, t("a_s4_t"), t("a_s4_prime"));
          let primed = false;
          try { primed = await primeTpl(["meta"]); } catch (e) { if (e.message === "stopped") throw e; }
          if (!primed) {
            S(3, t("a_s4_t"), t("a_s4_manual"));
          }
          if (!(await waitFor(() => hasTpl("meta"), 180000))) { S(3, t("a_s4_t"), t("a_s4_none")); await wait(2500); }
          else {
            auto.msg = t("a_s4_read", ids.length);
            const r = await task("sf-meta-start", ids, t("a_s4_t"));
            if (r.err) { S(3, t("a_s4_t"), t("a_s4_int", errText(r.err))); await wait(2500); }
          }
        }
        if (auto.stop) throw new Error("stopped");
        mcache.clear(); if (catalog) indexCatalog(catalog); render();
        S(4, t("a_s5_t"), t("a_s5_m"));
        await wait(800);
        const miss = payload.games.filter((g) => matchGame(g).k === "no" && !hits[g.name]).map((g) => g.name);
        if (miss.length && hasTpl("apps")) {
          auto.msg = t("a_s5_ver", miss.length);
          await task("sf-search-start", miss, t("l_checkno"));
          if (hasTpl("meta")) { const more = pendingMetaIds(); if (more.length) { auto.msg = t("a_s5_new", more.length); await task("sf-meta-start", more, t("l_newids")); } }
        }
        await fillMissingIds();
        if (auto.stop) throw new Error("stopped");
        if (hasTpl("meta")) {
          const ids = libIds();
          if (ids.length) { auto.msg = t("a_s5_lib", ids.length); await task("sf-meta-start", ids, t("l_lib")); }
        }
        mcache.clear(); if (catalog) indexCatalog(catalog); render();
        const k = counts();
        const L = libStats();
        const review = k.name + k.maybe;
        const total = payload.games.length;
        c.set({
          steps: names, active: 5, progress: 1,
          title: t("a_done_t"),
          msg: t("a_done_m", total, libLine(L)) + (review ? t("a_done_review") : ""),
          buttons: [
            { label: t("b_close"), fn: () => { c.remove(); } },
            ...(L.toAdd ? [{ label: t("b_add_n", L.toAdd), fn: () => { c.remove(); $("sf-addall").click(); } }] : []),
            { label: t("b_exp"), fn: () => $("sf-exp").click() },
            { label: review ? t("b_review", review) : t("b_list"), primary: true, fn: () => { c.remove(); $("sf-gfn").value = review ? "name" : "all"; panel.classList.add("open"); showLib(true); render(); } },
          ],
        });
      } catch (e) {
        if (e.message === "stopped") c.set({ steps: names, active: 0, title: t("a_stop_t"), msg: t("a_stop_m"), progress: null, buttons: [{ label: t("b_close"), fn: c.remove }] });
        else c.set({ steps: names, active: 0, title: t("a_err_t"), msg: String(e.message || e), progress: null, buttons: [{ label: t("b_close"), fn: c.remove }, { label: t("b_retry"), primary: true, fn: () => { c.remove(); auto.on = false; runAuto(0); } }] });
      } finally {
        auto.on = false; auto.c = null; if (busy) idle();
      }
    }
    const isRunning = () => auto.on || busy || batch.on;
    function cancelAll() {
      ls.del(AUTO_KEY);
      if (auto.on) auto.stop = true;
      if (batch.on) batch.stop = true;
      document.dispatchEvent(new Event("sf-crawl-stop"));
    }
    $("sf-cancel").addEventListener("click", cancelAll);
    fabx.addEventListener("click", cancelAll);
    setInterval(() => { const r = isRunning(); fabx.classList.toggle("run", r); $("sf-cancelrow").style.display = r ? "flex" : "none"; }, 400);
    $("sf-auto").addEventListener("click", () => runAuto(0, false));
    $("sf-auto2").addEventListener("click", () => runAuto(0, true));
    window.addEventListener("sf-live", () => { if (catalog) { indexCatalog(catalog); render(); } });
    function applyLang() {
      btn.innerHTML = rich(t("fab"));
      fabx.innerHTML = ic("no") + " " + esc(t("b_cancel"));
      panel.dir = lang === "ar" ? "rtl" : "ltr";
      panel.querySelectorAll("[data-i]").forEach((el) => { if (busy && el.dataset.busy) return; if (el.tagName === "OPTION") el.textContent = plain(t(el.dataset.i)); else el.innerHTML = rich(t(el.dataset.i)); });
      panel.querySelectorAll("[data-ph]").forEach((el) => { el.placeholder = t(el.dataset.ph); });
      $("sf-lang").title = t("language");
      panel.querySelectorAll("[data-lang]").forEach((el) => el.classList.toggle("on", el.dataset.lang === lang));
      mcache.clear();
      render();
    }
    $("sf-lang").addEventListener("click", () => { const b = $("sf-langs"); b.style.display = b.style.display === "none" ? "flex" : "none"; });
    $("sf-langs").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-lang]");
      if (!b) return;
      lang = b.dataset.lang;
      ls.set("sf_lang", lang);
      $("sf-langs").style.display = "none";
      applyLang();
    });
    applyLang();
    ensureCatalog(false).then(() => render()).catch((e) => render(t("st_cat_fail", e.message)));

    if (ls.get(JUST)) {
      ls.del(JUST);
      { const at = Number(ls.get(AUTO_KEY)) || 0; ls.del(AUTO_KEY); if (at && Date.now() - at < FLOW_TTL) { payload = load(); runAuto(1); } else wizard(2); }
    }
  }

  function steamMain() {
    const steps = tl("steam_steps");
    const appImgs = () =>
      [...document.querySelectorAll("img")]
        .map((img) => ({ img, m: (img.currentSrc || img.src || "").match(/\/apps\/(\d+)\//) }))
        .filter((x) => x.m);
    const isExcludedHead = (e) => /^Excluded Games\s*\d*\s*Titles?$/i.test((e.textContent || "").trim());
    const MORE = /^(Show All|Show More|Mostrar todo|Mostrar más|Ver todo|Ver más)$/i;

    const flagActive = () => {
      try { const f = JSON.parse(ls.get(FLAG)); return !!f && Date.now() - f.t < FLOW_TTL; } catch (e) { return false; }
    };

    async function isLoggedIn() {
      for (let i = 0; i < 20; i++) {
        const el = document.getElementById("application_config");
        if (el && el.dataset.userinfo) {
          try { return !!JSON.parse(el.dataset.userinfo).logged_in; } catch (e) {}
        }
        if (window.g_steamID) return true;
        await wait(400);
      }
      return false;
    }

    async function ensureLibrary() {
      const hasLib = () => /Included Games/i.test(document.body.innerText || "");
      for (let round = 0; round < 2; round++) {
        for (let i = 0; i < 24; i++) { if (hasLib()) return true; await wait(500); }
        const tab = [...document.querySelectorAll("div,a,button,span")].find(
          (e) => e.children.length === 0 && e.textContent.trim() === "Library" && e.offsetParent !== null
        );
        if (tab) tab.click();
      }
      return hasLib();
    }

    async function waitStable(max = 40) {
      let last = -1, same = 0;
      for (let i = 0; i < max; i++) {
        await wait(500);
        const c = appImgs().length;
        if (c === last) { if (++same >= 3) return; } else { same = 0; last = c; }
      }
    }

    async function scan(report) {
      const text = document.body.innerText || "";
      const expMatch = text.match(/Included Games\s*(\d+)\s*Titles?/i);
      const expected = expMatch ? Number(expMatch[1]) : null;

      for (let round = 0; round < 8; round++) {
        const btns = [...document.querySelectorAll("button")].filter((b) => MORE.test(b.textContent.trim()) && !b.disabled);
        if (!btns.length) break;
        report(t("s_load_m"), 0);
        const all = btns.filter((b) => /all|todo/i.test(b.textContent));
        (all.length ? all : btns).forEach((b) => b.click());
        await waitStable();
      }

      const seen = new Map();
      const dupMax = new Map();
      let head = null;
      const collect = () => {
        if (!head || !head.isConnected) {
          head = null;
          for (const e of document.querySelectorAll("div,h1,h2,h3,span")) {
            if (isExcludedHead(e) && ![...e.children].some(isExcludedHead)) { head = e; break; }
          }
        }
        const isIncluded = (el) => !head || !!(head.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
        const snap = new Map();
        for (const { img, m } of appImgs()) {
          if (!isIncluded(img)) continue;
          const appid = Number(m[1]);
          if (!seen.has(appid)) seen.set(appid, { appid, name: (img.alt || "").trim() || "App " + appid, mine: null });
          const tile = img.closest(".Panel.Focusable");
          if (tile) { if (!snap.has(appid)) snap.set(appid, new Set()); snap.get(appid).add(tile); }
        }
        for (const [id, set] of snap) if (set.size > (dupMax.get(id) || 1)) dupMax.set(id, set.size);
        const f0 = appImgs()[0];
        if (f0) {
          let L = f0.img;
          while (L.parentElement && L.querySelectorAll("img").length < 20) L = L.parentElement;
          for (const t of L.querySelectorAll(".Panel.Focusable")) {
            const imgs = t.querySelectorAll("img");
            if (imgs.length !== 1) continue;
            const im = imgs[0];
            if (/\/apps\/\d+\//.test(im.currentSrc || im.src || "")) continue;
            if (!isIncluded(t)) continue;
            const name = (t.getAttribute("aria-label") || (im.alt || "").trim() || t.innerText || "").trim().replace(/\s+/g, " ");
            if (!name || name.length > 100 || /^\d+$/.test(name)) continue;
            const idm = t.outerHTML.match(/\/apps\/(\d+)\//);
            if (idm) {
              const id = Number(idm[1]);
              if (!seen.has(id)) seen.set(id, { appid: id, name, mine: null });
              continue;
            }
            const key = "n:" + name;
            if (!seen.has(key)) seen.set(key, { appid: null, name, mine: null, noimg: true });
          }
        }
      };
      const withId = () => [...seen.values()].filter((g) => g.appid).length;

      // la lista de Steam está virtualizada, hay que bajar poco a poco para que dibuje todo
      const first = appImgs()[0];
      let scroller = document.scrollingElement || document.documentElement;
      for (let el = first && first.img.parentElement; el && el !== document.body; el = el.parentElement) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 10) { scroller = el; break; }
      }
      const isRoot = scroller === document.scrollingElement || scroller === document.documentElement || scroller === document.body;
      const viewH = () => (isRoot ? window.innerHeight : scroller.clientHeight);
      scroller.scrollTop = 0;
      await wait(700);
      let stuck = 0;
      for (let i = 0; i < 900; i++) {
        collect();
        report(expected ? t("s_scan_of", withId(), expected) : t("s_scan", withId()), expected ? withId() / expected : 0);
        const before = scroller.scrollTop;
        scroller.scrollTop = before + viewH() * 0.5;
        await wait(350);
        if (scroller.scrollTop === before) { if (++stuck >= 3) break; await wait(400); } else stuck = 0;
      }
      await wait(500);
      collect();
      scroller.scrollTop = 0;

      const idNames = new Set([...seen.values()].filter((g) => g.appid).map((g) => g.name));
      const games = [...seen.values()]
        .filter((g) => g.appid || !idNames.has(g.name))
        .sort((a, b) => a.name.localeCompare(b.name));
      let dups = 0;
      for (const c of dupMax.values()) dups += c - 1;
      if (!games.length) throw new Error(t("s_none"));
      return { v: 1, scannedAt: Date.now(), expected, dups, games };
    }

    // la lectura se hace siempre sobre la página en inglés; si Steam está en otro idioma se cambia un momento y se restaura
    const steamLang = () => {
      try {
        const el = document.getElementById("application_config");
        const c = el && JSON.parse(el.dataset.config || "{}");
        if (c && c.LANGUAGE) return String(c.LANGUAGE);
      } catch (e) {}
      const m = document.cookie.match(/(?:^|;\s*)Steam_Language=([^;]+)/);
      return m ? decodeURIComponent(m[1]) : String(window.g_strLanguage || "english");
    };
    const readFlag = () => { try { return JSON.parse(ls.get(FLAG)) || {}; } catch (e) { return {}; } };
    const forceEnglish = (orig) => {
      const f = readFlag();
      f.forced = true; f.orig = f.orig || orig || "english"; f.t = f.t || Date.now();
      ls.set(FLAG, JSON.stringify(f));
      location.href = STEAM_LIB + "&l=english";
    };
    const restoreLang = async () => {
      const f = readFlag();
      if (!f.forced || !f.orig || f.orig === "english") return;
      try { await fetch("https://store.steampowered.com/?l=" + encodeURIComponent(f.orig), { credentials: "include" }); } catch (e) {}
    };

    let running = false;
    async function runFlow() {
      if (running) return;
      running = true;
      const onLogin = location.pathname.startsWith("/login");
      const ui = card({ modal: !onLogin });
      let aborted = false;
      const cancel = () => { aborted = true; restoreLang(); ls.del(FLAG); ui.remove(); running = false; };
      const cancelBtn = { label: t("b_cancel"), fn: cancel };

      if (onLogin) {
        ui.set({
          steps, active: 0, progress: null,
          title: t("s_login_t"),
          msg: t("s_login_m"),
          buttons: [cancelBtn],
        });
        return;
      }

      ui.set({ steps, active: 0, progress: null, title: t("s_check_t"), msg: t("s_check_m"), buttons: [cancelBtn] });
      if (!(await isLoggedIn())) {
        ui.set({
          steps, active: 0, progress: null,
          title: t("s_need_t"),
          msg: t("s_need_m"),
          buttons: [cancelBtn, { label: t("b_login"), primary: true, fn: () => { location.href = STEAM_LOGIN; } }],
        });
        return;
      }

      const cur = steamLang();
      const needEn = !readFlag().forced && !/^english$/i.test(cur);
      if (!location.pathname.startsWith("/account/familymanagement")) {
        if (needEn) {
          ui.set({ steps, active: 1, progress: null, title: t("s_lang_t"), msg: t("s_lang_m"), buttons: [cancelBtn] });
          await wait(1500);
          forceEnglish(cur);
          return;
        }
        ui.set({ steps, active: 1, progress: null, title: t("s_open_t"), msg: t("s_open_m"), buttons: [cancelBtn] });
        await wait(600);
        location.href = STEAM_LIB;
        return;
      }
      if (needEn) {
        ui.set({ steps, active: 1, progress: null, title: t("s_lang_t"), msg: t("s_lang_m"), buttons: [cancelBtn] });
        await wait(1500);
        forceEnglish(cur);
        return;
      }

      ui.set({ steps, active: 1, progress: null, title: t("s_tab_t"), msg: t("s_tab_m"), buttons: [cancelBtn] });
      if (!(await ensureLibrary())) {
        // si no se pudo detectar el idioma, un último intento en inglés antes de rendirse
        if (!readFlag().forced) { forceEnglish(cur); return; }
        ui.set({
          steps, active: 1, progress: null,
          title: t("s_nolib_t"),
          msg: t("s_nolib_m"),
          buttons: [cancelBtn, { label: t("b_retry"), primary: true, fn: () => location.reload() }],
        });
        return;
      }

      ui.set({ steps, active: 2, progress: 0, title: t("s_read_t"), msg: t("s_read_m"), buttons: [cancelBtn] });
      let result;
      try {
        result = await scan((msg, frac) => { if (aborted) throw new Error("cancelled"); ui.set({ msg, progress: frac }); });
      } catch (e) {
        if (aborted) return;
        ui.set({
          steps, active: 2, progress: null,
          title: t("s_fail_t"),
          msg: e.message,
          buttons: [cancelBtn, { label: t("b_retry"), primary: true, fn: () => location.reload() }],
        });
        return;
      }

      if (aborted) return;
      await restoreLang();
      ls.del(FLAG);
      const goBack = () => { location.href = GFN_URL + "#sf=" + enc(result); };
      const ids = result.games.filter((g) => g.appid).length;
      const extra = result.games.length - ids;
      const note = result.expected && result.games.length + result.dups !== result.expected ? t("s_done_note", result.expected) : "";
      ui.set({
        steps, active: 3, progress: 1,
        title: t("s_done_t", result.games.length),
        msg: t("s_done_m", ids) + (extra ? t("s_done_extra", extra) : "") + note + t("s_done_back"),
        buttons: [
          { label: t("b_copyjson"), fn: async () => { try { await navigator.clipboard.writeText(JSON.stringify(result)); } catch (e) {} } },
          { label: t("b_back_now"), primary: true, fn: goBack },
        ],
      });
      setTimeout(goBack, 3000);
    }

    const btn = document.createElement("button");
    btn.id = "sf-btn";
    btn.innerHTML = rich(t("fab"));
    document.body.appendChild(btn);
    btn.addEventListener("click", () => { ls.set(FLAG, JSON.stringify({ t: Date.now() })); runFlow(); });

    if (flagActive()) runFlow();
  }

  onReady(() => {
    addStyle();
    if (IS_GFN) gfnMain();
    else if (IS_STEAM) steamMain();
  });
})();
