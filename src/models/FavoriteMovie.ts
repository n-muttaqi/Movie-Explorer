import mongoose, { HydratedDocument } from "mongoose";
import { favoriteMovieSchema, IFavoriteMovie } from "../schemas/favoriteMovie.schema";

export type FavoriteMovieDocument = HydratedDocument<IFavoriteMovie>;

export const FavoriteMovie = mongoose.model<IFavoriteMovie>(
  "FavoriteMovie",
  favoriteMovieSchema
);