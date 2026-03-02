# Real-Time Sneaker Drop Inventory System

A full-stack real-time inventory management system for limited edition sneaker drops. This system prevents overselling through atomic database transactions and provides real-time stock updates using WebSockets.

## Features

✅ **Real-Time Stock Updates** - All clients see inventory changes instantly via WebSockets  
✅ **Atomic Reservations** - Prevents overselling even with 1000 concurrent requests  
✅ **60-Second Expiry** - Unreserved items automatically return to stock  
✅ **Activity Feed** - Shows top 3 most recent purchasers per drop  
✅ **User Reservations** - Track who reserved what and when  
✅ **Clean Architecture** - Separated frontend, backend, and clear data flow

### 1. Database Setup

First, create a PostgreSQL database:

```bash
createdb sneaker_drop_db
```

### 2. Backend Setup

```bash
cd backend

# Copy environment template
cp .env.example .env

# Edit .env and set your DATABASE_URL
# DATABASE_URL="postgresql://user:password@localhost:5432/sneaker_drop_db"

# Install dependencies
npm install

# Run migrations to create tables
npx prisma migrate dev --name init

# (Optional) Seed with sample data
npx prisma db seed

# Start the server
node server.js
```

Backend will be running at `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend

# Copy environment template
cp .env.example .env

# Install dependencies
npm install

# Start the dev server
npm start
```

Frontend will open at `http://localhost:3000`

### 4. Test the System

1. Open `http://localhost:3000` in your browser
2. Enter a username and email to log in
3. Open the same app in another browser tab or incognito window
4. Try reserving the same item from both tabs - only one should succeed!
5. Check real-time stock updates across all open tabs

## How It Works

### Atomic Reservation System

When a user clicks "Reserve", the backend:

1. **Checks** if stock is available (inside a database transaction)
2. **Decrements** `availableStock` by 1
3. **Increments** `reservedStock` by 1
4. **Creates** a reservation record with 60-second expiry
5. **Broadcasts** updated stock to all connected clients

If 100 users click "Reserve" simultaneously for the last item:

- Database transaction ensures only 1 succeeds
- Other 99 get "Stock exhausted" error

### Real-Time Updates via WebSocket

```javascript
// Frontend emits event
socket.emit("reserve", { userId, dropId });

// Backend receives and processes
socket.on("reserve", async (data) => {
  // ... process reservation ...
  // Broadcast to ALL clients
  io.emit("stock:update", updatedDrop);
});

// All clients update instantly
socket.on("stock:update", (updatedDrop) => {
  setDrops(/* update state */);
});
```

### 60-Second Expiry

Reservations expire after 60 seconds:

- Stock returns to `availableStock`
- Cleanup runs every 10 seconds
- User can no longer purchase if reservation expires

## Environment Variables

### Backend (.env)

```
DATABASE_URL=postgresql://user:password@localhost:5432/sneaker_drop_db
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env)

```
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000
```

### Connection Refused

- Check backend is running: `node backend/server.js`
- Check frontend is running: `npm start` in frontend folder
- Verify ports 3000 and 5000 are not in use

### "ENOENT: no such file or directory, open '.env'"

- Copy the .env.example: `cp .env.example .env`
- Update DATABASE_URL in backend/.env

### WebSocket not connecting

- Check FRONTEND_URL matches your frontend address
- Check REACT_APP_SOCKET_URL matches your backend address
- Check browser console for connection errors

### Prisma errors

- Run: `npx prisma migrate dev --name init`
- Or reset: `npx prisma migrate reset`

### How did you handle the 60-second expiration logic?

Thought for 1sRead reservation serviceNow let me check the server.js to show how cleanup is triggered:

Read server implementationRead server cleanup logicGreat question! Here's how I architected the 60-second expiration logic:

## Architecture Approach: Lazy Cleanup with Periodic Validation

I chose a **hybrid lazy + periodic cleanup** approach rather than aggressive timers per reservation:

### Why This Design?

**Option 1: Per-Reservation Timers** ❌

- Creates 1000+ setTimeout() calls for 1000 users
- Memory overhead and garbage collection issues
- Timers don't survive server restarts

**Option 2: Lazy Cleanup on Access** ⚠️

- Check expiry only when user tries to purchase
- Pro: No background processes
- Con: Expired reservations block stock until accessed

**Option 3: Periodic Cleanup (What I Used)** ✅

- Single setInterval running every 10 seconds
- Scans database for `expiresAt < now()`
- Returns stock automatically
- Efficient and predictable
