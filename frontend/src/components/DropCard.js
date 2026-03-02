import React, { useState } from "react";
import "./DropCard.css";
import { reserve, purchase, cancelReservation } from "../services/socket";

const DropCard = ({
  drop,
  userId,
  userReservation,
  setUserReservation,
  onReserveClick,
  onPurchaseClick,
  onCancelClick,
  topPurchasers = [],
}) => {
  const [loading, setLoading] = useState(false);
  console.log(userReservation);
  const hasReservation = userReservation && userReservation.dropId === drop.id;
  console.log(hasReservation);
  const stockPercentage =
    ((drop.totalStock - drop.availableStock) / drop.totalStock) * 100;

  const handleReserve = async () => {
    if (!userId) {
      alert("Please set your username first");
      return;
    }
    console.log(
      "[DropCard] handleReserve called - userId:",
      userId,
      "dropId:",
      drop.id,
    );
    setLoading(true);
    reserve(userId, drop.id);

    setTimeout(() => setLoading(false), 500);
  };

  const handlePurchase = async () => {
    if (!userReservation || userReservation.dropId !== drop.id) {
      alert("No active reservation");
      return;
    }
    setLoading(true);
    purchase(userId, drop.id);
    if (setUserReservation) {
      setUserReservation(null);
    }
    setTimeout(() => setLoading(false), 500);
  };

  const handleCancel = async () => {
    setLoading(true);
    cancelReservation(userId, drop.id);
    if (setUserReservation) {
      setUserReservation(null);
    }
    setTimeout(() => setLoading(false), 500);
  };

  return (
    <div className="drop-card">
      <div className="drop-header">
        <h2>{drop.name}</h2>
        <p className="price">${drop.price.toFixed(2)}</p>
      </div>

      <div className="stock-info">
        <div className="stock-bar">
          <div
            className="stock-filled"
            style={{ width: `${stockPercentage}%` }}
          />
        </div>
        <p className="stock-text">
          {drop.availableStock} / {drop.totalStock} available
        </p>
      </div>

      {topPurchasers && topPurchasers.length > 0 && (
        <div className="purchasers">
          <p className="purchasers-label">Recent Buyers:</p>
          <ul className="purchasers-list">
            {topPurchasers.map((username, idx) => (
              <li key={idx}>{username}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="actions">
        {!hasReservation ? (
          <button
            className="btn btn-primary"
            onClick={handleReserve}
            disabled={loading || drop.availableStock === 0}
          >
            {loading ? "Reserving..." : "Reserve"}
          </button>
        ) : (
          <div className="reserved-actions">
            <button
              className="btn btn-success"
              onClick={handlePurchase}
              disabled={loading}
            >
              {loading ? "Processing..." : "Complete Purchase"}
            </button>
            <button
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel Reservation
            </button>
            <p className="reservation-timer">
              Expires:{" "}
              {new Date(userReservation.expiresAt).toLocaleTimeString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DropCard;
