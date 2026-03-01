import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const genres = ["Philosophy", "Fiction", "Psychology", "Law"];

const GenreSelect = () =\u003e {
  const navigate = useNavigate();

  const handleSelect = (genre) =\u003e {
    localStorage.setItem("readerdebate_genre", genre);
    navigate("/");
  };

  return (
    
  );
};

export default GenreSelect;