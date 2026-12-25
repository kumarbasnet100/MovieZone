import React, { useEffect, useState } from "react";

const TOKEN = import.meta.env.VITE_TMDB_AUTH_TOKEN;
const API_URL = "https://api.themoviedb.org/3";
const POSTER_URL = "https://image.tmdb.org/t/p/w500";

// genre is TMDB's genre ID; "All" has none
const filters = [
  { name: "All", color: "primary" },
  { name: "Action", color: "primary", genre: 28 },
  { name: "Thriller", color: "light", genre: 53 },
  { name: "Animation", color: "info", genre: 16 },
  { name: "Horror", color: "warning", genre: 27 },
  { name: "Drama", color: "info", genre: 18 },
  { name: "Sci-Fi", color: "light", genre: 878 },
];

const Movies = () => {
  const [query, setQuery] = useState({ genre: undefined, page: 1 });
  const [movieList, setMovieList] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { genre, page } = query;
    const path = genre
      ? `/discover/movie?with_genres=${genre}&sort_by=popularity.desc&`
      : "/movie/popular?";

    const loadMovies = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API_URL}${path}include_adult=false&page=${page}`,
          {
            headers: { Authorization: `Bearer ${TOKEN}` },
            signal: controller.signal,
          }
        );
        if (!response.ok) throw new Error(`TMDB error ${response.status}`);
        const data = await response.json();

        setMovieList((previous) => {
          const list = page === 1 ? [] : previous;
          const seen = new Set(list.map((movie) => movie.id));
          const fresh = data.results.filter(
            (movie) => movie.poster_path && !seen.has(movie.id)
          );
          return [...list, ...fresh];
        });
        // TMDB serves at most 500 pages
        setTotalPages(Math.min(data.total_pages, 500));
        setLoading(false);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(`Could not load movies. ${err.message}`);
        setLoading(false);
      }
    };

    loadMovies();
    return () => controller.abort();
  }, [query]);

  const filterByGenre = (genre) => {
    if (genre === query.genre) return;
    setMovieList([]);
    setLoading(true);
    setQuery({ genre, page: 1 });
  };

  return (
    <>
      <div className="filter-bar">
        {filters.map(({ name, color, genre }) => (
          <button
            key={name}
            onClick={() => filterByGenre(genre)}
            type="button"
            className={`btn btn-outline-${color} ${
              genre === query.genre ? "active" : ""
            }`}>
            {name}
          </button>
        ))}
      </div>

      <div className="movie-grid">
        {movieList.map((data) => (
          <div key={data.id} className="movie-card">
            <div className="hover_effect">
              <img
                src={`${POSTER_URL}${data.poster_path}`}
                alt={data.title}
                loading="lazy"
              />
            </div>
            <h5>{data.title}</h5>
            <p>{data.release_date}</p>
          </div>
        ))}
      </div>

      <div className="status">
        {loading && <p>Loading movies...</p>}
        {error && (
          <>
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-outline-light"
              onClick={() => setQuery({ ...query })}>
              Try again
            </button>
          </>
        )}
        {!loading && !error && query.page < totalPages && (
          <button
            type="button"
            className="btn btn-outline-warning"
            onClick={() => setQuery({ ...query, page: query.page + 1 })}>
            Load more
          </button>
        )}
      </div>

      <footer className="attribution">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </>
  );
};

export default Movies;
