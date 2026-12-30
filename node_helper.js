/* node_helper.js - MMM-TMDB-PopularTV */
const NodeHelper = require("node_helper");

let fetchFn = global.fetch;
async function getFetch() {
  if (fetchFn) return fetchFn;
  const mod = await import("node-fetch");
  fetchFn = mod.default;
  return fetchFn;
}

module.exports = NodeHelper.create({
  start() {
    console.log("MMM-TMDB-PopularTV node_helper started");
  },

  socketNotificationReceived(notification, payload) {
    //console.log("MMM-TMDB-PopularTV node_helper received:", notification, payload);
    if (notification === "TMDB_POPULAR_TV_FETCH") {
      this.fetchPopularTv(payload);
    }
  },

  async fetchPopularTv({ language = "en-US", page = 1, apiToken }) {
    console.log("MMM-TMDB-PopularTV fetchPopularTv called with:", { language, page });

    const token = apiToken || process.env.TMDB_TOKEN;
    if (!token) {
      console.error("MMM-TMDB-PopularTV: apiToken in config or TMDB_TOKEN env is missing");
      this.sendSocketNotification("TMDB_POPULAR_TV_ERROR", {
        message: "Missing apiToken in config (or TMDB_TOKEN environment variable)"
      });
      return;
    }

    const url = new URL("https://api.themoviedb.org/3/tv/popular");
    url.searchParams.set("language", language);
    url.searchParams.set("page", String(page));

    console.log("MMM-TMDB-PopularTV requesting:", url.toString());

    try {
      const fetch = await getFetch();
      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json"
        }
      });

      console.log("MMM-TMDB-PopularTV response status:", res.status, res.statusText);

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`TMDB HTTP ${res.status} ${res.statusText} ${text}`.trim());
      }

      const data = await res.json();
      console.log("MMM-TMDB-PopularTV received results count:", data.results?.length);

      this.sendSocketNotification("TMDB_POPULAR_TV_DATA", data);
    } catch (err) {
      console.error("MMM-TMDB-PopularTV error:", err);
      this.sendSocketNotification("TMDB_POPULAR_TV_ERROR", { message: err.message });
    }
  }
});
