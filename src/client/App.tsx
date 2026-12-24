import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { CreatePage } from "./pages/CreatePage";
import { WorkViewPage } from "./pages/WorkViewPage";
import { StudioAccessGate } from "./components/StudioAccessGate";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Shared gift links stay directly accessible to recipients */}
        <Route path="/w/:id" element={<WorkViewPage />} />

        {/* Main gallery, studio editor & demos require the owner secret key */}
        <Route
          path="/"
          element={
            <StudioAccessGate>
              <HomePage />
            </StudioAccessGate>
          }
        />
        <Route
          path="/create"
          element={
            <StudioAccessGate>
              <CreatePage />
            </StudioAccessGate>
          }
        />
        <Route
          path="/create/:templateId"
          element={
            <StudioAccessGate>
              <CreatePage />
            </StudioAccessGate>
          }
        />
        <Route
          path="/demo/:templateId"
          element={
            <StudioAccessGate>
              <WorkViewPage demoMode />
            </StudioAccessGate>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
