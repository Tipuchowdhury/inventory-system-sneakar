import React, { useState, useEffect } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import { getUser } from "./services/api";

const App = () => {
  const [userId, setUserId] = useState(null);
  const [username, setUsername] = useState("");
  const [userReservation, setUserReservation] = useState(null);

  useEffect(() => {
    const savedUserId = localStorage.getItem("userId");
    const savedUsername = localStorage.getItem("username");
    if (savedUserId) {
      setUserId(savedUserId);
      setUsername(savedUsername);
    }
  }, []);

  useEffect(() => {
    const loadReservation = async () => {
      if (!userId) {
        setUserReservation(null);
        return;
      }
      try {
        console.log("[App] Fetching user with ID:", userId);
        const user = await getUser(userId);
        console.log("[App] User data received:", user);

        if (!user || !user.reservations) {
          console.log("[App] No reservations array found on user object");
          setUserReservation(null);
          return;
        }

        // pick the first active reservation
        const active = user.reservations.find(
          (r) => new Date(r.expiresAt) > new Date(),
        );
        console.log("[App] Active reservation:", active);

        if (active) {
          console.log("[App] Setting reservation:", active);
          setUserReservation({
            reservationId: active.id,
            dropId: active.dropId,
            expiresAt: active.expiresAt,
          });
        } else {
          console.log("[App] No active reservations found");
          setUserReservation(null);
        }
      } catch (err) {
        console.error("[App] Failed to load user details:", err);
        setUserReservation(null);
      }
    };

    loadReservation();
  }, [userId, setUserReservation]);

  const handleUserSet = (newUserId, newUsername) => {
    setUserId(newUserId);
    setUsername(newUsername);
    localStorage.setItem("userId", newUserId);
    localStorage.setItem("username", newUsername);
  };
  console.log(userReservation);
  return (
    <div className="app">
      <Header userId={userId} username={username} onUserSet={handleUserSet} />
      {userId && (
        <main>
          <Dashboard
            userId={userId}
            userReservation={userReservation}
            setUserReservation={setUserReservation}
          />
        </main>
      )}
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </div>
  );
};

export default App;
