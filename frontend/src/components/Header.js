import React, { useState } from 'react';
import './Header.css';
import { createUser } from '../services/api';
import { toast } from 'react-toastify';

const Header = ({ userId, username, onUserSet }) => {
  const [tempUsername, setTempUsername] = useState(username || '');
  const [tempEmail, setTempEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(!userId);

  const handleSetUser = async () => {
    if (!tempUsername.trim() || !tempEmail.trim()) {
      toast.error('Please enter username and email');
      return;
    }

    setLoading(true);
    try {
      const user = await createUser(tempUsername, tempEmail);
      onUserSet(user.id, tempUsername);
      setShowForm(false);
      toast.success(`Welcome, ${tempUsername}!`);
    } catch (error) {
      toast.error('Failed to set user information');
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="header">
      <div className="header-content">
        <div>
          <h1 className="logo">🔥 Sneaker Drop</h1>
          <p className="tagline">Real-Time Limited Edition Inventory</p>
        </div>

        {showForm ? (
          <div className="user-form">
            <input
              type="text"
              placeholder="Username"
              value={tempUsername}
              onChange={(e) => setTempUsername(e.target.value)}
              disabled={loading}
            />
            <input
              type="email"
              placeholder="Email"
              value={tempEmail}
              onChange={(e) => setTempEmail(e.target.value)}
              disabled={loading}
            />
            <button
              onClick={handleSetUser}
              disabled={loading}
              className="btn-set-user"
            >
              {loading ? 'Setting...' : 'Enter'}
            </button>
          </div>
        ) : (
          <div className="user-info">
            <span>Welcome, <strong>{username}</strong></span>
            <button
              onClick={() => {
                setShowForm(true);
                setTempUsername('');
                setTempEmail('');
              }}
              className="btn-switch-user"
            >
              Switch User
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
