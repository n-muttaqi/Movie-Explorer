import { Schema } from "mongoose";

export interface IFavoriteMovie {
  movieId: string;
  title: string;
  year?: number;
  genre: string[];
  director?: string;
  posterUrl?: string;
  isFavorite: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export const favoriteMovieSchema = new Schema<IFavoriteMovie>(
  {
    movieId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: Number,
    },
    genre: {
      type: [String],
      default: [],
    },
    director: {
      type: String,
      trim: true,
    },
    posterUrl: {
      type: String,
      trim: true,
    },
    isFavorite: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);