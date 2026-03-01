import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const genres = ["Philosophy", "Fiction", "Psychology", "Law"];

const BookCreate = () => {
  const [form, setForm] = useState({ title: "", author: "", genre: genres[0] });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/books", form);
      toast.success("Book page created.");
      navigate(`/books/${data.id}`);
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to create book.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section data-testid="create-book-page" className="space-y-8">
      <header className="space-y-3">
        <p
          data-testid="create-book-kicker"
          className="font-ui text-xs uppercase tracking-[0.25em] text-stone-500"
        >
          New book page
        </p>
        <h1 data-testid="create-book-title" className="font-heading text-4xl text-stone-950">
          Introduce a book to the community.
        </h1>
        <p data-testid="create-book-subtitle" className="text-lg text-stone-600">
          We will generate a 120-word summary and three discussion questions once you submit.
        </p>
      </header>

      <form data-testid="create-book-form" className="space-y-6" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label
            data-testid="create-book-title-label"
            className="font-ui text-xs uppercase tracking-wider text-stone-500"
          >
            Title
          </label>
          <Input
            data-testid="create-book-title-input"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="The Republic"
            required
          />
        </div>
        <div className="space-y-2">
          <label
            data-testid="create-book-author-label"
            className="font-ui text-xs uppercase tracking-wider text-stone-500"
          >
            Author
          </label>
          <Input
            data-testid="create-book-author-input"
            name="author"
            value={form.author}
            onChange={handleChange}
            placeholder="Plato"
            required
          />
        </div>
        <div className="space-y-2">
          <label
            data-testid="create-book-genre-label"
            className="font-ui text-xs uppercase tracking-wider text-stone-500"
          >
            Genre
          </label>
          <select
            data-testid="create-book-genre-select"
            name="genre"
            value={form.genre}
            onChange={handleChange}
            className="h-11 w-full rounded-none border border-stone-300 bg-white px-3 py-2 font-ui text-sm uppercase tracking-wider text-stone-700"
          >
            {genres.map((genre) => (
              <option key={genre} value={genre} data-testid={`create-book-genre-option-${genre.toLowerCase()}`}>
                {genre}
              </option>
            ))}
          </select>
        </div>
        <Button data-testid="create-book-submit-button" type="submit" disabled={loading}>
          {loading ? "Generating..." : "Create book page"}
        </Button>
      </form>
    </section>
  );
};

export default BookCreate;