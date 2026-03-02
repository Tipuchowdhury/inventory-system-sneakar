import React, { useState, useEffect } from "react";
import "./Dashboard.css";
import DropCard from "./DropCard";
import { getDrops } from "../services/api";
import {
  connectSocket,
  onStockUpdate,
  onActivityUpdate,
  onReserveSuccess,
  onReserveError,
  onPurchaseSuccess,
  onPurchaseError,
  onCancelReservationSuccess,
} from "../services/socket";
import { toast } from "react-toastify";

const Dashboard = ({ userId, userReservation, setUserReservation }) => {
  console.log(userId, userReservation);
  const [drops, setDrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    connectSocket();

    const fetchDrops = async () => {
      try {
        const data = await getDrops();
        setDrops(data);
        setLoading(false);
      } catch (err) {
        setError("Failed to fetch drops");
        setLoading(false);
        toast.error("Failed to fetch drops");
      }
    };

    fetchDrops();

    const unsubscribeStockUpdate = onStockUpdate((updatedDrop) => {
      setDrops((prevDrops) =>
        prevDrops.map((drop) =>
          drop.id === updatedDrop.id ? updatedDrop : drop,
        ),
      );
    });

    const unsubscribeActivityUpdate = onActivityUpdate(
      ({ dropId, username }) => {
        setDrops((prevDrops) =>
          prevDrops.map((drop) => {
            if (drop.id === dropId) {
              const updated = { ...drop };
              if (!updated.topPurchasers) {
                updated.topPurchasers = [];
              }
              updated.topPurchasers = [
                username,
                ...updated.topPurchasers.slice(0, 2),
              ];
              return updated;
            }
            return drop;
          }),
        );
      },
    );

    const unsubscribeReserveSuccess = onReserveSuccess((data) => {
      console.log(
        "[Dashboard] Reserve:success event received with data:",
        data,
      );
      if (data && data.dropId) {
        console.log(
          "[Dashboard] Setting userReservation with dropId:",
          data.dropId,
        );
        setUserReservation({
          reservationId: data.reservationId,
          expiresAt: data.expiresAt,
          dropId: data.dropId,
        });
      } else {
        console.warn("[Dashboard] reserve:success event missing dropId:", data);
      }
      toast.success("Reservation successful!");
    });

    const unsubscribeReserveError = onReserveError(({ error }) => {
      toast.error(`Reservation failed: ${error}`);
    });

    const unsubscribePurchaseSuccess = onPurchaseSuccess(
      ({ purchaseId, dropId }) => {
        setUserReservation((current) =>
          current && current.dropId === dropId ? null : current,
        );
        toast.success("Purchase successful!");
      },
    );

    // Listen for purchase errors
    const unsubscribePurchaseError = onPurchaseError(({ error }) => {
      toast.error(`Purchase failed: ${error}`);
    });

    const unsubscribeCancelSuccess = onCancelReservationSuccess(
      ({ dropId }) => {
        setUserReservation((current) =>
          current && current.dropId === dropId ? null : current,
        );
        toast.info("Reservation cancelled");
      },
    );

    return () => {
      unsubscribeStockUpdate();
      unsubscribeActivityUpdate();
      unsubscribeReserveSuccess();
      unsubscribeReserveError();
      unsubscribePurchaseSuccess();
      unsubscribePurchaseError();
      unsubscribeCancelSuccess();
    };
  }, [setUserReservation]);

  useEffect(() => {
    if (!userReservation) return;
    const expiresAt = new Date(userReservation.expiresAt);
    const now = new Date();
    const ms = expiresAt - now;
    if (ms <= 0) {
      setUserReservation(null);
      return;
    }
    const timer = setTimeout(() => {
      setUserReservation(null);
      toast.info("Reservation expired");
    }, ms);
    return () => clearTimeout(timer);
  }, [userReservation, setUserReservation]);

  if (loading) {
    return (
      <div className="dashboard loading">
        <p>Loading drops...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard error">
        <p>{error}</p>
      </div>
    );
  }

  console.log(drops);
  return (
    <div className="dashboard">
      <h1>Limited Edition Sneaker Drops</h1>
      <div className="drops-grid">
        {drops.map((drop) => (
          <DropCard
            key={drop.id}
            drop={drop}
            userId={userId}
            userReservation={userReservation}
            setUserReservation={setUserReservation}
            topPurchasers={drop.topPurchasers || []}
          />
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
