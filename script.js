document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "sine_skwela_cinema_final_v1";
  const THEME_KEY = "sine_skwela_theme";

  /* =========================================================================
     [ADD YOUR FILMS HERE]
     Keep this array empty if you only want films uploaded via the webpage form,
     OR paste film objects inside `defaultFilms` once you put your poster & video
     files into your project folder (e.g., `posters/myfilm.jpg`, `videos/myfilm.mp4`).

     EXAMPLE OBJECT TO COPY & UNCOMMENT LATER:
     {
       id: 1,
       title: "Your Film Title",
       director: "Your Name",
       initials: "YN",
       genre: "Drama", // Options: "Drama", "Documentary", "Thriller", "Experimental"
       runtime: "04:30",
       gear: "Sony ZV-E10",
       postedAt: "Today",
       posterUrl: "posters/your-poster.jpg", // <-- PUT YOUR POSTER FILE PATH HERE
       posterGradient: "linear-gradient(135deg, #450a0a 0%, #18181b 60%, #7f1d1d 100%)",
       feedbackFocus: "Pacing around 01:15, color grading, and sound design",
       synopsis: "Write a short description of your film here.",
       videoType: "file", // Use "file" for local .mp4/.webm OR "embed" for YouTube embed URL
       videoSrc: "videos/your-film.mp4", // <-- PUT YOUR VIDEO FILE PATH OR EMBED LINK HERE
       likes: 0,
       likedByUser: false,
       comments: []
     }
     ========================================================================= */
  const defaultFilms = [
    // Paste your film object(s) here when your poster and video files are ready!
  ];

  let films = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultFilms;
  let activeGenre = "all";
  let searchQuery = "";
  let sortMode = "recent";
  let spotlightFilmId = films[0]?.id || null;
  let modalFilmId = null;

  // DOM Elements
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const posterGrid = document.getElementById("posterGrid");
  const filmFeed = document.getElementById("filmFeed");
  const filmUploadForm = document.getElementById("filmUploadForm");
  const uploadStatus = document.getElementById("uploadStatus");
  const toggleComposerBtn = document.getElementById("toggleComposerBtn");
  const openComposerBtn = document.getElementById("openComposerBtn");
  const genreButtons = document.querySelectorAll(".genre-btn");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const feedLabel = document.getElementById("feedLabel");
  const totalFilmsCount = document.getElementById("totalFilmsCount");
  const totalNotesCount = document.getElementById("totalNotesCount");

  // Spotlight DOM Elements
  const heroBackdrop = document.getElementById("heroBackdrop");
  const heroRankBadge = document.getElementById("heroRankBadge");
  const heroTitle = document.getElementById("heroTitle");
  const heroRuntime = document.getElementById("heroRuntime");
  const heroGenre = document.getElementById("heroGenre");
  const heroSynopsis = document.getElementById("heroSynopsis");
  const heroWatchBtn = document.getElementById("heroWatchBtn");
  const heroLikeBtn = document.getElementById("heroLikeBtn");

  // Modal DOM Elements
  const theaterModal = document.getElementById("theaterModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalPosterWrap = document.getElementById("modalPosterWrap");
  const modalGenre = document.getElementById("modalGenre");
  const modalTitle = document.getElementById("modalTitle");
  const modalDirector = document.getElementById("modalDirector");
  const modalRuntime = document.getElementById("modalRuntime");
  const modalGear = document.getElementById("modalGear");
  const modalLikes = document.getElementById("modalLikes");
  const modalSynopsis = document.getElementById("modalSynopsis");
  const modalFeedback = document.getElementById("modalFeedback");
  const modalWatchBtn = document.getElementById("modalWatchBtn");
  const modalSpotlightBtn = document.getElementById("modalSpotlightBtn");

  // =========================================
  // 1. DARK / LIGHT MODE TOGGLE
  // =========================================
  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    themeToggleBtn.textContent = theme === "dark" ? "☀ Light Mode" : "☾ Dark Mode";
  }

  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(savedTheme);

  themeToggleBtn.addEventListener("click", () => {
    const current = htmlEl.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // =========================================
  // 2. HELPERS & STATE PERSISTENCE
  // =========================================
  function saveState() {
    const cleanData = films.map((f) => ({
      ...f,
      videoSrc: f.videoSrc.startsWith("blob:") ? "" : f.videoSrc,
      videoType: f.videoSrc.startsWith("blob:") ? "placeholder" : f.videoType,
      posterUrl: f.posterUrl.startsWith("blob:") ? "" : f.posterUrl
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanData));
  }

  function getInitials(name) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // Converts timestamps like "01:15" inside sanitized comment text into clickable jump buttons
  function formatCommentWithTimestamps(rawText, filmId) {
    const safe = escapeHTML(rawText);
    return safe.replace(/\b(\d{1,2}):([0-5]\d)\b/g, (match, mins, secs) => {
      const totalSeconds = Number(mins) * 60 + Number(secs);
      return `<button type="button" class="timestamp-jump" data-film-id="${filmId}" data-seconds="${totalSeconds}" title="Jump video to ${match}">${match}</button>`;
    });
  }

  // =========================================
  // 3. SPOTLIGHT BANNER, POSTER ROW & THEATER MODAL
  // =========================================
  function updateSpotlight(film) {
    if (!film) {
      spotlightFilmId = null;
      heroRankBadge.textContent = "SCREENING ROOM OPEN";
      heroTitle.textContent = "Your Film Belongs Here.";
      heroRuntime.textContent = "Short Film";
      heroGenre.textContent = "All Genres";
      heroSynopsis.textContent =
        "No student films have been uploaded yet. Click '+ Upload Film' to submit your short film, attach a poster, and receive timestamped critique from peers on SINE SKWELA.";
      heroLikeBtn.textContent = "♡ Appreciate (0)";
      heroBackdrop.style.backgroundImage =
        "linear-gradient(135deg, #450a0a 0%, #0b0b0d 65%, #7f1d1d 100%)";
      return;
    }

    spotlightFilmId = film.id;
    const rankIndex = films.findIndex((f) => f.id === film.id) + 1;

    heroRankBadge.textContent = `TOP 10 • #${rankIndex} in SINE SKWELA`;
    heroTitle.textContent = film.title;
    heroRuntime.textContent = film.runtime || "Short Film";
    heroGenre.textContent = film.genre;
    heroSynopsis.textContent = `${film.synopsis} — Directed by ${film.director}.`;
    heroLikeBtn.textContent = `${film.likedByUser ? "♥ Appreciated" : "♡ Appreciate"} (${film.likes})`;

    if (film.posterUrl) {
      heroBackdrop.style.backgroundImage = `url("${film.posterUrl}")`;
    } else {
      heroBackdrop.style.backgroundImage = film.posterGradient;
    }
  }

  function openTheaterModal(film) {
    if (!film) return;
    modalFilmId = film.id;

    modalGenre.textContent = film.genre;
    modalTitle.textContent = film.title;
    modalDirector.textContent = `Directed by ${film.director}`;
    modalRuntime.textContent = `Runtime: ${film.runtime || "Short Film"}`;
    modalGear.textContent = `Gear: ${film.gear || "Indie Setup"}`;
    modalLikes.textContent = `♥ ${film.likes} Appreciations`;
    modalSynopsis.textContent = film.synopsis;
    modalFeedback.textContent = film.feedbackFocus;

    if (film.posterUrl) {
      modalPosterWrap.innerHTML = `<img src="${film.posterUrl}" alt="${escapeHTML(film.title)} poster" />`;
    } else {
      modalPosterWrap.innerHTML = `<div class="poster-fallback" style="background: ${film.posterGradient};"><strong>${escapeHTML(film.title)}</strong></div>`;
    }

    theaterModal.classList.add("open");
    theaterModal.setAttribute("aria-hidden", "false");
  }

  function closeTheaterModal() {
    theaterModal.classList.remove("open");
    theaterModal.setAttribute("aria-hidden", "true");
  }

  closeModalBtn.addEventListener("click", closeTheaterModal);
  theaterModal.addEventListener("click", (e) => {
    if (e.target === theaterModal) closeTheaterModal();
  });

  modalWatchBtn.addEventListener("click", () => {
    const targetId = modalFilmId;
    closeTheaterModal();
    const targetCard = document.querySelector(`.film-card[data-id="${targetId}"]`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  modalSpotlightBtn.addEventListener("click", () => {
    const film = films.find((f) => f.id === modalFilmId);
    if (film) {
      updateSpotlight(film);
      closeTheaterModal();
      document.getElementById("spotlight").scrollIntoView({ behavior: "smooth" });
    }
  });

  function renderPosters() {
    posterGrid.innerHTML = "";

    if (films.length === 0) {
      posterGrid.innerHTML = `
        <div class="panel poster-empty-panel">
          <p class="muted-tight">No posters yet — uploaded films and their poster art will appear here automatically.</p>
        </div>
      `;
      return;
    }

    const topFilms = [...films].sort((a, b) => b.likes - a.likes).slice(0, 6);

    topFilms.forEach((film, index) => {
      const card = document.createElement("article");
      card.className = "poster-card";
      card.title = `Click to open Theater Info for "${film.title}"`;

      const visualHTML = film.posterUrl
        ? `<img src="${film.posterUrl}" alt="${escapeHTML(film.title)} poster" class="poster-art" />`
        : `<div class="poster-fallback" style="background: ${film.posterGradient};"></div>`;

      card.innerHTML = `
        <span class="poster-rank">TOP<br>${index + 1}</span>
        ${visualHTML}
        <div class="poster-overlay">
          <h3>${escapeHTML(film.title)}</h3>
          <span>${escapeHTML(film.director)} • ♥ ${film.likes}</span>
        </div>
      `;

      card.addEventListener("click", () => openTheaterModal(film));
      posterGrid.appendChild(card);
    });
  }

  heroWatchBtn.addEventListener("click", () => {
    if (!spotlightFilmId) {
      document.getElementById("composerPanel").scrollIntoView({ behavior: "smooth" });
      document.getElementById("filmTitle").focus();
      return;
    }
    const targetCard = document.querySelector(`.film-card[data-id="${spotlightFilmId}"]`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  heroLikeBtn.addEventListener("click", () => {
    if (!spotlightFilmId) return;
    const film = films.find((f) => f.id === spotlightFilmId);
    if (!film) return;
    film.likedByUser = !film.likedByUser;
    film.likes += film.likedByUser ? 1 : -1;
    saveState();
    updateSpotlight(film);
    renderPosters();
    renderFeed();
  });

  // =========================================
  // 4. SCREENING FEED & COMMENTS RENDER
  // =========================================
  function renderVideoStage(film) {
    if (film.videoType === "sample" || film.videoType === "file") {
      return `
        <div class="screening-frame">
          <video controls preload="metadata" src="${film.videoSrc}"></video>
        </div>
      `;
    }
    if (film.videoType === "embed" && film.videoSrc) {
      return `
        <div class="screening-frame">
          <iframe src="${film.videoSrc}" title="${escapeHTML(film.title)}" allowfullscreen></iframe>
        </div>
      `;
    }
    return `
      <div class="screening-frame">
        <div class="poster-placeholder">
          <strong>[ SCREENING CUT: ${escapeHTML(film.title.toUpperCase())} ]</strong>
          <p>Director's screener • Watch &amp; drop timestamped suggestions (e.g., 00:45) below</p>
        </div>
      </div>
    `;
  }

  function renderFeed() {
    let filtered = films.filter((film) => {
      const matchesGenre = activeGenre === "all" || film.genre === activeGenre;
      const haystack = `${film.title} ${film.director} ${film.genre} ${film.synopsis}`.toLowerCase();
      const matchesSearch = haystack.includes(searchQuery.toLowerCase());
      return matchesGenre && matchesSearch;
    });

    if (sortMode === "likes") {
      filtered = [...filtered].sort((a, b) => b.likes - a.likes);
    }

    feedLabel.textContent =
      activeGenre === "all"
        ? `Showing ${filtered.length} student screening(s)`
        : `Showing ${filtered.length} ${activeGenre} film(s)`;

    filmFeed.innerHTML = "";

    if (filtered.length === 0) {
      filmFeed.innerHTML = `
        <div class="panel">
          <p class="muted-tight">No films in the screening room yet. Use the form above to upload your film and poster!</p>
        </div>
      `;
      totalFilmsCount.textContent = films.length;
      totalNotesCount.textContent = films.reduce((sum, f) => sum + f.comments.length, 0);
      return;
    }

    filtered.forEach((film) => {
      const card = document.createElement("article");
      card.className = "film-card";
      card.dataset.id = film.id;

      // Sort pinned "Helpful" comments to the top
      const sortedComments = film.comments
        .map((c, idx) => ({ ...c, originalIndex: idx }))
        .sort((a, b) => Number(Boolean(b.helpful)) - Number(Boolean(a.helpful)));

      const commentsHTML =
        sortedComments.length > 0
          ? sortedComments
              .map(
                (c) => `
              <div class="comment-item ${c.helpful ? "helpful-pinned" : ""}">
                <div class="comment-top">
                  <span class="comment-author">${escapeHTML(c.author)}</span>
                  <div class="comment-badges">
                    <span class="critique-tag">${escapeHTML(c.tag)}</span>
                    <button type="button" class="helpful-btn ${c.helpful ? "active" : ""}" data-film-id="${film.id}" data-comment-index="${c.originalIndex}">
                      ${c.helpful ? "★ Helpful" : "☆ Mark Helpful"}
                    </button>
                  </div>
                </div>
                <p>${formatCommentWithTimestamps(c.text, film.id)}</p>
              </div>
            `
              )
              .join("")
          : `<p class="muted-tight">No suggestions yet. Tip: Include a timestamp like 00:35 so the director can jump right to that scene.</p>`;

      card.innerHTML = `
        <div class="film-card-header">
          <div class="director-meta">
            <div class="avatar-badge">${escapeHTML(film.initials)}</div>
            <div>
              <div class="director-name">${escapeHTML(film.director)}</div>
              <div class="post-time">Posted ${escapeHTML(film.postedAt)}</div>
            </div>
          </div>
          <div class="header-right-group">
            <span class="genre-pill">${escapeHTML(film.genre)}</span>
            <button type="button" class="danger-text-btn delete-film-btn" data-id="${film.id}" title="Remove film">Delete</button>
          </div>
        </div>

        <div class="film-body">
          <h3 class="film-title">${escapeHTML(film.title)}</h3>
          <p class="film-specs-line">Runtime: ${escapeHTML(film.runtime || "Short Film")} • Gear: ${escapeHTML(film.gear || "Student Setup")}</p>
          <p class="film-synopsis">${escapeHTML(film.synopsis)}</p>
          <div class="feedback-banner">
            <strong>Director's Request:</strong> Looking for feedback on <em>${escapeHTML(film.feedbackFocus)}</em>
          </div>
        </div>

        ${renderVideoStage(film)}

        <div class="engagement-stats">
          <span><strong>${film.likes}</strong> filmmakers appreciated this cut</span>
          <span><strong>${film.comments.length}</strong> critique notes</span>
        </div>

        <div class="action-bar">
          <button type="button" class="action-btn like-btn ${film.likedByUser ? "liked" : ""}" data-id="${film.id}">
            ${film.likedByUser ? "♥ Appreciated" : "♡ Appreciate Film"}
          </button>
          <button type="button" class="action-btn focus-comment-btn" data-id="${film.id}">
            💬 Suggest / Critique
          </button>
        </div>

        <div class="comments-section">
          <div class="comment-list">
            ${commentsHTML}
          </div>
          <form class="comment-form" data-id="${film.id}">
            <input type="text" name="authorName" placeholder="Your name" required />
            <select name="critiqueTag" aria-label="Critique category">
              <option value="Story / Script">Story / Script</option>
              <option value="Cinematography">Cinematography</option>
              <option value="Editing / Pacing">Editing / Pacing</option>
              <option value="Sound Design">Sound Design</option>
              <option value="Color Grade">Color Grade</option>
            </select>
            <input type="text" name="commentText" placeholder="Write a suggestion (e.g., At 00:45, try a tighter cut)..." required />
            <button type="submit" class="btn btn-primary">Post</button>
          </form>
        </div>
      `;

      filmFeed.appendChild(card);
    });

    totalFilmsCount.textContent = films.length;
    totalNotesCount.textContent = films.reduce((sum, f) => sum + f.comments.length, 0);
  }

  // =========================================
  // 5. UPLOAD FILM & INTERACTIVE LISTENERS
  // =========================================
  function parseVideoLink(url) {
    if (!url) return { type: "placeholder", src: "" };
    if (url.includes("youtube.com/watch?v=")) {
      const videoId = url.split("v=")[1].split("&")[0];
      return { type: "embed", src: `https://www.youtube.com/embed/${videoId}` };
    }
    if (url.includes("youtu.be/")) {
      const videoId = url.split("youtu.be/")[1].split("?")[0];
      return { type: "embed", src: `https://www.youtube.com/embed/${videoId}` };
    }
    return { type: "file", src: url };
  }

  filmUploadForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const title = document.getElementById("filmTitle").value.trim();
    const director = document.getElementById("directorName").value.trim();
    const genre = document.getElementById("filmGenre").value;
    const runtime = document.getElementById("filmRuntime").value.trim() || "Short Film";
    const gear = document.getElementById("filmGear").value.trim() || "Student Setup";
    const feedbackFocus = document.getElementById("feedbackFocus").value.trim();
    const synopsis = document.getElementById("filmSynopsis").value.trim();
    const posterInput = document.getElementById("posterFile");
    const videoInput = document.getElementById("videoFile");
    const urlInput = document.getElementById("videoUrl").value.trim();

    let posterUrl = "";
    if (posterInput.files && posterInput.files[0]) {
      posterUrl = URL.createObjectURL(posterInput.files[0]);
    }

    let videoData = { type: "placeholder", src: "" };
    if (videoInput.files && videoInput.files[0]) {
      videoData = { type: "file", src: URL.createObjectURL(videoInput.files[0]) };
    } else if (urlInput) {
      videoData = parseVideoLink(urlInput);
    }

    const newFilm = {
      id: Date.now(),
      title,
      director,
      initials: getInitials(director),
      genre,
      runtime,
      gear,
      postedAt: "Just now",
      posterUrl,
      posterGradient: "linear-gradient(135deg, #7f1d1d 0%, #09090b 65%, #dc2626 100%)",
      feedbackFocus,
      synopsis,
      videoType: videoData.type,
      videoSrc: videoData.src,
      likes: 1,
      likedByUser: true,
      comments: []
    };

    films.unshift(newFilm);
    saveState();
    updateSpotlight(newFilm);
    renderPosters();
    renderFeed();
    filmUploadForm.reset();
    uploadStatus.textContent = `"${title}" is now featured in Spotlight, Top Posters, and the Feed!`;
  });

  filmFeed.addEventListener("click", (e) => {
    // 1. Like / Appreciate button
    const likeBtn = e.target.closest(".like-btn");
    if (likeBtn) {
      const filmId = Number(likeBtn.dataset.id);
      const targetFilm = films.find((f) => f.id === filmId);
      if (targetFilm) {
        targetFilm.likedByUser = !targetFilm.likedByUser;
        targetFilm.likes += targetFilm.likedByUser ? 1 : -1;
        saveState();
        if (targetFilm.id === spotlightFilmId) updateSpotlight(targetFilm);
        renderPosters();
        renderFeed();
      }
      return;
    }

    // 2. Focus comment input
    const focusBtn = e.target.closest(".focus-comment-btn");
    if (focusBtn) {
      const card = focusBtn.closest(".film-card");
      const nameInput = card.querySelector('input[name="authorName"]');
      if (nameInput) nameInput.focus();
      return;
    }

    // 3. Clickable timestamp jump inside comments
    const tsBtn = e.target.closest(".timestamp-jump");
    if (tsBtn) {
      const filmId = Number(tsBtn.dataset.filmId);
      const seconds = Number(tsBtn.dataset.seconds);
      const card = document.querySelector(`.film-card[data-id="${filmId}"]`);
      const videoEl = card ? card.querySelector("video") : null;
      if (videoEl) {
        videoEl.scrollIntoView({ behavior: "smooth", block: "center" });
        videoEl.currentTime = seconds;
        videoEl.play();
      }
      return;
    }

    // 4. Mark comment as Helpful (pins to top)
    const helpfulBtn = e.target.closest(".helpful-btn");
    if (helpfulBtn) {
      const filmId = Number(helpfulBtn.dataset.filmId);
      const commentIdx = Number(helpfulBtn.dataset.commentIndex);
      const targetFilm = films.find((f) => f.id === filmId);
      if (targetFilm && targetFilm.comments[commentIdx]) {
        targetFilm.comments[commentIdx].helpful = !targetFilm.comments[commentIdx].helpful;
        saveState();
        renderFeed();
      }
      return;
    }

    // 5. Delete film post
    const deleteBtn = e.target.closest(".delete-film-btn");
    if (deleteBtn) {
      const filmId = Number(deleteBtn.dataset.id);
      films = films.filter((f) => f.id !== filmId);
      saveState();
      updateSpotlight(films[0] || null);
      renderPosters();
      renderFeed();
    }
  });

  filmFeed.addEventListener("submit", (e) => {
    const commentForm = e.target.closest(".comment-form");
    if (!commentForm) return;

    e.preventDefault();
    const filmId = Number(commentForm.dataset.id);
    const author = commentForm.elements.authorName.value.trim();
    const tag = commentForm.elements.critiqueTag.value;
    const text = commentForm.elements.commentText.value.trim();

    if (!author || !text) return;

    const targetFilm = films.find((f) => f.id === filmId);
    if (targetFilm) {
      targetFilm.comments.push({ author, tag, text, helpful: false });
      saveState();
      renderFeed();
    }
  });

  toggleComposerBtn.addEventListener("click", () => {
    const isCollapsed = filmUploadForm.classList.toggle("collapsed");
    toggleComposerBtn.textContent = isCollapsed ? "Show Form" : "Hide Form";
  });

  openComposerBtn.addEventListener("click", () => {
    filmUploadForm.classList.remove("collapsed");
    toggleComposerBtn.textContent = "Hide Form";
    document.getElementById("composerPanel").scrollIntoView({ behavior: "smooth" });
    document.getElementById("filmTitle").focus();
  });

  genreButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      genreButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeGenre = btn.dataset.genre;
      renderFeed();
    });
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderFeed();
  });

  sortSelect.addEventListener("change", (e) => {
    sortMode = e.target.value;
    renderFeed();
  });

  // Initial Render
  updateSpotlight(films[0] || null);
  renderPosters();
  renderFeed();
});
