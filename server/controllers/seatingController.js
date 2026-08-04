import { db } from '../utils/db.js';
import { parseAiCommand } from '../utils/ai.js';

// Helper to validate seat number format (A1-E4)
const isValidSeatNumber = (seatNumber) => {
  if (!seatNumber) return false;
  const match = seatNumber.toUpperCase().match(/^([A-E])([1-4])$/);
  return !!match;
};

// 1. Dashboard statistics
export const getDashboardStats = async (req, res) => {
  try {
    const employees = await db.getEmployees();
    const seats = await db.getSeats();

    const totalEmployees = employees.length;
    const totalSeats = seats.length;
    const occupiedSeats = seats.filter(s => s.employeeId).length;
    const availableSeats = totalSeats - occupiedSeats;

    // Department breakdown for visual charts
    const deptCounts = {};
    employees.forEach(emp => {
      deptCounts[emp.department] = (deptCounts[emp.department] || 0) + 1;
    });

    res.json({
      totalEmployees,
      totalSeats,
      occupiedSeats,
      availableSeats,
      deptBreakdown: deptCounts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 2. Employees CRUD
export const getEmployees = async (req, res) => {
  try {
    const employees = await db.getEmployees();
    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createEmployee = async (req, res) => {
  const { employeeId, name, department, designation, seatNumber } = req.body;

  if (!employeeId || !name || !department || !designation) {
    return res.status(400).json({ error: 'All fields (employeeId, name, department, designation) are required.' });
  }

  try {
    // Check if employeeId already exists
    const existing = await db.getEmployeeById(employeeId);
    if (existing) {
      return res.status(400).json({ error: `Employee ID ${employeeId} already exists.` });
    }

    // Validate seat if specified
    if (seatNumber) {
      const formattedSeat = seatNumber.toUpperCase();
      if (!isValidSeatNumber(formattedSeat)) {
        return res.status(400).json({ error: `Seat number ${seatNumber} is invalid. Choose between A1 and E4.` });
      }

      const seats = await db.getSeats();
      const targetSeat = seats.find(s => s.seatNumber === formattedSeat);
      if (!targetSeat) {
        return res.status(404).json({ error: `Seat ${formattedSeat} not found.` });
      }

      if (targetSeat.employeeId) {
        return res.status(400).json({ error: `Seat ${formattedSeat} is already occupied.` });
      }
    }

    const empData = {
      employeeId,
      name,
      department,
      designation,
      seatNumber: seatNumber ? seatNumber.toUpperCase() : ''
    };

    const employee = await db.createEmployee(empData);

    // If seat was assigned, update seat allocation
    if (seatNumber) {
      await db.updateSeatAllocation(seatNumber.toUpperCase(), employeeId);
    }

    res.status(201).json(employee);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateEmployee = async (req, res) => {
  const { id } = req.params; // MongoDB id or employeeId
  const { name, department, designation, seatNumber } = req.body;

  try {
    const employee = await db.getEmployeeByMongoIdOrEmpId(id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found.' });
    }

    const formattedSeat = seatNumber ? seatNumber.toUpperCase() : '';
    const oldSeatNumber = employee.seatNumber;

    if (formattedSeat && formattedSeat !== oldSeatNumber) {
      // Validate seat format
      if (!isValidSeatNumber(formattedSeat)) {
        return res.status(400).json({ error: `Seat number ${seatNumber} is invalid. Choose between A1 and E4.` });
      }

      const seats = await db.getSeats();
      const targetSeat = seats.find(s => s.seatNumber === formattedSeat);
      if (!targetSeat) {
        return res.status(404).json({ error: `Seat ${formattedSeat} not found.` });
      }

      if (targetSeat.employeeId && targetSeat.employeeId !== employee.employeeId) {
        return res.status(400).json({ error: `Seat ${formattedSeat} is already occupied.` });
      }

      // Clear old seat
      if (oldSeatNumber) {
        await db.updateSeatAllocation(oldSeatNumber, null);
      }
      // Set new seat
      await db.updateSeatAllocation(formattedSeat, employee.employeeId);
    } else if (!formattedSeat && oldSeatNumber) {
      // Unassign seat
      await db.updateSeatAllocation(oldSeatNumber, null);
    }

    const updated = await db.updateEmployee(employee.employeeId, {
      name,
      department,
      designation,
      seatNumber: formattedSeat
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteEmployee = async (req, res) => {
  const { id } = req.params;
  try {
    const success = await db.deleteEmployee(id);
    if (success) {
      res.json({ message: 'Employee deleted successfully.' });
    } else {
      res.status(404).json({ error: 'Employee not found.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 3. Seats List
export const getSeats = async (req, res) => {
  try {
    const seats = await db.getSeats();
    res.json(seats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 4. Manual Seat Assignment / Reassignment / Removal
export const assignSeat = async (req, res) => {
  const { employeeId, seatNumber } = req.body; // if seatNumber is empty, we remove seat assignment

  if (!employeeId) {
    return res.status(400).json({ error: 'employeeId is required.' });
  }

  try {
    const employee = await db.getEmployeeById(employeeId);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found.' });
    }

    const oldSeatNumber = employee.seatNumber;
    const newSeatNumber = seatNumber ? seatNumber.toUpperCase() : '';

    if (newSeatNumber === oldSeatNumber) {
      return res.json({ message: 'Seat unchanged.', employee });
    }

    if (newSeatNumber) {
      // Validate seat format
      if (!isValidSeatNumber(newSeatNumber)) {
        return res.status(400).json({ error: `Seat number ${seatNumber} is invalid. Choose A1-E4.` });
      }

      // Check seat occupancy
      const seats = await db.getSeats();
      const seat = seats.find(s => s.seatNumber === newSeatNumber);
      if (!seat) {
        return res.status(404).json({ error: `Seat ${newSeatNumber} not found.` });
      }

      if (seat.employeeId && seat.employeeId !== employeeId) {
        return res.status(400).json({ error: `Seat ${newSeatNumber} is occupied by another employee.` });
      }

      // Clear old seat
      if (oldSeatNumber) {
        await db.updateSeatAllocation(oldSeatNumber, null);
      }
      // Allocate new seat
      await db.updateSeatAllocation(newSeatNumber, employeeId);
    } else {
      // Clearing seat
      if (oldSeatNumber) {
        await db.updateSeatAllocation(oldSeatNumber, null);
      }
    }

    // Update employee seat fields
    const updatedEmployee = await db.updateEmployee(employeeId, { seatNumber: newSeatNumber });

    res.json({
      message: newSeatNumber ? `Seat ${newSeatNumber} successfully assigned.` : 'Seat allocation removed.',
      employee: updatedEmployee
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 5. AI Command Execution
export const executeAiCommand = async (req, res) => {
  const { prompt } = req.body;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  try {
    // 1. Parse prompt using Gemini
    const aiAction = await parseAiCommand(prompt);
    
    // Log parsed result
    console.log('AI Parsed action:', aiAction);

    const { action, employee: empName, employee2: empName2, from, to } = aiAction;

    if (action === 'unknown') {
      return res.status(400).json({ 
        error: 'AI could not understand this command.', 
        parsed: aiAction,
        message: aiAction.explanation || 'Unsupported command format. Try e.g. "Move Rahul from A2 to B4"'
      });
    }

    const employees = await db.getEmployees();
    const seats = await db.getSeats();

    // Helper to find employee by loose name match
    const findEmployee = (name) => {
      if (!name) return null;
      const q = name.toLowerCase().trim();
      return employees.find(e => e.name.toLowerCase().includes(q)) || null;
    };

    let logMessage = '';

    if (action === 'move') {
      const emp = findEmployee(empName);
      if (!emp) return res.status(404).json({ error: `Employee "${empName}" not found.` });

      if (!isValidSeatNumber(to)) {
        return res.status(400).json({ error: `Target seat "${to}" is invalid.` });
      }

      const targetSeat = seats.find(s => s.seatNumber === to);
      if (targetSeat && targetSeat.employeeId) {
        return res.status(400).json({ error: `Seat ${to} is already occupied by ${employees.find(e => e.employeeId === targetSeat.employeeId)?.name}.` });
      }

      // Execute Move
      const oldSeat = emp.seatNumber;
      if (oldSeat) {
        await db.updateSeatAllocation(oldSeat, null);
      }
      await db.updateSeatAllocation(to, emp.employeeId);
      await db.updateEmployee(emp.employeeId, { seatNumber: to });
      logMessage = `Moved ${emp.name} from seat ${oldSeat || 'unassigned'} to seat ${to}.`;
    }

    else if (action === 'assign') {
      const emp = findEmployee(empName);
      if (!emp) return res.status(404).json({ error: `Employee "${empName}" not found.` });

      if (!isValidSeatNumber(to)) {
        return res.status(400).json({ error: `Seat number "${to}" is invalid.` });
      }

      const targetSeat = seats.find(s => s.seatNumber === to);
      if (targetSeat && targetSeat.employeeId && targetSeat.employeeId !== emp.employeeId) {
        return res.status(400).json({ error: `Seat ${to} is occupied.` });
      }

      // Execute Assign
      const oldSeat = emp.seatNumber;
      if (oldSeat) {
        await db.updateSeatAllocation(oldSeat, null);
      }
      await db.updateSeatAllocation(to, emp.employeeId);
      await db.updateEmployee(emp.employeeId, { seatNumber: to });
      logMessage = `Assigned ${emp.name} to seat ${to}.`;
    }

    else if (action === 'swap') {
      const emp1 = findEmployee(empName);
      const emp2 = findEmployee(empName2);

      if (!emp1) return res.status(404).json({ error: `Employee "${empName}" not found.` });
      if (!emp2) return res.status(404).json({ error: `Employee "${empName2}" not found.` });

      const seat1Num = emp1.seatNumber;
      const seat2Num = emp2.seatNumber;

      if (!seat1Num && !seat2Num) {
        return res.status(400).json({ error: `Neither ${emp1.name} nor ${emp2.name} have a seat to swap.` });
      }

      // Swap database records
      if (seat1Num) await db.updateSeatAllocation(seat1Num, emp2.employeeId || null);
      if (seat2Num) await db.updateSeatAllocation(seat2Num, emp1.employeeId || null);

      await db.updateEmployee(emp1.employeeId, { seatNumber: seat2Num || '' });
      await db.updateEmployee(emp2.employeeId, { seatNumber: seat1Num || '' });

      logMessage = `Swapped seats of ${emp1.name} (${seat1Num || 'unassigned'}) and ${emp2.name} (${seat2Num || 'unassigned'}).`;
    }

    else if (action === 'remove') {
      const emp = findEmployee(empName);
      if (!emp) return res.status(404).json({ error: `Employee "${empName}" not found.` });

      const oldSeat = emp.seatNumber;
      if (!oldSeat) {
        logMessage = `${emp.name} is already unassigned.`;
      } else {
        await db.updateSeatAllocation(oldSeat, null);
        await db.updateEmployee(emp.employeeId, { seatNumber: '' });
        logMessage = `Removed ${emp.name} from seat ${oldSeat}.`;
      }
    }

    else if (action === 'allocate_next') {
      const emp = findEmployee(empName);
      if (!emp) return res.status(404).json({ error: `Employee "${empName}" not found.` });

      // Find first vacant seat
      const nextVacant = seats.find(s => !s.employeeId);
      if (!nextVacant) {
        return res.status(400).json({ error: 'All seats are currently occupied.' });
      }

      const oldSeat = emp.seatNumber;
      if (oldSeat) {
        await db.updateSeatAllocation(oldSeat, null);
      }
      await db.updateSeatAllocation(nextVacant.seatNumber, emp.employeeId);
      await db.updateEmployee(emp.employeeId, { seatNumber: nextVacant.seatNumber });
      logMessage = `Allocated the next available seat (${nextVacant.seatNumber}) to ${emp.name}.`;
    }

    res.json({
      success: true,
      message: logMessage,
      parsedAction: aiAction
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
