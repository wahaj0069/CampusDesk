import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    useParams
} from "react-router-dom";

import AuthProvider from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layouts/AppLayout";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ReportIncident from "./pages/ReportIncident";
import IncidentList from "./pages/IncidentList";
import IncidentDetails from "./pages/IncidentDetails";
import Users from "./pages/Users";
import Categories from "./pages/Categories";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

import "./App.css";

function IncidentDetailsRoute() {
    const { id } = useParams();

    return <IncidentDetails key={id} />;
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route
                        path="/"
                        element={
                            <Navigate
                                to="/dashboard"
                                replace
                            />
                        }
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route element={<ProtectedRoute />}>
                        <Route element={<AppLayout />}>
                            <Route
                                path="/dashboard"
                                element={<Dashboard />}
                            />

                            <Route
                                path="/incidents"
                                element={
                                    <IncidentList key="all-incidents" />
                                }
                            />

                            <Route
                                path="/incidents/:id"
                                element={<IncidentDetailsRoute />}
                            />

                            <Route
                                path="/report-incident"
                                element={<ReportIncident />}
                            />

                            <Route
                                path="/notifications"
                                element={<Notifications />}
                            />

                            <Route
                                path="/profile"
                                element={<Profile />}
                            />

                            <Route
                                path="/settings"
                                element={<Settings />}
                            />

                            <Route
                                element={
                                    <ProtectedRoute
                                        roles={["technician"]}
                                    />
                                }
                            >
                                <Route
                                    path="/assigned-incidents"
                                    element={
                                        <IncidentList key="assigned-incidents" />
                                    }
                                />
                            </Route>

                            <Route
                                element={
                                    <ProtectedRoute
                                        roles={["admin"]}
                                    />
                                }
                            >
                                <Route
                                    path="/users"
                                    element={<Users />}
                                />

                                <Route
                                    path="/categories"
                                    element={<Categories />}
                                />
                            </Route>
                        </Route>
                    </Route>

                    <Route
                        path="*"
                        element={<NotFound />}
                    />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}