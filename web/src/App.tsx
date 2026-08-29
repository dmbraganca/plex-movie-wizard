import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import JoinPage from "./pages/join";
import AdminPage from "./pages/admin";
import GalleryPage from "./pages/gallery";
import SubmissionDetailPage from "./pages/gallery/SubmissionDetail";

export default function App() {
  return (
    <>
      <nav>
        <NavLink to="/gallery" className={({ isActive }) => (isActive ? "active" : "")}>
          Gallery
        </NavLink>
        <NavLink to="/join" className={({ isActive }) => (isActive ? "active" : "")}>
          Join
        </NavLink>
        <NavLink to="/admin" className={({ isActive }) => (isActive ? "active" : "")}>
          Admin
        </NavLink>
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/gallery" replace />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/gallery/:submissionId" element={<SubmissionDetailPage />} />
        </Routes>
      </div>
    </>
  );
}
