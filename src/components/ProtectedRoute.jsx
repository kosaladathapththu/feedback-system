import {cloneElement} from "react"
import { Navigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import LoadingState from "./LoadingState";
export default function ProtectedRoute({ children }) {
  const user = useAuth();
  if (user === undefined) return <LoadingState label="Opening dashboard…" />;
  return user ? cloneElement(children,{user}) : <Navigate to="/login" replace />;
}
