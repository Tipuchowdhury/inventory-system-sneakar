import express from 'express';
import prisma from '../db.js';
import { getTopPurchasers } from '../services/reservationService.js';

const router = express.Router();

/**
 * Create a new drop
 * POST /api/drops
 */
router.post('/', async (req, res) => {
  try {
    const { name, price, totalStock } = req.body;

    if (!name || !price || !totalStock) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const drop = await prisma.drop.create({
      data: {
        name,
        price: parseFloat(price),
        totalStock: parseInt(totalStock),
        availableStock: parseInt(totalStock),
      },
    });

    res.status(201).json(drop);
  } catch (error) {
    console.error('Error creating drop:', error);
    res.status(500).json({ error: 'Failed to create drop' });
  }
});

/**
 * Get all active drops with purchaser activity
 * GET /api/drops
 */
router.get('/', async (req, res) => {
  try {
    const drops = await prisma.drop.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Enrich drops with top purchasers
    const dropsWithPurchasers = await Promise.all(
      drops.map(async (drop) => {
        const topPurchasers = await getTopPurchasers(drop.id);
        return {
          ...drop,
          topPurchasers,
        };
      })
    );

    res.json(dropsWithPurchasers);
  } catch (error) {
    console.error('Error fetching drops:', error);
    res.status(500).json({ error: 'Failed to fetch drops' });
  }
});

/**
 * Get a specific drop by ID
 * GET /api/drops/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const drop = await prisma.drop.findUnique({
      where: { id: req.params.id },
    });

    if (!drop) {
      return res.status(404).json({ error: 'Drop not found' });
    }

    const topPurchasers = await getTopPurchasers(drop.id);

    res.json({
      ...drop,
      topPurchasers,
    });
  } catch (error) {
    console.error('Error fetching drop:', error);
    res.status(500).json({ error: 'Failed to fetch drop' });
  }
});

export default router;
