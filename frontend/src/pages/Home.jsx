import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";

const heroImage =
  "https://images.unsplash.com/photo-1758968551476-b04c69e56ba3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2OTF8MHwxfHNlYXJjaHwzfHxjb3p5JTIwcmVhZGluZyUyMG5vb2slMjBsaWJyYXJ5JTIwYWVzdGhldGljJTIwbWluaW1hbHxlbnwwfHx8fDE3NzIzNDc3NjN8MA&ixlib=rb-4.1.0&q=85";

const Home = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [genre, setGenre] = useState("");
  const navigate = useNavigate();

  const fetchFeed = async (activeGenre) => {
    setLoading(true);
    try {
      const { data } = await api.get("/feed", { params: { genre: activeGenre } });
      setPosts(data);
    } catch (error) {
      toast.error("Unable to load the feed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedGenre = localStorage.getItem("readerdebate_genre");
    if (!storedGenre) {
      navigate("/genres");
      return;
    }
    setGenre(storedGenre);
  }, [navigate]);

  useEffect(() => {
    if (genre) {
      fetchFeed(genre);
    }
  }, [genre]);

  const handleVote = async (postId, value) => {
    try {
      const { data } = await api.post(`/posts/${postId}/vote`, { value });
      setPosts((prev) => {
        const updated = prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                upvotes_count: data.upvotes_count,
                downvotes_count: data.downvotes_count,
                vote_score: data.vote_score,
              }
            : post
        );
        return updated.sort((a, b) => b.vote_score - a.vote_score);
      });
    } catch (error) {
      toast.error("Unable to register your vote.");
    }
  };

  return (
    <section data-testid="home-feed" className="space-y-10">
      <header className="space-y-6">
        <div className="space-y-3">
          <p
            data-testid="home-kicker"
            className="font-ui text-xs uppercase tracking-[0.25em] text-stone-500"
          >
            {genre} community
          </p>
          <h1 data-testid="home-title" className="font-heading text-4xl text-stone-950">
            The most debated pages in {genre}.
          </h1>
          <p data-testid="home-subtitle" className="text-lg text-stone-600">
            Vote the best arguments upward. Change genres anytime from the navigation.
          </p>
        </div>
        <div className="overflow-hidden border border-stone-200 bg-white">
          <img
            data-testid="home-hero-image"
            src={heroImage}
            alt="Reading nook"
            className="h-56 w-full object-cover"
          />
          <div className="flex flex-col gap-3 p-6">
            <p data-testid="home-hero-caption" className="text-stone-600">
              Start a new book page and let the AI provide the first summary.
            </p>
            <Button data-testid="home-create-book-button" onClick={() => navigate("/books/new")}>
              Create a book page
            </Button>
          </div>
        </div>
      </header>

      <div className="space-y-6">
        <h2 data-testid="home-feed-title" className="font-heading text-2xl text-stone-900">
          Ranked discussions
        </h2>
        {loading ? (
          <p data-testid="home-loading" className="text-stone-500">
            Loading debates...
          </p>
        ) : posts.length === 0 ? (
          <div
            data-testid="home-empty-state"
            className="flex flex-col gap-3 border border-dashed border-stone-300 bg-white p-8 text-stone-600"
          >
            <p data-testid="home-empty-text">There are no discussions yet. Be the first to post.</p>
            <Button data-testid="home-empty-create-button" onClick={() => navigate("/books/new")}>
              Add a book
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                data-testid={`feed-post-${post.id}`}
                className="border-b border-stone-200 pb-6"
              >
                <div className="space-y-2">
                  <Link
                    to={`/books/${post.book_id}`}
                    data-testid={`feed-post-book-link-${post.id}`}
                    className="font-heading text-2xl text-stone-950 hover:text-stone-700"
                  >
                    {post.book_title}
                  </Link>
                  <p
                    data-testid={`feed-post-book-meta-${post.id}`}
                    className="font-ui text-xs uppercase tracking-wider text-stone-500"
                  >
                    {post.book_author} · {post.book_genre}
                  </p>
                  <p data-testid={`feed-post-content-${post.id}`} className="text-stone-700">
                    {post.content}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    data-testid={`feed-post-upvote-${post.id}`}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleVote(post.id, 1)}
                  >
                    Upvote
                  </Button>
                  <Button
                    data-testid={`feed-post-downvote-${post.id}`}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleVote(post.id, -1)}
                  >
                    Downvote
                  </Button>
                  <span
                    data-testid={`feed-post-score-${post.id}`}
                    className="font-ui text-xs uppercase tracking-wider text-stone-500"
                  >
                    Score {post.vote_score}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Home;