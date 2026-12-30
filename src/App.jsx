import { Navigate, Route, Routes, Outlet } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import {lazy,Suspense} from "react"; import LoadingState from "./components/LoadingState"; const DashboardPage=lazy(()=>import("./pages/DashboardPage"));
import FeedbackPage from "./pages/FeedbackPage";
import LoginPage from "./pages/LoginPage";
import TrackFeedbackPage from "./pages/TrackFeedbackPage";
import Brand from "./components/Brand";

function Portal(){
  return <main className="welcome">
    <section className="property">
      <Brand light/>
      <div>
        <p className="eyebrow">Supun Arcade &nbsp; / &nbsp; Guest care</p>
        <h1>Every stay has<br/>a <em>story.</em></h1>
        <p>Follow your feedback from the moment we receive it to the latest update from our team.</p>
      </div>
    </section>
    <section className="entry"><Outlet/></section>
  </main>
}

export default function App() {
  return (
    <Suspense fallback={<LoadingState/>}><Routes>
      <Route path="/f/:code" element={<FeedbackPage />} />
      <Route element={<Portal/>}>
        <Route index element={<TrackFeedbackPage/>}/>
        <Route path="/login" element={<TrackFeedbackPage/>}/>
        <Route path="/track/:reference?" element={<TrackFeedbackPage/>}/>
        <Route path="/staff/login" element={<LoginPage/>}/>
      </Route>
      <Route
        path="/manage/*"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></Suspense>
  );
}

