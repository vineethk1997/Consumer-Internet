import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "@/pages/Login";
import GenreSelect from "@/pages/GenreSelect";
import Home from "@/pages/Home";
import BookCreate from "@/pages/BookCreate";
import BookPage from "@/pages/BookPage";
import Profile from "@/pages/Profile";

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/genres" element={<GenreSelect />} />
              <Route path="/" element={<Home />} />
              <Route path="/books/new" element={<BookCreate />} />
              <Route path="/books/:id" element={<BookPage />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </div>
  );
}

export default App;
