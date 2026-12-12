(function () {
  "use strict";

  const STORAGE_KEY = "tu_dien_tieng_viet_lop_5_v1";

  const DICTIONARY = Array.isArray(window.DICTIONARY_DATA) ? window.DICTIONARY_DATA : [];
  const GRAMMAR = Array.isArray(window.GRAMMAR_DATA) ? window.GRAMMAR_DATA : [];
  const QUIZZES = Array.isArray(window.QUIZ_DATA) ? window.QUIZ_DATA : [];

  const LETTERS = ["Tất cả", "A", "B", "C", "D", "Đ", "E", "G", "H", "I", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "X", "Y"];

  const QUIZ_TOPICS = [
    {
      id: "dong-trai-nghia",
      title: "Từ đồng nghĩa & Trái nghĩa",
      desc: "Phân biệt sắc thái từ đồng nghĩa, tìm cặp từ trái nghĩa trong ngữ cảnh và tục ngữ."
    },
    {
      id: "dong-am-nhieu-nghia",
      title: "Từ đồng âm & Từ nhiều nghĩa",
      desc: "Nhận biết nghĩa gốc, nghĩa chuyển và phân biệt với hiện tượng từ đồng âm."
    },
    {
      id: "tu-loai",
      title: "Từ loại Tiếng Việt",
      desc: "Danh từ, động từ, tính từ, đại từ thay thế và các cặp quan hệ từ lớp 5."
    },
    {
      id: "cau-tao-tu",
      title: "Cấu tạo từ (Đơn, Ghép, Láy)",
      desc: "Phân biệt từ ghép tổng hợp/phân loại, từ láy toàn bộ/bộ phận và tránh bẫy từ ghép trùng âm."
    },
    {
      id: "cau-va-dau-cau",
      title: "Câu ghép, Liên kết & Dấu câu",
      desc: "Xác định câu đơn, câu ghép, phép liên kết câu và công dụng các dấu câu."
    },
    {
      id: "thanh-ngu-tu-tu",
      title: "Thành ngữ & Biện pháp tu từ",
      desc: "Hiểu nghĩa thành ngữ, tục ngữ lớp 5 và nhận diện so sánh, nhân hóa, điệp ngữ."
    }
  ];

  // ================= STATE =================
  const state = {
    activeTab: "dictionary",
    searchQuery: "",
    selectedCategory: "Tất cả",
    selectedWordType: "Tất cả",
    selectedLetter: "Tất cả",
    selectedWordId: DICTIONARY[0] ? DICTIONARY[0].id : null,
    mobileDetailOpen: false,

    selectedGrammarId: GRAMMAR[0] ? GRAMMAR[0].id : null,

    quizMode: "practice", // practice | exam
    quizShowTimer: true,
    quizLength: 10,
    activeQuiz: null,
    quizTimerId: null,

    confirmResetProgress: false,

    progress: loadProgress()
  };

  const DAILY_STAR_GOAL = 20;

  const RANKS = [
    { min: 0, title: "Mầm Non Chăm Chỉ" },
    { min: 30, title: "Học Trò Ham Học" },
    { min: 80, title: "Chiến Binh Ngữ Pháp" },
    { min: 150, title: "Hiệp Sĩ Từ Vựng" },
    { min: 250, title: "Trạng Nguyên Nhí" },
    { min: 400, title: "Đại Sứ Tiếng Việt Lớp 5" }
  ];

  // ================= HELPERS =================
  function getTodayKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getTodayKey(d);
  }

  function loadProgress() {
    const fallback = {
      bookmarks: [],
      viewedIds: [],
      history: [],
      stars: 0,
      completedGrammarIds: [],
      todayDate: "",
      todayStars: 0,
      streakDays: 0,
      lastStudyDate: "",
      dailyBonusDate: ""
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        viewedIds: Array.isArray(parsed.viewedIds) ? parsed.viewedIds : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        stars: Number.isFinite(Number(parsed.stars)) ? Number(parsed.stars) : 0,
        completedGrammarIds: Array.isArray(parsed.completedGrammarIds) ? parsed.completedGrammarIds : [],
        todayDate: typeof parsed.todayDate === "string" ? parsed.todayDate : "",
        todayStars: Number.isFinite(Number(parsed.todayStars)) ? Number(parsed.todayStars) : 0,
        streakDays: Number.isFinite(Number(parsed.streakDays)) ? Number(parsed.streakDays) : 0,
        lastStudyDate: typeof parsed.lastStudyDate === "string" ? parsed.lastStudyDate : "",
        dailyBonusDate: typeof parsed.dailyBonusDate === "string" ? parsed.dailyBonusDate : ""
      };
    } catch {
      return fallback;
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore quota errors cleanly
    }
    updateNotebookBadge();
    renderHeaderStars(false);
  }

  function getRankInfo(stars) {
    let current = RANKS[0];
    let next = null;
    for (let i = 0; i < RANKS.length; i++) {
      if (stars >= RANKS[i].min) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pctToNext = next
      ? Math.min(100, Math.round(((stars - current.min) / (next.min - current.min)) * 100))
      : 100;
    return { current, next, pctToNext };
  }

  function getTodayStarsCount() {
    return state.progress.todayDate === getTodayKey() ? state.progress.todayStars : 0;
  }

  function renderHeaderStars(animate) {
    const countEl = document.getElementById("header-star-count");
    const rankEl = document.getElementById("header-rank-name");
    const pillEl = document.getElementById("header-star-pill");
    const rankInfo = getRankInfo(state.progress.stars);

    if (countEl) {
      countEl.textContent = `${state.progress.stars} sao`;
    }
    if (rankEl) {
      rankEl.textContent = rankInfo.current.title;
    }
    if (pillEl && animate) {
      pillEl.classList.remove("is-popping");
      void pillEl.offsetWidth;
      pillEl.classList.add("is-popping");
    }
  }

  function awardStars(amount, reason, options) {
    const opts = options || {};
    if (!Number.isFinite(amount) || amount <= 0) {
      return { baseAdded: 0, dailyBonusAdded: 0, totalAdded: 0 };
    }

    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    if (state.progress.todayDate !== today) {
      state.progress.todayDate = today;
      state.progress.todayStars = 0;
    }

    if (state.progress.lastStudyDate !== today) {
      if (state.progress.lastStudyDate === yesterday) {
        state.progress.streakDays = Math.max(1, state.progress.streakDays + 1);
      } else {
        state.progress.streakDays = 1;
      }
      state.progress.lastStudyDate = today;
    }

    let dailyBonusAdded = 0;
    if (state.progress.dailyBonusDate !== today) {
      state.progress.dailyBonusDate = today;
      dailyBonusAdded = 5;
    }

    const totalAdded = amount + dailyBonusAdded;
    state.progress.stars += totalAdded;
    state.progress.todayStars += totalAdded;

    saveProgress();
    renderHeaderStars(true);

    if (!opts.silentToast) {
      if (dailyBonusAdded > 0) {
        showToast(`+${amount} sao (${reason}) & +${dailyBonusAdded} sao chuyên cần hôm nay!`);
      } else {
        showToast(`+${amount} sao thưởng: ${reason}`);
      }
    }

    return { baseAdded: amount, dailyBonusAdded, totalAdded };
  }

  function getBadgesStatus() {
    const p = state.progress;
    const hasPerfect10 = p.history.some((h) => Number(h.score10) === 10);
    return [
      {
        id: "explorer",
        title: "Người Khám Phá",
        desc: "Xem ít nhất 10 mục từ trong Từ điển.",
        unlocked: p.viewedIds.length >= 10,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>'
      },
      {
        id: "collector",
        title: "Nhà Sưu Tầm",
        desc: "Lưu ít nhất 5 từ vào Sổ tay học tập.",
        unlocked: p.bookmarks.length >= 5,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>'
      },
      {
        id: "grammar-pro",
        title: "Chuyên Gia Ngữ Pháp",
        desc: "Hoàn thành ít nhất 3 chuyên đề Ngữ pháp.",
        unlocked: p.completedGrammarIds.length >= 3,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>'
      },
      {
        id: "star-50",
        title: "Sao Chăm Chỉ",
        desc: "Tích lũy được từ 50 sao thưởng trở lên.",
        unlocked: p.stars >= 50,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
      },
      {
        id: "perfect-10",
        title: "Điểm 10 Tròn Trĩnh",
        desc: "Đạt 10/10 điểm trong một bài trắc nghiệm.",
        unlocked: hasPerfect10,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>'
      },
      {
        id: "persistent",
        title: "Học Trò Bền Bỉ",
        desc: "Làm xong 5 bài trắc nghiệm hoặc học 3 ngày liên tiếp.",
        unlocked: p.history.length >= 5 || p.streakDays >= 3,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
      }
    ];
  }

  function stripVietnamese(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .trim();
  }

  function getFirstLetterUpper(word) {
    const clean = String(word || "").trim();
    if (!clean) return "";
    const ch = clean.charAt(0).toUpperCase();
    if (ch === "Đ") return "Đ";
    const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return base;
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightWordInExample(sentence, word) {
    const safeSentence = escapeHtml(sentence);
    const cleanWord = String(word || "").trim();
    if (!cleanWord || cleanWord.split(" ").length > 4) {
      return safeSentence;
    }
    const regex = new RegExp(`(${escapeRegex(escapeHtml(cleanWord))})`, "gi");
    return safeSentence.replace(regex, '<mark class="example-highlight">$1</mark>');
  }

  function shuffleArray(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function showToast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    region.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 2600);
  }

  function findDictionaryEntryByWordOrId(target) {
    const byId = DICTIONARY.find((d) => d.id === target);
    if (byId) return byId;
    const exact = String(target || "").toLowerCase().trim();
    const byExact = DICTIONARY.find((d) => d.word.toLowerCase().trim() === exact);
    if (byExact) return byExact;
    const norm = stripVietnamese(target);
    return DICTIONARY.find((d) => stripVietnamese(d.word) === norm) || null;
  }

  function getWordOfTheDay() {
    if (!DICTIONARY.length) return null;
    const now = new Date();
    const daySeed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
    return DICTIONARY[daySeed % DICTIONARY.length];
  }

  function recordWordView(id, award) {
    if (!id) return;
    if (!state.progress.viewedIds.includes(id)) {
      state.progress.viewedIds.push(id);
      if (award) {
        awardStars(1, "khám phá từ mới", { silentToast: false });
      } else {
        saveProgress();
      }
    }
  }

  function updateNotebookBadge() {
    const badge = document.getElementById("notebook-count-badge");
    if (badge) {
      badge.textContent = String(state.progress.bookmarks.length);
    }
  }

  // ================= TAB SWITCHING =================
  function switchTab(tabName) {
    state.activeTab = tabName;
    const tabs = document.querySelectorAll(".nav-tab");
    const panels = document.querySelectorAll(".tab-panel");

    tabs.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    panels.forEach((panel) => {
      const active = panel.id === `panel-${tabName}`;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });

    if (tabName === "grammar") {
      renderGrammar();
    } else if (tabName === "quiz") {
      renderQuizSection();
    } else if (tabName === "notebook") {
      renderNotebook();
    } else {
      renderDictionaryDetail();
    }
  }

  // ================= DICTIONARY TAB =================
  function getFilteredDictionary() {
    const normQuery = stripVietnamese(state.searchQuery);

    return DICTIONARY.filter((item) => {
      if (state.selectedCategory !== "Tất cả" && item.category !== state.selectedCategory) {
        return false;
      }
      if (state.selectedWordType !== "Tất cả" && item.wordType !== state.selectedWordType) {
        return false;
      }
      if (state.selectedLetter !== "Tất cả") {
        if (getFirstLetterUpper(item.word) !== state.selectedLetter) {
          return false;
        }
      }
      if (normQuery) {
        const haystack = [
          item.word,
          item.meaning,
          item.grammarNote,
          ...(item.synonyms || []),
          ...(item.antonyms || []),
          ...(item.related || []),
          ...(item.extraMeanings || []).map((m) => m.text)
        ]
          .map(stripVietnamese)
          .join(" ");
        return haystack.includes(normQuery);
      }
      return true;
    });
  }

  function renderWordOfTheDay() {
    const banner = document.getElementById("word-of-day-banner");
    const wotd = getWordOfTheDay();
    if (!banner || !wotd) return;

    banner.innerHTML = `
      <div class="wotd-left">
        <span class="wotd-kicker">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
          Từ vựng nổi bật hôm nay • ${escapeHtml(wotd.wordType)}
        </span>
        <h2 class="wotd-title">${escapeHtml(wotd.word)}</h2>
        <p class="wotd-meaning">${escapeHtml(wotd.meaning)}</p>
      </div>
      <button type="button" class="btn btn-secondary" id="wotd-open-btn">
        Xem chi tiết
      </button>
    `;

    const btn = document.getElementById("wotd-open-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        openWordInDictionary(wotd.id);
      });
    }
  }

  function renderDictionaryFilters() {
    const categories = ["Tất cả", ...Array.from(new Set(DICTIONARY.map((d) => d.category)))];
    const wordTypes = ["Tất cả", ...Array.from(new Set(DICTIONARY.map((d) => d.wordType)))];

    const catBox = document.getElementById("category-pills");
    const typeBox = document.getElementById("wordtype-pills");
    const alphaBox = document.getElementById("alphabet-bar");

    if (catBox) {
      catBox.innerHTML = categories
        .map(
          (cat) => `
          <button type="button" class="filter-pill ${state.selectedCategory === cat ? "is-active" : ""}" data-cat="${escapeHtml(cat)}">
            ${escapeHtml(cat)}
          </button>`
        )
        .join("");

      catBox.querySelectorAll(".filter-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedCategory = btn.dataset.cat;
          renderDictionaryAll();
        });
      });
    }

    if (typeBox) {
      typeBox.innerHTML = wordTypes
        .map(
          (wt) => `
          <button type="button" class="filter-pill ${state.selectedWordType === wt ? "is-active" : ""}" data-wt="${escapeHtml(wt)}">
            ${escapeHtml(wt)}
          </button>`
        )
        .join("");

      typeBox.querySelectorAll(".filter-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedWordType = btn.dataset.wt;
          renderDictionaryAll();
        });
      });
    }

    if (alphaBox) {
      alphaBox.innerHTML = LETTERS.map(
        (ltr) => `
          <button type="button" class="alpha-btn ${state.selectedLetter === ltr ? "is-active" : ""}" data-ltr="${escapeHtml(ltr)}">
            ${escapeHtml(ltr)}
          </button>`
      ).join("");

      alphaBox.querySelectorAll(".alpha-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedLetter = btn.dataset.ltr;
          renderDictionaryAll();
        });
      });
    }
  }

  function renderDictionaryList(filtered) {
    const listEl = document.getElementById("dict-word-list");
    const countEl = document.getElementById("dict-result-count");
    const resetBtn = document.getElementById("reset-filters-btn");

    const hasFilters =
      state.searchQuery.trim() !== "" ||
      state.selectedCategory !== "Tất cả" ||
      state.selectedWordType !== "Tất cả" ||
      state.selectedLetter !== "Tất cả";

    if (resetBtn) {
      resetBtn.classList.toggle("is-hidden", !hasFilters);
    }

    if (countEl) {
      countEl.textContent = `${filtered.length} / ${DICTIONARY.length} mục từ`;
    }

    if (!listEl) return;

    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>Không tìm thấy từ phù hợp với bộ lọc hiện tại.</p>
          <button type="button" class="btn btn-soft" id="empty-reset-btn">Hiện tất cả từ</button>
        </div>
      `;
      const btn = document.getElementById("empty-reset-btn");
      if (btn) btn.addEventListener("click", resetDictionaryFilters);
      return;
    }

    if (!filtered.some((d) => d.id === state.selectedWordId)) {
      state.selectedWordId = filtered[0].id;
    }

    listEl.innerHTML = filtered
      .map((item) => {
        const selected = item.id === state.selectedWordId;
        const saved = state.progress.bookmarks.includes(item.id);
        return `
          <button
            type="button"
            class="word-list-item ${selected ? "is-selected" : ""}"
            data-word-id="${escapeHtml(item.id)}"
            role="option"
            aria-selected="${selected ? "true" : "false"}"
          >
            <div class="word-list-top">
              <span class="word-list-name">${escapeHtml(item.word)}</span>
              <span class="badge badge-type">${escapeHtml(item.wordType)}</span>
            </div>
            <div class="word-list-snippet">
              ${saved ? "★ " : ""}${escapeHtml(item.meaning)}
            </div>
          </button>
        `;
      })
      .join("");

    listEl.querySelectorAll(".word-list-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedWordId = btn.dataset.wordId;
        state.mobileDetailOpen = true;
        recordWordView(state.selectedWordId, true);
        renderDictionaryList(filtered);
        renderDictionaryDetail();
        syncMobileDetailLayout();
      });
    });
  }

  function renderDictionaryDetail() {
    const detailEl = document.getElementById("dict-detail-pane");
    if (!detailEl) return;

    const entry = DICTIONARY.find((d) => d.id === state.selectedWordId);
    if (!entry) {
      detailEl.innerHTML = `
        <div class="empty-state">
          <p>Hãy chọn một từ ở danh sách bên trái để xem giải thích chi tiết.</p>
        </div>
      `;
      return;
    }

    recordWordView(entry.id, false);
    const isBookmarked = state.progress.bookmarks.includes(entry.id);

    const extraMeaningsHtml =
      entry.extraMeanings && entry.extraMeanings.length
        ? `
        <div class="extra-meanings-list">
          ${entry.extraMeanings
            .map(
              (m) => `
            <div class="extra-meaning-item">
              <span class="extra-meaning-label">${escapeHtml(m.label)}</span>
              <div>${escapeHtml(m.text)}</div>
            </div>
          `
            )
            .join("")}
        </div>
      `
        : "";

    const synonymsHtml =
      entry.synonyms && entry.synonyms.length
        ? entry.synonyms
            .map(
              (s) => `
            <button type="button" class="word-chip chip-syn" data-jump-word="${escapeHtml(s)}" title="Tra từ ${escapeHtml(s)}">
              ${escapeHtml(s)}
            </button>
          `
            )
            .join("")
        : `<span class="pane-subtitle">Chưa có từ đồng nghĩa trực tiếp hoặc dùng theo cụm nghĩa riêng.</span>`;

    const antonymsHtml =
      entry.antonyms && entry.antonyms.length
        ? entry.antonyms
            .map(
              (a) => `
            <button type="button" class="word-chip chip-ant" data-jump-word="${escapeHtml(a)}" title="Tra từ ${escapeHtml(a)}">
              ${escapeHtml(a)}
            </button>
          `
            )
            .join("")
        : `<span class="pane-subtitle">Danh từ/khái niệm này không có từ trái nghĩa đối lập trực tiếp.</span>`;

    const relatedHtml =
      entry.related && entry.related.length
        ? `
        <div class="detail-section">
          <h3 class="detail-section-title">Từ mở rộng &amp; Gia đình từ</h3>
          <div class="chip-list">
            ${entry.related
              .map(
                (r) => `
              <button type="button" class="word-chip chip-rel" data-jump-word="${escapeHtml(r)}">
                ${escapeHtml(r)}
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `
        : "";

    detailEl.innerHTML = `
      <button type="button" class="btn btn-soft mobile-back-btn" id="mobile-dict-back">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="19" y1="12" x2="5" y2="12"/>
          <polyline points="12 19 5 12 12 5"/>
        </svg>
        Quay lại danh sách
      </button>

      <div class="detail-header">
        <div>
          <div class="detail-badges">
            <span class="badge badge-type">${escapeHtml(entry.wordType)}</span>
            <span class="badge badge-category">${escapeHtml(entry.category)}</span>
          </div>
          <h2 class="detail-word-title">${escapeHtml(entry.word)}</h2>
        </div>

        <div class="detail-actions">
          <button type="button" class="btn btn-soft" id="speak-word-btn" title="Nghe đọc từ và nghĩa">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
            </svg>
            Đọc to
          </button>

          <button type="button" class="btn btn-soft ${isBookmarked ? "is-saved" : ""}" id="bookmark-word-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="${isBookmarked ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
            ${isBookmarked ? "Đã lưu sổ tay" : "Lưu sổ tay"}
          </button>

          <button type="button" class="btn btn-primary" id="quick-review-word-btn">
            Ôn nhanh từ này
          </button>
        </div>
      </div>

      <div class="detail-section">
        <h3 class="detail-section-title">Giải thích nghĩa</h3>
        <div class="meaning-box">
          <div>${escapeHtml(entry.meaning)}</div>
          ${extraMeaningsHtml}
        </div>
      </div>

      <div class="detail-section">
        <h3 class="detail-section-title">Câu ví dụ minh họa</h3>
        <ul class="example-list">
          ${entry.examples
            .map(
              (ex) => `
            <li class="example-item">${highlightWordInExample(ex, entry.word)}</li>
          `
            )
            .join("")}
        </ul>
      </div>

      <div class="syn-ant-grid">
        <div class="chip-box chip-box-syn">
          <h3 class="detail-section-title" style="color: var(--color-success);">Từ đồng nghĩa</h3>
          <div class="chip-list">${synonymsHtml}</div>
        </div>
        <div class="chip-box chip-box-ant">
          <h3 class="detail-section-title" style="color: var(--color-danger);">Từ trái nghĩa</h3>
          <div class="chip-list">${antonymsHtml}</div>
        </div>
      </div>

      ${relatedHtml}

      <div class="detail-section">
        <h3 class="detail-section-title">Ghi chú ngữ pháp &amp; cách dùng</h3>
        <div class="grammar-note-box">
          ${escapeHtml(entry.grammarNote)}
        </div>
      </div>
    `;

    const backBtn = document.getElementById("mobile-dict-back");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        state.mobileDetailOpen = false;
        syncMobileDetailLayout();
      });
    }

    const speakBtn = document.getElementById("speak-word-btn");
    if (speakBtn) {
      speakBtn.addEventListener("click", () => speakEntry(entry));
    }

    const bookmarkBtn = document.getElementById("bookmark-word-btn");
    if (bookmarkBtn) {
      bookmarkBtn.addEventListener("click", () => toggleBookmark(entry.id));
    }

    const quickReviewBtn = document.getElementById("quick-review-word-btn");
    if (quickReviewBtn) {
      quickReviewBtn.addEventListener("click", () => startDictionaryQuizForWord(entry));
    }

    detailEl.querySelectorAll("[data-jump-word]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const rawText = chip.dataset.jumpWord.replace(/\(.*?\)/g, "").trim();
        const found = findDictionaryEntryByWordOrId(rawText);
        if (found) {
          openWordInDictionary(found.id);
          showToast(`Đã chuyển đến mục từ “${found.word}”`);
        } else {
          state.searchQuery = rawText;
          state.selectedCategory = "Tất cả";
          state.selectedWordType = "Tất cả";
          state.selectedLetter = "Tất cả";
          const input = document.getElementById("dict-search-input");
          if (input) input.value = rawText;
          syncClearSearchBtn();
          renderDictionaryAll();
          showToast(`Đang lọc các mục từ liên quan tới “${rawText}”`);
        }
      });
    });
  }

  function syncMobileDetailLayout() {
    const layout = document.getElementById("dict-layout");
    if (layout) {
      layout.classList.toggle("is-mobile-detail", state.mobileDetailOpen);
    }
  }

  function speakEntry(entry) {
    if (!("speechSynthesis" in window)) {
      showToast("Trình duyệt hiện tại chưa hỗ trợ đọc giọng nói.");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const text = `${entry.word}. ${entry.meaning}`;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "vi-VN";
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      showToast("Không thể phát giọng nói trên thiết bị này.");
    }
  }

  function toggleBookmark(wordId) {
    const idx = state.progress.bookmarks.indexOf(wordId);
    if (idx === -1) {
      state.progress.bookmarks.push(wordId);
      showToast("Đã lưu từ vào Sổ tay học tập!");
    } else {
      state.progress.bookmarks.splice(idx, 1);
      showToast("Đã bỏ lưu từ khỏi Sổ tay.");
    }
    saveProgress();
    renderDictionaryAll();
  }

  function openWordInDictionary(wordId) {
    state.selectedCategory = "Tất cả";
    state.selectedWordType = "Tất cả";
    state.selectedLetter = "Tất cả";
    state.searchQuery = "";
    const input = document.getElementById("dict-search-input");
    if (input) input.value = "";
    syncClearSearchBtn();

    state.selectedWordId = wordId;
    state.mobileDetailOpen = true;
    recordWordView(wordId, true);
    switchTab("dictionary");
    renderDictionaryAll();
    syncMobileDetailLayout();
  }

  function resetDictionaryFilters() {
    state.searchQuery = "";
    state.selectedCategory = "Tất cả";
    state.selectedWordType = "Tất cả";
    state.selectedLetter = "Tất cả";
    const input = document.getElementById("dict-search-input");
    if (input) input.value = "";
    syncClearSearchBtn();
    renderDictionaryAll();
  }

  function syncClearSearchBtn() {
    const clearBtn = document.getElementById("dict-clear-search");
    if (clearBtn) {
      clearBtn.classList.toggle("is-hidden", state.searchQuery.trim() === "");
    }
  }

  function renderDictionaryAll() {
    renderDictionaryFilters();
    const filtered = getFilteredDictionary();
    renderDictionaryList(filtered);
    renderDictionaryDetail();
  }

  // ================= GRAMMAR TAB =================
  function renderGrammar() {
    const listEl = document.getElementById("grammar-topic-list");
    const detailEl = document.getElementById("grammar-detail-pane");
    if (!listEl || !detailEl) return;

    listEl.innerHTML = GRAMMAR.map((topic) => {
      const selected = topic.id === state.selectedGrammarId;
      return `
        <button type="button" class="grammar-topic-btn ${selected ? "is-selected" : ""}" data-grammar-id="${escapeHtml(topic.id)}">
          <span class="badge badge-purple" style="align-self: flex-start;">${escapeHtml(topic.badge)}</span>
          <strong>${escapeHtml(topic.title)}</strong>
          <span style="font-size: 0.84rem; color: var(--color-muted-foreground);">${escapeHtml(topic.subtitle)}</span>
        </button>
      `;
    }).join("");

    listEl.querySelectorAll(".grammar-topic-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedGrammarId = btn.dataset.grammarId;
        renderGrammar();
      });
    });

    const current = GRAMMAR.find((g) => g.id === state.selectedGrammarId) || GRAMMAR[0];
    if (!current) return;

    const isCompleted = state.progress.completedGrammarIds.includes(current.id);

    detailEl.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="badge badge-purple">${escapeHtml(current.badge)}</span>
          <h2 class="detail-word-title" style="font-size: clamp(1.5rem, 2.5vw, 2rem);">${escapeHtml(current.title)}</h2>
          <p class="pane-subtitle" style="margin-bottom: 0;">${escapeHtml(current.subtitle)}</p>
        </div>
        <button type="button" class="btn btn-primary" id="grammar-to-quiz-btn">
          Làm trắc nghiệm chuyên đề này
        </button>
      </div>

      ${current.sections
        .map(
          (sec) => `
        <section class="grammar-section-card">
          <h3>${escapeHtml(sec.heading)}</h3>
          <p style="margin: 0;">${escapeHtml(sec.explanation)}</p>
          <ul class="grammar-points">
            ${sec.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
          </ul>
          <div class="grammar-examples">
            ${sec.examples
              .map(
                (ex) => `
              <div class="example-item"><strong>Ví dụ:</strong> ${escapeHtml(ex)}</div>
            `
              )
              .join("")}
          </div>
        </section>
      `
        )
        .join("")}

      <div class="grammar-tip-box">
        <strong>Mẹo làm bài thi Lớp 5:</strong> ${escapeHtml(current.tip)}
      </div>

      <div class="grammar-complete-bar">
        <div>
          <strong>${isCompleted ? "Em đã hoàn thành chuyên đề này!" : "Học xong lý thuyết chuyên đề này?"}</strong>
          <div style="font-size: 0.88rem; color: var(--color-muted-foreground);">
            ${isCompleted ? "Đã nhận 5 sao thưởng và lưu vào tiến độ học tập." : "Đánh dấu hoàn thành để nhận ngay 5 sao thưởng khích lệ."}
          </div>
        </div>
        <button
          type="button"
          class="btn ${isCompleted ? "btn-completed-grammar" : "btn-secondary"}"
          id="complete-grammar-btn"
          ${isCompleted ? "disabled" : ""}
        >
          ${isCompleted ? "Đã hoàn thành chuyên đề ✓" : "Em đã hiểu chuyên đề này (+5 sao)"}
        </button>
      </div>
    `;

    const quizBtn = document.getElementById("grammar-to-quiz-btn");
    if (quizBtn) {
      quizBtn.addEventListener("click", () => {
        switchTab("quiz");
        startTopicQuiz(current.quizTopic);
      });
    }

    const completeBtn = document.getElementById("complete-grammar-btn");
    if (completeBtn && !isCompleted) {
      completeBtn.addEventListener("click", () => {
        if (!state.progress.completedGrammarIds.includes(current.id)) {
          state.progress.completedGrammarIds.push(current.id);
          awardStars(5, `hoàn thành ${current.title}`);
          renderGrammar();
        }
      });
    }
  }

  // ================= DYNAMIC DICTIONARY QUIZ GENERATOR =================
  function generateDictionaryQuestions(count, focusEntry) {
    const generated = [];
    const pool = focusEntry ? [focusEntry, ...shuffleArray(DICTIONARY.filter((d) => d.id !== focusEntry.id))] : shuffleArray(DICTIONARY);

    for (let i = 0; i < pool.length && generated.length < count; i++) {
      const entry = pool[i];
      const modes = ["meaning", "wordType"];
      if (entry.synonyms && entry.synonyms.length) modes.push("synonym");
      if (entry.antonyms && entry.antonyms.length) modes.push("antonym");

      const pickMode = modes[generated.length % modes.length];

      if (pickMode === "synonym" && entry.synonyms.length) {
        const correctSyn = entry.synonyms[0].replace(/\(.*?\)/g, "").trim();
        const distractors = shuffleArray(
          DICTIONARY.filter((d) => d.id !== entry.id && !entry.synonyms.includes(d.word.toLowerCase()))
        )
          .slice(0, 3)
          .map((d) => d.word.toLowerCase());

        if (distractors.length === 3) {
          const rawOpts = shuffleArray([correctSyn, ...distractors]);
          generated.push({
            id: `dyn-syn-${entry.id}-${generated.length}`,
            topic: "tu-dien",
            topicLabel: "Trắc nghiệm Từ điển",
            difficulty: "Từ vựng",
            question: `Từ nào đồng nghĩa với từ “${entry.word}”?`,
            options: rawOpts,
            answerIndex: rawOpts.indexOf(correctSyn),
            explanation: `“${correctSyn}” là từ đồng nghĩa với “${entry.word}” (${entry.meaning}).`
          });
          continue;
        }
      }

      if (pickMode === "antonym" && entry.antonyms.length) {
        const correctAnt = entry.antonyms[0].replace(/\(.*?\)/g, "").trim();
        const distractors = shuffleArray(
          DICTIONARY.filter((d) => d.id !== entry.id && d.word.toLowerCase() !== correctAnt.toLowerCase())
        )
          .slice(0, 3)
          .map((d) => d.word.toLowerCase());

        if (distractors.length === 3) {
          const rawOpts = shuffleArray([correctAnt, ...distractors]);
          generated.push({
            id: `dyn-ant-${entry.id}-${generated.length}`,
            topic: "tu-dien",
            topicLabel: "Trắc nghiệm Từ điển",
            difficulty: "Từ vựng",
            question: `Từ nào trái nghĩa với từ “${entry.word}”?`,
            options: rawOpts,
            answerIndex: rawOpts.indexOf(correctAnt),
            explanation: `“${correctAnt}” mang nghĩa đối lập với “${entry.word}” (${entry.meaning}).`
          });
          continue;
        }
      }

      if (pickMode === "wordType" && ["Danh từ", "Động từ", "Tính từ", "Từ láy"].includes(entry.wordType)) {
        const baseTypes = ["Danh từ", "Động từ", "Tính từ", "Từ láy"];
        const rawOpts = shuffleArray(baseTypes);
        generated.push({
          id: `dyn-wt-${entry.id}-${generated.length}`,
          topic: "tu-dien",
          topicLabel: "Trắc nghiệm Từ điển",
          difficulty: "Từ loại",
          question: `Mục từ “${entry.word}” trong từ điển lớp 5 được xếp vào nhóm nào?`,
          options: rawOpts,
          answerIndex: rawOpts.indexOf(entry.wordType),
          explanation: `“${entry.word}” thuộc nhóm ${entry.wordType}. ${entry.grammarNote}`
        });
        continue;
      }

      // Meaning -> word fallback
      const distractors = shuffleArray(DICTIONARY.filter((d) => d.id !== entry.id && d.word.length < 35))
        .slice(0, 3)
        .map((d) => d.word);

      if (distractors.length === 3) {
        const rawOpts = shuffleArray([entry.word, ...distractors]);
        generated.push({
          id: `dyn-mean-${entry.id}-${generated.length}`,
          topic: "tu-dien",
          topicLabel: "Trắc nghiệm Từ điển",
          difficulty: "Hiểu nghĩa",
          question: `Từ ngữ nào có nghĩa là: “${entry.meaning}”?`,
          options: rawOpts,
          answerIndex: rawOpts.indexOf(entry.word),
          explanation: `Đáp án đúng là “${entry.word}”. Ví dụ: ${entry.examples[0]}`
        });
      }
    }

    return generated;
  }

  function startDictionaryQuizForWord(entry) {
    switchTab("quiz");
    const questions = generateDictionaryQuestions(5, entry);
    launchQuiz(`Ôn nhanh từ “${entry.word}”`, "tu-dien", questions);
  }

  // ================= QUIZ TAB =================
  function clearQuizTimer() {
    if (state.quizTimerId) {
      clearInterval(state.quizTimerId);
      state.quizTimerId = null;
    }
  }

  function startTopicQuiz(topicId) {
    const topicMeta = QUIZ_TOPICS.find((t) => t.id === topicId);
    const pool = QUIZZES.filter((q) => q.topic === topicId);
    const questions = shuffleArray(pool);
    launchQuiz(topicMeta ? topicMeta.title : "Chuyên đề", topicId, questions);
  }

  function startMixedQuiz(count) {
    const questions = shuffleArray(QUIZZES).slice(0, Math.min(count, QUIZZES.length));
    launchQuiz(`Đề tổng hợp ${questions.length} câu`, "tong-hop", questions);
  }

  function startFullDictionaryQuiz() {
    const questions = generateDictionaryQuestions(10, null);
    launchQuiz("Thử thách Từ điển (10 câu)", "tu-dien", questions);
  }

  function launchQuiz(title, topicKey, questions) {
    clearQuizTimer();
    if (!questions.length) {
      showToast("Chưa có câu hỏi cho chuyên đề này.");
      return;
    }

    state.activeQuiz = {
      title,
      topicKey,
      mode: state.quizMode,
      questions,
      index: 0,
      answers: new Array(questions.length).fill(null),
      revealed: new Array(questions.length).fill(false),
      elapsedSec: 0,
      finished: false
    };

    if (state.quizShowTimer) {
      state.quizTimerId = setInterval(() => {
        if (!state.activeQuiz || state.activeQuiz.finished) {
          clearQuizTimer();
          return;
        }
        state.activeQuiz.elapsedSec += 1;
        const timerEl = document.getElementById("quiz-timer-display");
        if (timerEl) {
          timerEl.textContent = formatDuration(state.activeQuiz.elapsedSec);
        }
      }, 1000);
    }

    renderQuizSection();
  }

  function formatDuration(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function renderQuizSection() {
    const lobbyEl = document.getElementById("quiz-lobby");
    const runnerEl = document.getElementById("quiz-runner");
    const resultsEl = document.getElementById("quiz-results");
    if (!lobbyEl || !runnerEl || !resultsEl) return;

    if (!state.activeQuiz) {
      lobbyEl.classList.remove("is-hidden");
      runnerEl.classList.add("is-hidden");
      resultsEl.classList.add("is-hidden");
      renderQuizLobby(lobbyEl);
      return;
    }

    if (state.activeQuiz.finished) {
      lobbyEl.classList.add("is-hidden");
      runnerEl.classList.add("is-hidden");
      resultsEl.classList.remove("is-hidden");
      renderQuizResults(resultsEl);
      return;
    }

    lobbyEl.classList.add("is-hidden");
    runnerEl.classList.remove("is-hidden");
    resultsEl.classList.add("is-hidden");
    renderQuizRunner(runnerEl);
  }

  function renderQuizLobby(container) {
    container.innerHTML = `
      <div class="clay-card quiz-settings-bar">
        <div>
          <h2 class="pane-title" style="margin-bottom: 2px;">Phòng Luyện Thi Trắc Nghiệm Lớp 5</h2>
          <p class="pane-subtitle" style="margin: 0;">Chọn chế độ làm bài và chuyên đề bạn muốn luyện tập</p>
        </div>

        <div class="quiz-mode-group">
          <button type="button" class="filter-pill ${state.quizMode === "practice" ? "is-active" : ""}" data-qmode="practice">
            Luyện tập (xem giải thích ngay)
          </button>
          <button type="button" class="filter-pill ${state.quizMode === "exam" ? "is-active" : ""}" data-qmode="exam">
            Thi thử (chấm điểm cuối bài)
          </button>
          <button type="button" class="filter-pill ${state.quizShowTimer ? "is-active" : ""}" id="toggle-timer-btn">
            ${state.quizShowTimer ? "Đang bật đồng hồ" : "Đã tắt đồng hồ"}
          </button>
        </div>
      </div>

      <div class="clay-card quiz-card" style="background: linear-gradient(125deg, #FFFFFF 0%, #EFF6FF 65%, #FCE7F3 100%); margin-bottom: 18px;">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px;">
          <div style="max-width: 650px;">
            <span class="badge badge-accent">Đề tổng hợp thông minh</span>
            <h3 style="margin-top: 8px;">Kiểm tra tổng hợp toàn bộ kiến thức Tiếng Việt Lớp 5</h3>
            <p style="margin: 0; color: var(--color-muted-foreground);">Trộn ngẫu nhiên câu hỏi từ cả 6 chuyên đề ngữ pháp, từ vựng và biện pháp tu từ.</p>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            <button type="button" class="btn btn-primary" data-mixed="10">Đề 10 câu</button>
            <button type="button" class="btn btn-soft" data-mixed="15">Đề 15 câu</button>
            <button type="button" class="btn btn-soft" data-mixed="20">Đề 20 câu</button>
            <button type="button" class="btn btn-secondary" id="start-dict-quiz-btn">Đố vui Từ điển (10 câu)</button>
          </div>
        </div>
      </div>

      <h3 style="font-family: var(--font-heading); margin: 0 0 8px;">Luyện tập theo từng chuyên đề (${QUIZZES.length} câu hỏi chuẩn lớp 5)</h3>
      <div class="quiz-lobby-grid">
        ${QUIZ_TOPICS.map((topic) => {
          const count = QUIZZES.filter((q) => q.topic === topic.id).length;
          return `
            <div class="clay-card quiz-card">
              <div>
                <span class="badge badge-type">${count} câu hỏi</span>
                <h3>${escapeHtml(topic.title)}</h3>
                <p style="margin: 0; font-size: 0.92rem; color: var(--color-muted-foreground);">${escapeHtml(topic.desc)}</p>
              </div>
              <button type="button" class="btn btn-primary" data-start-topic="${escapeHtml(topic.id)}">
                Bắt đầu làm bài
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `;

    container.querySelectorAll("[data-qmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quizMode = btn.dataset.qmode;
        renderQuizLobby(container);
      });
    });

    const timerToggle = document.getElementById("toggle-timer-btn");
    if (timerToggle) {
      timerToggle.addEventListener("click", () => {
        state.quizShowTimer = !state.quizShowTimer;
        renderQuizLobby(container);
      });
    }

    container.querySelectorAll("[data-mixed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        startMixedQuiz(Number(btn.dataset.mixed));
      });
    });

    const dictQuizBtn = document.getElementById("start-dict-quiz-btn");
    if (dictQuizBtn) {
      dictQuizBtn.addEventListener("click", startFullDictionaryQuiz);
    }

    container.querySelectorAll("[data-start-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        startTopicQuiz(btn.dataset.startTopic);
      });
    });
  }

  function renderQuizRunner(container) {
    const qz = state.activeQuiz;
    const total = qz.questions.length;
    const current = qz.questions[qz.index];
    const selected = qz.answers[qz.index];
    const revealed = qz.revealed[qz.index];
    const pct = Math.round(((qz.index + 1) / total) * 100);
    const letters = ["A", "B", "C", "D"];

    const feedbackHtml =
      qz.mode === "practice" && revealed
        ? (() => {
            const isCorrect = selected === current.answerIndex;
            return `
              <div class="quiz-feedback-box ${isCorrect ? "is-correct" : "is-wrong"}">
                <strong>${isCorrect ? "Chính xác! Tuyệt vời!" : `Chưa đúng rồi! Đáp án đúng là ${letters[current.answerIndex]}.`}</strong>
                <p style="margin: 6px 0 0;">${escapeHtml(current.explanation)}</p>
              </div>
            `;
          })()
        : "";

    container.innerHTML = `
      <div class="clay-card quiz-runner-card">
        <div class="quiz-topbar">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
            <span class="badge badge-type">${escapeHtml(qz.title)}</span>
            <span class="badge badge-category">Câu ${qz.index + 1} / ${total}</span>
            <span class="badge badge-purple">${escapeHtml(current.difficulty)}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            ${
              state.quizShowTimer
                ? `<span class="badge badge-accent" id="quiz-timer-display">${formatDuration(qz.elapsedSec)}</span>`
                : ""
            }
            <button type="button" class="btn-text" id="quiz-exit-btn">Thoát bài</button>
          </div>
        </div>

        <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-fill" style="width: ${pct}%;"></div>
        </div>

        <div style="font-size: 0.85rem; color: var(--color-muted-foreground); font-weight: 600;">
          ${escapeHtml(current.topicLabel)} • Phím tắt: nhấn 1–4 để chọn, Enter để qua câu
        </div>

        <h2 class="quiz-question-text">${escapeHtml(current.question)}</h2>

        <div class="quiz-options">
          ${current.options
            .map((opt, idx) => {
              let cls = "quiz-option-btn";
              if (qz.mode === "practice" && revealed) {
                if (idx === current.answerIndex) cls += " is-correct";
                else if (idx === selected) cls += " is-wrong";
              } else if (idx === selected) {
                cls += " is-selected";
              }
              const disabled = qz.mode === "practice" && revealed ? "disabled" : "";
              return `
                <button type="button" class="${cls}" data-opt-index="${idx}" ${disabled}>
                  <span class="option-letter">${letters[idx]}</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `;
            })
            .join("")}
        </div>

        ${feedbackHtml}

        <div class="quiz-footer-actions">
          <button type="button" class="btn btn-soft" id="quiz-prev-btn" ${qz.index === 0 ? "disabled" : ""}>
            Câu trước
          </button>

          <div style="display: flex; gap: 10px;">
            ${
              qz.index < total - 1
                ? `<button type="button" class="btn btn-primary" id="quiz-next-btn">Câu tiếp theo</button>`
                : `<button type="button" class="btn btn-secondary" id="quiz-finish-btn">Nộp bài &amp; Xem điểm</button>`
            }
          </div>
        </div>
      </div>
    `;

    const exitBtn = document.getElementById("quiz-exit-btn");
    if (exitBtn) {
      exitBtn.addEventListener("click", () => {
        clearQuizTimer();
        state.activeQuiz = null;
        renderQuizSection();
      });
    }

    container.querySelectorAll("[data-opt-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectQuizOption(Number(btn.dataset.optIndex));
      });
    });

    const prevBtn = document.getElementById("quiz-prev-btn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (qz.index > 0) {
          qz.index -= 1;
          renderQuizSection();
        }
      });
    }

    const nextBtn = document.getElementById("quiz-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (qz.index < total - 1) {
          qz.index += 1;
          renderQuizSection();
        }
      });
    }

    const finishBtn = document.getElementById("quiz-finish-btn");
    if (finishBtn) {
      finishBtn.addEventListener("click", finishActiveQuiz);
    }
  }

  function selectQuizOption(optIndex) {
    const qz = state.activeQuiz;
    if (!qz || qz.finished) return;
    if (qz.mode === "practice" && qz.revealed[qz.index]) return;

    qz.answers[qz.index] = optIndex;
    if (qz.mode === "practice") {
      qz.revealed[qz.index] = true;
    }
    renderQuizSection();
  }

  function finishActiveQuiz() {
    const qz = state.activeQuiz;
    if (!qz) return;
    clearQuizTimer();
    qz.finished = true;

    let correctCount = 0;
    qz.questions.forEach((q, idx) => {
      if (qz.answers[idx] === q.answerIndex) correctCount += 1;
    });

    const score10 = Number(((correctCount / qz.questions.length) * 10).toFixed(1));
    const correctStars = correctCount * 2;
    const bonusStars = score10 === 10 ? 10 : score10 >= 8 ? 5 : 0;
    const baseStars = correctStars + bonusStars;
    const reward =
      baseStars > 0
        ? awardStars(baseStars, "hoàn thành bài trắc nghiệm", { silentToast: true })
        : { baseAdded: 0, dailyBonusAdded: 0, totalAdded: 0 };

    qz.rewardSummary = {
      correctStars,
      bonusStars,
      dailyBonus: reward.dailyBonusAdded,
      totalAdded: reward.totalAdded
    };

    state.progress.history.unshift({
      id: `hist-${Date.now()}`,
      title: qz.title,
      correct: correctCount,
      total: qz.questions.length,
      score10,
      starsEarned: reward.totalAdded,
      elapsedSec: qz.elapsedSec,
      date: new Date().toLocaleString("vi-VN")
    });
    if (state.progress.history.length > 30) {
      state.progress.history = state.progress.history.slice(0, 30);
    }
    saveProgress();
    renderQuizSection();
  }

  function renderQuizResults(container) {
    const qz = state.activeQuiz;
    const total = qz.questions.length;
    let correctCount = 0;
    const wrongQuestions = [];

    qz.questions.forEach((q, idx) => {
      if (qz.answers[idx] === q.answerIndex) {
        correctCount += 1;
      } else {
        wrongQuestions.push(q);
      }
    });

    const score10Num = Number(((correctCount / total) * 10).toFixed(1));
    const score10 = score10Num.toFixed(1);
    const pct = Math.round((correctCount / total) * 100);
    const letters = ["A", "B", "C", "D"];
    const starTier = score10Num >= 8 ? 3 : score10Num >= 5 ? 2 : 1;
    const rw = qz.rewardSummary || { correctStars: 0, bonusStars: 0, dailyBonus: 0, totalAdded: 0 };

    let praise = "Cố gắng thêm nhé! Xem lại giải thích bên dưới để nhớ bài thật lâu.";
    if (pct >= 90) praise = "Xuất sắc! Bạn nắm rất chắc kiến thức Tiếng Việt lớp 5!";
    else if (pct >= 70) praise = "Làm tốt lắm! Chỉ còn vài điểm nhỏ nữa là hoàn hảo rồi.";
    else if (pct >= 50) praise = "Khá tốt! Hãy ôn lại những câu chưa đúng để nâng điểm nhé.";

    const starsRowHtml = [1, 2, 3]
      .map(
        (n) => `
        <svg class="quiz-star-icon ${n <= starTier ? "is-lit" : ""}" width="36" height="36" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="clay-card quiz-results-card">
        <div class="score-hero">
          <span class="badge badge-category">${escapeHtml(qz.title)}</span>
          <div class="quiz-stars-row" aria-label="Đạt ${starTier} trên 3 sao đánh giá">${starsRowHtml}</div>
          <div class="score-number">${score10} / 10 điểm</div>
          <p style="margin: 6px 0 4px; font-weight: 700;">
            Đúng ${correctCount}/${total} câu (${pct}%) • Thời gian: ${formatDuration(qz.elapsedSec)}
          </p>
          <p style="margin: 0; color: var(--color-muted-foreground);">${escapeHtml(praise)}</p>

          <div class="quiz-star-reward-box">
            <span class="badge badge-category">+${rw.correctStars} sao (${correctCount} câu đúng)</span>
            ${rw.bonusStars > 0 ? `<span class="badge badge-accent">+${rw.bonusStars} sao thưởng điểm cao</span>` : ""}
            ${rw.dailyBonus > 0 ? `<span class="badge badge-purple">+${rw.dailyBonus} sao chuyên cần hôm nay</span>` : ""}
            <strong>Tổng cộng: +${rw.totalAdded} sao!</strong>
          </div>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-bottom: 22px;">
          ${
            wrongQuestions.length
              ? `<button type="button" class="btn btn-secondary" id="retry-wrong-btn">Làm lại ${wrongQuestions.length} câu chưa đúng</button>`
              : ""
          }
          <button type="button" class="btn btn-primary" id="new-quiz-btn">Làm đề mới</button>
          <button type="button" class="btn btn-soft" id="back-lobby-btn">Về danh sách chuyên đề</button>
        </div>

        <h3 style="font-family: var(--font-heading); margin: 0;">Xem lại chi tiết đáp án &amp; giải thích</h3>
        <div class="review-list">
          ${qz.questions
            .map((q, idx) => {
              const userAns = qz.answers[idx];
              const isCorrect = userAns === q.answerIndex;
              const userText = userAns === null ? "Chưa chọn" : `${letters[userAns]}. ${q.options[userAns]}`;
              const rightText = `${letters[q.answerIndex]}. ${q.options[q.answerIndex]}`;
              return `
                <div class="review-item ${isCorrect ? "is-correct" : "is-wrong"}">
                  <div style="font-weight: 700; margin-bottom: 6px;">
                    Câu ${idx + 1}: ${escapeHtml(q.question)}
                  </div>
                  <div style="font-size: 0.92rem; margin-bottom: 4px;">
                    <strong>Bạn chọn:</strong>
                    <span style="color: ${isCorrect ? "var(--color-success)" : "var(--color-danger)"};">
                      ${escapeHtml(userText)}
                    </span>
                  </div>
                  ${
                    !isCorrect
                      ? `<div style="font-size: 0.92rem; margin-bottom: 4px;">
                          <strong>Đáp án đúng:</strong>
                          <span style="color: var(--color-success); font-weight: 700;">${escapeHtml(rightText)}</span>
                        </div>`
                      : ""
                  }
                  <div style="font-size: 0.9rem; color: var(--color-muted-foreground);">
                    <strong>Giải thích:</strong> ${escapeHtml(q.explanation)}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;

    const retryWrongBtn = document.getElementById("retry-wrong-btn");
    if (retryWrongBtn) {
      retryWrongBtn.addEventListener("click", () => {
        launchQuiz(`Ôn lại câu sai (${qz.title})`, qz.topicKey, shuffleArray(wrongQuestions));
      });
    }

    const newQuizBtn = document.getElementById("new-quiz-btn");
    if (newQuizBtn) {
      newQuizBtn.addEventListener("click", () => {
        if (qz.topicKey === "tong-hop") startMixedQuiz(qz.questions.length);
        else if (qz.topicKey === "tu-dien") startFullDictionaryQuiz();
        else startTopicQuiz(qz.topicKey);
      });
    }

    const backLobbyBtn = document.getElementById("back-lobby-btn");
    if (backLobbyBtn) {
      backLobbyBtn.addEventListener("click", () => {
        state.activeQuiz = null;
        renderQuizSection();
      });
    }
  }

  // ================= NOTEBOOK & PROGRESS TAB =================
  function renderNotebook() {
    const container = document.getElementById("notebook-view");
    if (!container) return;

    const savedWords = state.progress.bookmarks
      .map((id) => DICTIONARY.find((d) => d.id === id))
      .filter(Boolean);

    const history = state.progress.history;
    const avgScore = history.length
      ? (history.reduce((sum, h) => sum + Number(h.score10 || 0), 0) / history.length).toFixed(1)
      : "—";

    const rankInfo = getRankInfo(state.progress.stars);
    const todayStars = getTodayStarsCount();
    const dailyGoalPct = Math.min(100, Math.round((todayStars / DAILY_STAR_GOAL) * 100));
    const badges = getBadgesStatus();
    const unlockedCount = badges.filter((b) => b.unlocked).length;

    container.innerHTML = `
      <section class="clay-card star-hero-card">
        <div class="star-hero-top">
          <div class="star-total-wrap">
            <div class="star-emblem" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
            <div>
              <span class="badge badge-category">Cấp bậc hiện tại: ${escapeHtml(rankInfo.current.title)}</span>
              <div class="star-hero-number">${state.progress.stars} sao thưởng</div>
              <div style="font-size: 0.88rem; color: var(--color-muted-foreground);">
                Chuỗi học tập: <strong>${state.progress.streakDays} ngày</strong> • Cách kiếm sao: xem từ mới (+1), xong chuyên đề (+5), trắc nghiệm (+2/câu &amp; thưởng điểm cao).
              </div>
            </div>
          </div>
          <span class="badge badge-purple" style="font-size: 0.9rem;">${unlockedCount}/${badges.length} Huy hiệu</span>
        </div>

        <div class="star-progress-grid">
          <div class="star-meter-box">
            <div class="star-meter-header">
              <span>${rankInfo.next ? `Lên cấp: ${escapeHtml(rankInfo.next.title)}` : "Đã đạt cấp bậc cao nhất!"}</span>
              <span>${rankInfo.next ? `${state.progress.stars} / ${rankInfo.next.min} sao` : `${state.progress.stars} sao`}</span>
            </div>
            <div class="star-meter-track">
              <div class="star-meter-fill" style="width: ${rankInfo.pctToNext}%;"></div>
            </div>
          </div>

          <div class="star-meter-box">
            <div class="star-meter-header">
              <span>Mục tiêu hôm nay</span>
              <span>${todayStars} / ${DAILY_STAR_GOAL} sao</span>
            </div>
            <div class="star-meter-track">
              <div class="star-meter-fill" style="width: ${dailyGoalPct}%;"></div>
            </div>
          </div>
        </div>
      </section>

      <section class="clay-card badges-section">
        <div class="pane-header">
          <h2 class="pane-title">Bộ sưu tập Huy hiệu (${unlockedCount}/${badges.length})</h2>
        </div>
        <div class="badges-grid">
          ${badges
            .map(
              (b) => `
            <div class="badge-card ${b.unlocked ? "is-unlocked" : "is-locked"}">
              <div class="badge-icon-circle" aria-hidden="true">${b.icon}</div>
              <div>
                <div style="font-weight: 700; font-size: 0.95rem;">${escapeHtml(b.title)}</div>
                <div style="font-size: 0.84rem; color: var(--color-muted-foreground); margin-top: 2px;">
                  ${escapeHtml(b.desc)}
                </div>
                <div style="margin-top: 4px; font-size: 0.78rem; font-weight: 700; color: ${b.unlocked ? "#B45309" : "#64748B"};">
                  ${b.unlocked ? "Đã mở khóa ✓" : "Chưa mở khóa"}
                </div>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>

      <div class="stats-grid">
        <div class="clay-card stat-card">
          <span class="stat-value">${state.progress.viewedIds.length} / ${DICTIONARY.length}</span>
          <span class="stat-label">Mục từ đã xem</span>
        </div>
        <div class="clay-card stat-card">
          <span class="stat-value">${savedWords.length}</span>
          <span class="stat-label">Từ đã lưu vào sổ tay</span>
        </div>
        <div class="clay-card stat-card">
          <span class="stat-value">${history.length}</span>
          <span class="stat-label">Bài trắc nghiệm đã làm</span>
        </div>
        <div class="clay-card stat-card">
          <span class="stat-value">${avgScore}</span>
          <span class="stat-label">Điểm trung bình (thang 10)</span>
        </div>
      </div>

      <div class="notebook-grid">
        <section class="clay-card notebook-panel">
          <div class="pane-header">
            <h2 class="pane-title">Sổ tay từ vựng của em</h2>
            ${
              savedWords.length
                ? `<button type="button" class="btn btn-secondary" id="quiz-saved-words-btn">Ôn trắc nghiệm từ đã lưu</button>`
                : ""
            }
          </div>
          <p class="pane-subtitle">Nhấn vào từng từ để mở lại phần giải thích và ví dụ trong Từ điển.</p>

          ${
            savedWords.length
              ? `<div class="saved-words-list">
                  ${savedWords
                    .map(
                      (item) => `
                    <div class="saved-word-row">
                      <div>
                        <strong>${escapeHtml(item.word)}</strong>
                        <span class="badge badge-type" style="margin-left: 6px;">${escapeHtml(item.wordType)}</span>
                        <div style="font-size: 0.86rem; color: var(--color-muted-foreground); margin-top: 2px;">
                          ${escapeHtml(item.meaning)}
                        </div>
                      </div>
                      <div style="display: flex; gap: 6px; flex-shrink: 0;">
                        <button type="button" class="btn btn-soft" data-open-saved="${escapeHtml(item.id)}">Mở</button>
                        <button type="button" class="btn btn-danger-soft" data-remove-saved="${escapeHtml(item.id)}">Bỏ</button>
                      </div>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : `<div class="empty-state">
                  <p>Sổ tay chưa có từ nào. Hãy bấm nút <strong>“Lưu sổ tay”</strong> ở mục Từ điển để ghi nhớ từ khó!</p>
                </div>`
          }
        </section>

        <section class="clay-card notebook-panel">
          <div class="pane-header">
            <h2 class="pane-title">Lịch sử làm bài trắc nghiệm</h2>
            <div>
              ${
                state.confirmResetProgress
                  ? `<button type="button" class="btn btn-danger-soft" id="confirm-reset-progress-btn">Xác nhận xóa toàn bộ</button>
                     <button type="button" class="btn-text" id="cancel-reset-progress-btn">Hủy</button>`
                  : `<button type="button" class="btn-text" id="ask-reset-progress-btn">Xóa dữ liệu học tập</button>`
              }
            </div>
          </div>
          <p class="pane-subtitle">Kết quả các lượt luyện tập và thi thử gần đây nhất.</p>

          ${
            history.length
              ? `<div class="history-list">
                  ${history
                    .map(
                      (h) => `
                    <div class="history-row">
                      <div>
                        <strong>${escapeHtml(h.title)}</strong>
                        <div style="font-size: 0.84rem; color: var(--color-muted-foreground);">
                          ${escapeHtml(h.date)} • Đúng ${h.correct}/${h.total} câu (${formatDuration(h.elapsedSec || 0)})
                        </div>
                      </div>
                      <span class="badge ${Number(h.score10) >= 8 ? "badge-category" : "badge-type"}" style="font-size: 0.92rem;">
                        ${h.score10} đ${Number(h.starsEarned) > 0 ? ` • +${h.starsEarned}★` : ""}
                      </span>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : `<div class="empty-state">
                  <p>Bạn chưa hoàn thành bài trắc nghiệm nào. Hãy sang mục <strong>Trắc nghiệm</strong> để thử sức nhé!</p>
                </div>`
          }
        </section>
      </div>
    `;

    container.querySelectorAll("[data-open-saved]").forEach((btn) => {
      btn.addEventListener("click", () => openWordInDictionary(btn.dataset.openSaved));
    });

    container.querySelectorAll("[data-remove-saved]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.removeSaved;
        state.progress.bookmarks = state.progress.bookmarks.filter((b) => b !== id);
        saveProgress();
        renderNotebook();
      });
    });

    const quizSavedBtn = document.getElementById("quiz-saved-words-btn");
    if (quizSavedBtn && savedWords.length) {
      quizSavedBtn.addEventListener("click", () => {
        switchTab("quiz");
        const qs = [];
        savedWords.slice(0, 10).forEach((entry) => {
          const generated = generateDictionaryQuestions(1, entry);
          if (generated.length) qs.push(generated[0]);
        });
        launchQuiz("Ôn tập Sổ tay từ vựng", "tu-dien", qs);
      });
    }

    const askReset = document.getElementById("ask-reset-progress-btn");
    if (askReset) {
      askReset.addEventListener("click", () => {
        state.confirmResetProgress = true;
        renderNotebook();
      });
    }

    const cancelReset = document.getElementById("cancel-reset-progress-btn");
    if (cancelReset) {
      cancelReset.addEventListener("click", () => {
        state.confirmResetProgress = false;
        renderNotebook();
      });
    }

    const confirmReset = document.getElementById("confirm-reset-progress-btn");
    if (confirmReset) {
      confirmReset.addEventListener("click", () => {
        state.progress = {
          bookmarks: [],
          viewedIds: [],
          history: [],
          stars: 0,
          completedGrammarIds: [],
          todayDate: "",
          todayStars: 0,
          streakDays: 0,
          lastStudyDate: "",
          dailyBonusDate: ""
        };
        state.confirmResetProgress = false;
        saveProgress();
        renderNotebook();
        showToast("Đã đặt lại toàn bộ Sổ tay, Điểm thưởng Sao và Tiến độ.");
      });
    }
  }

  // ================= GLOBAL EVENTS & INIT =================
  function bindEvents() {
    const starPill = document.getElementById("header-star-pill");
    if (starPill) {
      starPill.addEventListener("click", () => {
        switchTab("notebook");
      });
    }

    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
      });
    });

    const searchInput = document.getElementById("dict-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.searchQuery = searchInput.value;
        syncClearSearchBtn();
        renderDictionaryList(getFilteredDictionary());
        renderDictionaryDetail();
      });
    }

    const clearBtn = document.getElementById("dict-clear-search");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        state.searchQuery = "";
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        syncClearSearchBtn();
        renderDictionaryList(getFilteredDictionary());
        renderDictionaryDetail();
      });
    }

    const resetBtn = document.getElementById("reset-filters-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", resetDictionaryFilters);
    }

    // Keyboard shortcuts inside active quiz
    document.addEventListener("keydown", (e) => {
      if (state.activeTab !== "quiz" || !state.activeQuiz || state.activeQuiz.finished) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;

      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (state.activeQuiz.questions[state.activeQuiz.index]?.options[idx] !== undefined) {
          selectQuizOption(idx);
        }
      } else if (e.key === "Enter") {
        const qz = state.activeQuiz;
        if (qz.index < qz.questions.length - 1) {
          qz.index += 1;
          renderQuizSection();
        } else {
          finishActiveQuiz();
        }
      }
    });
  }

  function init() {
    updateNotebookBadge();
    renderHeaderStars(false);
    renderWordOfTheDay();
    renderDictionaryAll();
    bindEvents();
  }

  init();
})();
