import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const genres = ["Philosophy", "Fiction", "Psychology", "Law"];

const BookCreate = () =\u003e {
  const [form, setForm] = useState({ title: "", author: "", genre: genres[0] });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) =\u003e {
    setForm((prev) =\u003e ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) =\u003e {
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
    
  );
};

export default BookCreate;