import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import {lazy,Suspense} from "react"; import LoadingState from "./components/LoadingState"; const DashboardPage=lazy(()=>import("./pages/DashboardPage"));
import FeedbackPage from "./pages/FeedbackPage";
import LoginPage from "./pages/LoginPage";
import TrackFeedbackPage from "./pages/TrackFeedbackPage";
export default function App() {
  return (
    <Suspense fallback={<LoadingState/>}><Routes>
      <Route path="/f/:code" element={<FeedbackPage />} />
      <Route path="/track" element={<TrackFeedbackPage />} />
      <Route path="/track/:reference" element={<TrackFeedbackPage />} />
      <Route
        path="/login"
        element={<LoginPage />}
      />
      <Route
        path="/manage/*"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/manage" replace />} />
    </Routes></Suspense>
  );
}

