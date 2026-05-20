import React, { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";
import "./App.css";

export default function App() {
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState("");
  const [loading, setLoading] = useState(false);
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState({});

  // Fetch all posts
  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("*, comments(*)")
      .order("created_at", { ascending: false });
    if (error) console.error("Error fetching posts:", error);
    else setPosts(data);
  };

  // Add new post
  const handlePost = async () => {
    if (!newPost.trim()) return;
    setLoading(true);
    const { error } = await supabase.from("posts").insert([{ content: newPost, likes: 0 }]);
    if (!error) {
      setNewPost("");
      fetchPosts();
    }
    setLoading(false);
  };

  // Like post
  const handleLike = async (postId, currentLikes) => {
    const { error } = await supabase
      .from("posts")
      .update({ likes: currentLikes + 1 })
      .eq("id", postId);
    if (!error) fetchPosts();
  };

  // Share post
  const handleShare = async (content) => {
    if (navigator.share) {
      await navigator.share({
        title: "Shared from My Social App",
        text: content,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(content);
      alert("📋 Copied post to clipboard!");
    }
  };

  // Toggle comment visibility
  const toggleComments = (postId) => {
    setComments((prev) => ({
      ...prev,
      [postId]: prev[postId] ? null : true,
    }));
  };

  // Add comment
  const handleAddComment = async (postId) => {
    const text = newComment[postId]?.trim();
    if (!text) return;
    const { error } = await supabase.from("comments").insert([{ post_id: postId, text }]);
    if (!error) {
      setNewComment((prev) => ({ ...prev, [postId]: "" }));
      fetchPosts();
    }
  };

  return (
    <div className="app-container">
      <h1 className="app-title">🌐 My Social App</h1>

      <div className="post-creator">
        <textarea
          placeholder="What's on your mind?"
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
        ></textarea>
        <button onClick={handlePost} disabled={loading}>
          {loading ? "Posting..." : "Post"}
        </button>
      </div>

      <div className="posts-section">
        {posts.length === 0 ? (
          <p className="no-posts">No posts yet. Be the first one!</p>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="post-card">
              <p className="post-content">{post.content}</p>
              <div className="post-actions">
                <button onClick={() => handleLike(post.id, post.likes)}>
                  👍 Like ({post.likes})
                </button>
                <button onClick={() => toggleComments(post.id)}>
                  💬 Comments
                </button>
                <button onClick={() => handleShare(post.content)}>🔗 Share</button>
              </div>

              {comments[post.id] && (
                <div className="comments-section">
                  <div className="comments-list">
                    {post.comments && post.comments.length > 0 ? (
                      post.comments.map((c) => (
                        <p key={c.id} className="comment">
                          💭 {c.text}
                        </p>
                      ))
                    ) : (
                      <p className="no-comments">No comments yet.</p>
                    )}
                  </div>

                  <div className="comment-input">
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={newComment[post.id] || ""}
                      onChange={(e) =>
                        setNewComment((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                    />
                    <button onClick={() => handleAddComment(post.id)}>Send</button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
