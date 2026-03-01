import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const Profile = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const { data } = await api.get("/users/me/posts");
        setPosts(data);
      } catch (error) {
        toast.error("Unable to load your posts.");
      } finally {
        setLoading(false);
      }
    };
    loadPosts();
  }, []);

  return (
    
  );
};

export default Profile;