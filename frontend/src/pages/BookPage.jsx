import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";

const BookPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [book, setBook] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState("");

  const fetchBook = async () => {
    try {
      const [bookRes, postsRes] = await Promise.all([
        api.get(`/books/${id}`),
        api.get(`/books/${id}/posts`),
      ]);
      setBook(bookRes.data);
      setPosts(postsRes.data);
    } catch (error) {
      toast.error("Unable to load the book page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBook();
  }, [id]);

  const handleCreatePost = async (event) => {
    event.preventDefault();
    if (!newPost.trim()) {
      return;
    }
    try {
      const { data } = await api.post(`/books/${id}/posts`, { content: newPost });
      setPosts((prev) => {
        const updated = [data, ...prev];
        return updated.sort((a, b) => b.vote_score - a.vote_score);
      });
      setNewPost("");
      toast.success("Post published.");
    } catch (error) {
      toast.error("Unable to publish post.");
    }
  };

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

  const startEdit = (post) => {
    setEditingId(post.id);
    setEditingContent(post.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingContent("");
  };

  const handleSaveEdit = async (postId) => {
    if (!editingContent.trim()) {
      return;
    }
    try {
      const { data } = await api.patch(`/posts/${postId}`, { content: editingContent });
      setPosts((prev) => prev.map((post) => (post.id === postId ? data : post)));
      setEditingId(null);
      setEditingContent("");
      toast.success("Post updated.");
    } catch (error) {
      toast.error("Unable to update post.");
    }
  };

  if (loading) {
    return (
      <div data-testid="book-loading" className="text-stone-500">
        Loading book...
      </div>
    );
  }

  if (!book) {
    return (
      <div data-testid="book-not-found" className="text-stone-500">
        Book not found.
      </div>
    );
  }

  return (
    <section data-testid="book-page" className="space-y-10">
      <header className="space-y-3">
        <p
          data-testid="book-genre"
          className="font-ui text-xs uppercase tracking-[0.25em] text-stone-500"
        >
          {book.genre}
        </p>
        <h1 data-testid="book-title" className="font-heading text-4xl text-stone-950">
          {book.title}
        </h1>
        <p data-testid="book-author" className="text-lg text-stone-600">
          {book.author}
        </p>
      </header>

      <section className="space-y-4">
        <h2 data-testid="ai-summary-title" className="font-heading text-2xl text-stone-900">
          AI Summary
        </h2>
        <div
          data-testid="ai-summary-card"
          className="bg-stone-100/70 border-l-4 border-stone-800 p-6 text-stone-700"
        >
          {book.ai_summary}
        </div>
      </section>

      <section className="space-y-4">
        <h2 data-testid="ai-questions-title" className="font-heading text-2xl text-stone-900">
          Discussion questions
        </h2>
        <ul className="space-y-3">
          {(book.ai_questions || []).map((question, index) => (
            <li
              key={question}
              data-testid={`ai-question-${index}`}
              className="border border-stone-200 bg-white p-4 text-stone-700"
            >
              {question}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 data-testid="book-posts-title" className="font-heading text-2xl text-stone-900">
          Discussion posts
        </h2>
        <form data-testid="book-post-form" className="space-y-3" onSubmit={handleCreatePost}>
          <Textarea
            data-testid="book-post-input"
            value={newPost}
            onChange={(event) => setNewPost(event.target.value)}
            placeholder="Write your point of view."
            className="min-h-[120px]"
          />
          <Button data-testid="book-post-submit" type="submit">
            Publish post
          </Button>
        </form>

        <div className="space-y-6">
          {posts.length === 0 ? (
            <p data-testid="book-posts-empty" className="text-stone-500">
              No posts yet. Start the discussion.
            </p>
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                data-testid={`book-post-${post.id}`}
                className="border-b border-stone-200 pb-6"
              >
                <p
                  data-testid={`book-post-author-${post.id}`}
                  className="font-ui text-xs uppercase tracking-wider text-stone-500"
                >
                  {post.user_name}
                </p>
                {editingId === post.id ? (
                  <div className="space-y-3">
                    <Textarea
                      data-testid={`book-post-edit-input-${post.id}`}
                      value={editingContent}
                      onChange={(event) => setEditingContent(event.target.value)}
                      className="min-h-[120px]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        data-testid={`book-post-edit-save-${post.id}`}
                        type="button"
                        onClick={() => handleSaveEdit(post.id)}
                      >
                        Save changes
                      </Button>
                      <Button
                        data-testid={`book-post-edit-cancel-${post.id}`}
                        variant="outline"
                        type="button"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p data-testid={`book-post-content-${post.id}`} className="mt-2 text-stone-700">
                    {post.content}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    data-testid={`book-post-upvote-${post.id}`}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleVote(post.id, 1)}
                  >
                    Upvote
                  </Button>
                  <Button
                    data-testid={`book-post-downvote-${post.id}`}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleVote(post.id, -1)}
                  >
                    Downvote
                  </Button>
                  <span
                    data-testid={`book-post-score-${post.id}`}
                    className="font-ui text-xs uppercase tracking-wider text-stone-500"
                  >
                    Score {post.vote_score}
                  </span>
                  {post.user_id === user?.id && editingId !== post.id && (
                    <Button
                      data-testid={`book-post-edit-${post.id}`}
                      variant="outline"
                      size="sm"
                      onClick={() => startEdit(post)}
                    >
                      Edit
                    </Button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </section>
  );
};

export default BookPage;