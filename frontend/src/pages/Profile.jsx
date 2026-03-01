import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const Profile = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshPosts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/users/me/posts");
      setPosts(data);
    } catch (error) {
      toast.error("Unable to load your posts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      refreshPosts();
    }
  }, [user?.id]);

  return (
    <section data-testid="profile-page" className="space-y-8">
      <header className="space-y-2">
        <p
          data-testid="profile-kicker"
          className="font-ui text-xs uppercase tracking-[0.25em] text-stone-500"
        >
          Your profile
        </p>
        <h1 data-testid="profile-title" className="font-heading text-4xl text-stone-950">
          {user?.name}
        </h1>
        <p data-testid="profile-email" className="text-stone-600">
          {user?.email}
        </p>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 data-testid="profile-posts-title" className="font-heading text-2xl text-stone-900">
            Your posts
          </h2>
          <Button
            data-testid="profile-refresh-button"
            variant="outline"
            size="sm"
            onClick={refreshPosts}
            disabled={loading}
          >
            Refresh posts
          </Button>
        </div>
        {loading ? (
          <p data-testid="profile-posts-loading" className="text-stone-500">
            Loading your posts...
          </p>
        ) : posts.length === 0 ? (
          <p data-testid="profile-posts-empty" className="text-stone-500">
            You have not posted yet.
          </p>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <article
                key={post.id}
                data-testid={`profile-post-${post.id}`}
                className="border border-stone-200 bg-white p-5"
              >
                <Link
                  data-testid={`profile-post-book-link-${post.id}`}
                  to={`/books/${post.book_id}`}
                  className="font-heading text-xl text-stone-950 hover:text-stone-700"
                >
                  {post.book_title}
                </Link>
                <p
                  data-testid={`profile-post-book-genre-${post.id}`}
                  className="font-ui text-xs uppercase tracking-wider text-stone-500"
                >
                  {post.book_genre}
                </p>
                <p data-testid={`profile-post-content-${post.id}`} className="mt-2 text-stone-700">
                  {post.content}
                </p>
                <p
                  data-testid={`profile-post-score-${post.id}`}
                  className="mt-3 font-ui text-xs uppercase tracking-wider text-stone-500"
                >
                  Score {post.vote_score}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
};

export default Profile;