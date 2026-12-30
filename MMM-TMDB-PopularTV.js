/* MMM-TMDB-PopularTV.js - Popular TV shows via https://api.themoviedb.org/3/tv/popular */
Module.register("MMM-TMDB-PopularTV", {
  defaults: {
    apiToken: "",
    language: "en-US",
    page: 1,
    maxShows: 10,
    updateIntervalMs: 15 * 60 * 1000,
    imageBaseUrl: "https://image.tmdb.org/t/p/",
    imageSize: "w185"
  },

  start() {
    console.log(this.name, "starting with config:", this.config);

    this.popular = null;
    this.error = null;

    this.fetchNow();
    setInterval(() => this.fetchNow(), this.config.updateIntervalMs);
  },

  fetchNow() {
    console.log(this.name, "sending TMDB_POPULAR_TV_FETCH");
    this.sendSocketNotification("TMDB_POPULAR_TV_FETCH", {
      apiToken: this.config.apiToken,
      language: this.config.language,
      page: this.config.page
    });
  },

  socketNotificationReceived(notification, payload) {
    console.log(this.name, "received socket notification:", notification);

    if (notification === "TMDB_POPULAR_TV_DATA") {
      console.log(this.name, "TMDB_POPULAR_TV_DATA results length:", payload.results?.length);
      this.popular = payload;
      this.error = null;
      this.updateDom();
    } else if (notification === "TMDB_POPULAR_TV_ERROR") {
      console.error(this.name, "TMDB_POPULAR_TV_ERROR:", payload.message);
      this.error = payload.message;
      this.updateDom();
    }
  },

  getDom() {
    console.log(this.name, "rendering DOM. Has data:", !!this.popular, "Has error:", !!this.error);

    const wrapper = document.createElement("div");

    if (this.error) {
      wrapper.innerText = `TMDB error: ${this.error}`;
      return wrapper;
    }

    if (!this.popular) {
      wrapper.innerText = "Loading popular TV…";
      return wrapper;
    }

    const results = Array.isArray(this.popular.results) ? this.popular.results : [];
    console.log(this.name, "number of shows to display:", results.length);

    if (!results.length) {
      wrapper.innerText = "No popular TV shows found.";
      return wrapper;
    }

    const grid = document.createElement("div");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "200px 200px";
    grid.style.gridAutoRows = "auto";
    grid.style.columnGap = "12px";
    grid.style.rowGap = "8px";

    results.slice(0, this.config.maxShows).forEach((show, index) => {
      console.log(this.name, "rendering show index", index, "name:", show.name);

      const cell = document.createElement("div");
      cell.style.display = "flex";
      cell.style.alignItems = "center";

      if (show.poster_path) {
        const img = document.createElement("img");
        img.src = `${this.config.imageBaseUrl}${this.config.imageSize}${show.poster_path}`;
        img.style.width = "50px";
        img.style.height = "auto";
        img.style.marginRight = "6px";
        cell.appendChild(img);
      }

      const text = document.createElement("div");
      const year = (show.first_air_date || "").slice(0, 4);
      const name = show.name || show.original_name || "Untitled";
      const rating = show.vote_average != null ? show.vote_average.toFixed(1) : "–";

      const titleEl = document.createElement("div");
      titleEl.style.fontWeight = "600";
      titleEl.style.fontSize = "0.9em";
      titleEl.innerText = year ? `${name} (${year})` : name;

      const metaEl = document.createElement("div");
      metaEl.style.fontSize = "0.75em";
      metaEl.innerText = `★ ${rating}`;

      text.appendChild(titleEl);
      text.appendChild(metaEl);
      cell.appendChild(text);

      grid.appendChild(cell);
    });

    wrapper.appendChild(grid);
    return wrapper;
  }
});
