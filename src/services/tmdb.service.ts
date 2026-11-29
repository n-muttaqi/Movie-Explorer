import { MovieSearchQuery, MovieSummary } from "../types/movie";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

interface TmdbMovieRaw {
  id: number;
  title: string;
  release_date?: string;
  genre_ids?: number[];
  overview?: string;
  poster_path?: string | null;
  vote_average?: number;
}

interface TmdbSearchResponse {
  results?: TmdbMovieRaw[];
}

interface TmdbGenreItem {
  id: number;
  name: string;
}

interface TmdbGenreListResponse {
  genres?: TmdbGenreItem[];
}

interface TmdbCreditCrewMember {
  name: string;
  job: string;
}

interface TmdbCreditsResponse {
  crew?: TmdbCreditCrewMember[];
}

let genreMapCache: Map<string, number> | null = null;
let idToGenreNameCache: Map<number, string> | null = null;

const getApiKey = (): string => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    throw new Error("Missing TMDB_API_KEY in environment variables");
  }
  return apiKey;
};

const loadGenreMaps = async (apiKey: string): Promise<void> => {
  if (genreMapCache && idToGenreNameCache) {
    return;
  }

  const url = `${TMDB_BASE_URL}/genre/movie/list?api_key=${encodeURIComponent(apiKey)}&language=en-US`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`TMDB genre list request failed with status ${response.status}`);
  }

  const data = (await response.json()) as TmdbGenreListResponse;
  const nameToId = new Map<string, number>();
  const idToName = new Map<number, string>();

  for (const g of data.genres ?? []) {
    nameToId.set(g.name.toLowerCase(), g.id);
    idToName.set(g.id, g.name);
  }

  genreMapCache = nameToId;
  idToGenreNameCache = idToName;
};

const getMovieDirector = async (
  movieId: number,
  apiKey: string
): Promise<string | undefined> => {
  const url = `${TMDB_BASE_URL}/movie/${movieId}/credits?api_key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url);
  if (!response.ok) {
    return undefined;
  }
  const data = (await response.json()) as TmdbCreditsResponse;
  const director = data.crew?.find((member) => member.job === "Director");
  return director?.name;
};

const mapTmdbMovie = (
  raw: TmdbMovieRaw,
  director?: string
): MovieSummary => {
  const yearStr = raw.release_date?.slice(0, 4);
  const parsedYear = yearStr ? Number(yearStr) : undefined;
  const genres = (raw.genre_ids ?? [])
    .map((id) => idToGenreNameCache?.get(id))
    .filter((name): name is string => Boolean(name));

  return {
    id: String(raw.id),
    title: raw.title,
    year: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : undefined,
    genre: genres,
    director,
    overview: raw.overview,
    posterUrl: raw.poster_path ? `${TMDB_IMAGE_BASE}${raw.poster_path}` : undefined,
    rating: raw.vote_average,
  };
};

export const searchMoviesFromTmdb = async (
  filters: MovieSearchQuery
): Promise<MovieSummary[]> => {
  const apiKey = getApiKey();
  await loadGenreMaps(apiKey);

  const { query, genre, year, director } = filters;

  const params = new URLSearchParams({
    api_key: apiKey,
    language: "en-US",
    include_adult: "false",
    page: "1",
  });

  let endpoint = "/discover/movie";

  if (query && query.trim().length > 0) {
    endpoint = "/search/movie";
    params.set("query", query.trim());
    if (year && year.trim().length > 0) {
      params.set("year", year.trim());
    }
  } else {
    if (year && year.trim().length > 0) {
      params.set("primary_release_year", year.trim());
    }
    if (genre && genre.trim().length > 0) {
      const genreId = genreMapCache?.get(genre.trim().toLowerCase());
      if (genreId) {
        params.set("with_genres", String(genreId));
      }
    }
  }

  const url = `${TMDB_BASE_URL}${endpoint}?${params.toString()}`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`TMDB API error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as TmdbSearchResponse;
  let items = data.results ?? [];

  if (genre && genre.trim().length > 0 && endpoint === "/search/movie") {
    const genreId = genreMapCache?.get(genre.trim().toLowerCase());
    if (genreId) {
      items = items.filter((m) => m.genre_ids?.includes(genreId));
    }
  }

  // Fetch director credits for up to 10 results when director filter is used or to enrich summaries
  const topItems = items.slice(0, 10);
  const mapped = await Promise.all(
    topItems.map(async (raw) => {
      const dir = await getMovieDirector(raw.id, apiKey);
      return mapTmdbMovie(raw, dir);
    })
  );

  if (director && director.trim().length > 0) {
    const target = director.trim().toLowerCase();
    return mapped.filter((m) => m.director?.toLowerCase().includes(target));
  }

  return mapped;
};