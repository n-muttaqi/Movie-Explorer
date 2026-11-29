export interface MovieSearchQuery {
  query?: string;
  genre?: string;
  year?: string;
  director?: string;
}

export interface MovieSummary {
  id: string;
  title: string;
  year?: number;
  genre?: string[];
  director?: string;
  overview?: string;
  posterUrl?: string;
  rating?: number;
}

export interface FavoriteMoviePayload {
  movieId: string;
  title: string;
  year?: number;
  genre?: string[];
  director?: string;
  posterUrl?: string;
}