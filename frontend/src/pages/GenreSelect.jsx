import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const genres = ["Philosophy", "Fiction", "Psychology", "Law"];

const GenreSelect = () => {
  const navigate = useNavigate();

  const handleSelect = (genre) => {
    localStorage.setItem("readerdebate_genre", genre);
    navigate("/");
  };

  return (
    <section data-testid="genre-selection-page" className="space-y-8">
      <header className="space-y-3">
        <p
          data-testid="genre-selection-kicker"
          className="font-ui text-xs uppercase tracking-[0.25em] text-stone-500"
        >
          Choose a community
        </p>
        <h1 data-testid="genre-selection-title" className="font-heading text-4xl text-stone-950">
          Pick a genre to join.
        </h1>
        <p data-testid="genre-selection-subtitle" className="text-lg text-stone-600">
          Your home feed will be ranked by votes within this community.
        </p>
      </header>
      <div className="flex flex-col gap-4">
        {genres.map((genre) => (
          <div
            key={genre}
            data-testid={`genre-card-${genre.toLowerCase()}`}
            className="flex flex-col gap-3 border border-stone-200 bg-white p-6"
          >
            <h2
              data-testid={`genre-title-${genre.toLowerCase()}`}
              className="font-heading text-2xl text-stone-900"
            >
              {genre}
            </h2>
            <p
              data-testid={`genre-description-${genre.toLowerCase()}`}
              className="text-stone-600"
            >
              Join readers debating the most vital {genre.toLowerCase()} works.
            </p>
            <Button
              data-testid={`genre-select-button-${genre.toLowerCase()}`}
              variant="outline"
              onClick={() => handleSelect(genre)}
            >
              Enter {genre}
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default GenreSelect;