import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function AppLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        function handleEscape(event) {
            if (event.key === "Escape") {
                setSidebarOpen(false);
            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <div className="app-layout">
            <a className="skip-link" href="#main-content">
                Skip to content
            </a>

            {sidebarOpen && (
                <button
                    type="button"
                    className="sidebar-overlay"
                    aria-label="Close navigation"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="main-wrapper">
                <Header
                    sidebarOpen={sidebarOpen}
                    onMenuClick={() => setSidebarOpen(value => !value)}
                />

                <main
                    className="main-content"
                    id="main-content"
                    tabIndex={-1}
                >
                    <Outlet />
                </main>

                <footer className="app-footer">
                    <span>
                        © {new Date().getFullYear()} CampusDesk
                    </span>

                    <span>
                        Campus IT Service & Incident Management
                    </span>

                    <span>Developed by Wahaj Ibn E Zahid</span>
                </footer>
            </div>
        </div>
    );
}