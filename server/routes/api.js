import express from 'express';
import {
  getDashboardStats,
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getSeats,
  assignSeat,
  executeAiCommand
} from '../controllers/seatingController.js';

const router = express.Router();

// Dashboard Stats
router.get('/dashboard', getDashboardStats);

// Employees CRUD
router.get('/employees', getEmployees);
router.post('/employees', createEmployee);
router.put('/employees/:id', updateEmployee);
router.delete('/employees/:id', deleteEmployee);

// Seats List
router.get('/seats', getSeats);

// Manual Seat allocation
router.post('/assign-seat', assignSeat);

// AI Commands processing
router.post('/ai-command', executeAiCommand);

export default router;
