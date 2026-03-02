import prisma from '../db.js';

const RESERVATION_DURATION_MS = 60 * 1000; // 60 seconds

/**
 * Create a new reservation for a user on a drop
 * Handles atomic operations to prevent overselling
 */
export const createReservation = async (userId, dropId) => {
  try {
    // Check if user already has an active reservation for this drop
    const existingReservation = await prisma.reservation.findUnique({
      where: {
        userId_dropId: { userId, dropId },
      },
    });

    if (existingReservation && new Date() < new Date(existingReservation.expiresAt)) {
      throw new Error('User already has an active reservation for this drop');
    }

    // Get current drop details
    const drop = await prisma.drop.findUnique({
      where: { id: dropId },
    });

    if (!drop) {
      throw new Error('Drop not found');
    }

    if (drop.availableStock <= 0) {
      throw new Error('No stock available');
    }

    // Create reservation and decrement stock atomically
    const expiresAt = new Date(Date.now() + RESERVATION_DURATION_MS);

    const reservation = await prisma.$transaction(async (tx) => {
      // Verify stock is still available within transaction
      const currentDrop = await tx.drop.findUnique({
        where: { id: dropId },
      });

      if (currentDrop.availableStock <= 0) {
        throw new Error('Stock exhausted');
      }

      // Update drop stock
      await tx.drop.update({
        where: { id: dropId },
        data: {
          availableStock: { decrement: 1 },
          reservedStock: { increment: 1 },
        },
      });

      // Create or update reservation
      return await tx.reservation.upsert({
        where: { userId_dropId: { userId, dropId } },
        create: {
          userId,
          dropId,
          expiresAt,
        },
        update: {
          expiresAt,
        },
      });
    });

    return reservation;
  } catch (error) {
    throw error;
  }
};

/**
 * Complete a purchase for a reserved item
 */
export const completePurchase = async (userId, dropId) => {
  try {
    const reservation = await prisma.reservation.findUnique({
      where: {
        userId_dropId: { userId, dropId },
      },
    });

    if (!reservation) {
      throw new Error('No active reservation found');
    }

    if (new Date() > new Date(reservation.expiresAt)) {
      throw new Error('Reservation has expired');
    }

    const purchase = await prisma.$transaction(async (tx) => {
      // Delete reservation
      await tx.reservation.delete({
        where: { id: reservation.id },
      });

      // Update drop stock
      await tx.drop.update({
        where: { id: dropId },
        data: {
          reservedStock: { decrement: 1 },
          soldStock: { increment: 1 },
        },
      });

      // Create purchase record
      return await tx.purchase.create({
        data: {
          userId,
          dropId,
        },
      });
    });

    return purchase;
  } catch (error) {
    throw error;
  }
};

/**
 * Cancel a reservation and return stock to available
 */
export const cancelReservation = async (userId, dropId) => {
  try {
    const reservation = await prisma.reservation.findUnique({
      where: {
        userId_dropId: { userId, dropId },
      },
    });

    if (!reservation) {
      throw new Error('No active reservation found');
    }

    await prisma.$transaction(async (tx) => {
      // Delete reservation
      await tx.reservation.delete({
        where: { id: reservation.id },
      });

      // Return stock to available
      await tx.drop.update({
        where: { id: dropId },
        data: {
          availableStock: { increment: 1 },
          reservedStock: { decrement: 1 },
        },
      });
    });
  } catch (error) {
    throw error;
  }
};

/**
 * Clean up expired reservations
 * Should be called periodically (e.g., every 10 seconds)
 */
export const cleanupExpiredReservations = async () => {
  try {
    const expiredReservations = await prisma.reservation.findMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });

    for (const reservation of expiredReservations) {
      await cancelReservation(reservation.userId, reservation.dropId);
    }

    console.log(`[Cleanup] Cleaned up ${expiredReservations.length} expired reservations`);
  } catch (error) {
    console.error('[Cleanup] Error cleaning up reservations:', error);
  }
};

/**
 * Get top 3 recent purchasers for a drop
 */
export const getTopPurchasers = async (dropId) => {
  try {
    const purchasers = await prisma.purchase.findMany({
      where: { dropId },
      include: {
        user: {
          select: {
            username: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 3,
    });

    return purchasers.map((p) => p.user.username);
  } catch (error) {
    console.error('Error fetching top purchasers:', error);
    return [];
  }
};
