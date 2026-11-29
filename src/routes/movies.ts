import { Request, Response, Router } from "express";
import { FavoriteMovie } from "../models/FavoriteMovie";
import { searchMoviesFromTmdb } from "../services/tmdb.service";
import { FavoriteMoviePayload, MovieSearchQuery } from "../types/movie";

const router = Router();

// GET /api/movies/search?query=&genre=&year=&director=
router.get(
  "/search",
  async (req: Request<{}, {}, {}, MovieSearchQuery>, res: Response) => {
    try {
      const { query, genre, year, director } = req.query;
      const results = await searchMoviesFromTmdb({
        query,
        genre,
        year,
        director,
      });

      res.status(200).json({ count: results.length, results });
    } catch (error) {
      console.error("Error searching movies via TMDB:", error);
      res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to search movies from TMDB",
      });
    }
  }
);

// GET /api/movies/favorites
router.get("/favorites", async (_req: Request, res: Response) => {
  try {
    const favorites = await FavoriteMovie.find({ isFavorite: true }).sort({
      createdAt: -1,
    });
    res.status(200).json(favorites);
  } catch (error) {
    console.error("Error fetching favorites:", error);
    res.status(500).json({ message: "Failed to fetch favorite movies" });
  }
});

// POST /api/movies/favorites
router.post(
  "/favorites",
  async (req: Request<{}, {}, FavoriteMoviePayload>, res: Response) => {
    try {
      const { movieId, title, year, genre, director, posterUrl } = req.body;

      if (!movieId || !title) {
        res.status(400).json({ message: "movieId and title are required" });
        return;
      }

      const saved = await FavoriteMovie.findOneAndUpdate(
        { movieId },
        {
          movieId,
          title,
          year,
          genre: genre ?? [],
          director,
          posterUrl,
          isFavorite: true,
        },
        { new: true, upsert: true, runValidators: true }
      );

      res.status(201).json(saved);
    } catch (error) {
      console.error("Error saving favorite movie:", error);
      res.status(500).json({ message: "Failed to save favorite movie" });
    }
  }
);

// PATCH /api/movies/favorites/:movieId/toggle
router.patch(
  "/favorites/:movieId/toggle",
  async (req: Request<{ movieId: string }>, res: Response) => {
    try {
      const { movieId } = req.params;
      const existing = await FavoriteMovie.findOne({ movieId });

      if (!existing) {
        res.status(404).json({ message: "Movie not found in favorites" });
        return;
      }

      existing.isFavorite = !existing.isFavorite;
      await existing.save();

      res.status(200).json(existing);
    } catch (error) {
      console.error("Error toggling favorite:", error);
      res.status(500).json({ message: "Failed to toggle favorite status" });
    }
  }
);

// DELETE /api/movies/favorites/:movieId
router.delete(
  "/favorites/:movieId",
  async (req: Request<{ movieId: string }>, res: Response) => {
    try {
      const { movieId } = req.params;
      const deleted = await FavoriteMovie.findOneAndDelete({ movieId });

      if (!deleted) {
        res.status(404).json({ message: "Favorite movie not found" });
        return;
      }

      res.status(200).json({ message: "Removed from favorites", movieId });
    } catch (error) {
      console.error("Error deleting favorite:", error);
      res.status(500).json({ message: "Failed to remove favorite movie" });
    }
  }
);

export default router;