import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const JSON_DB_PATH = path.join(__dirname, '../data/db.json');

// Mongoose Schemas (if MongoDB is used)
const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  department: { type: String, required: true },
  designation: { type: String, required: true },
  seatNumber: { type: String, default: '' }
}, { timestamps: true });

const seatSchema = new mongoose.Schema({
  seatNumber: { type: String, required: true, unique: true },
  row: { type: String, required: true },
  employeeId: { type: String, default: null } // reference to employee.employeeId
});

let EmployeeModel;
let SeatModel;

let isMongoConnected = false;

// Default seeds
const DEFAULT_SEATS = [];
['A', 'B', 'C', 'D', 'E'].forEach(row => {
  for (let col = 1; col <= 4; col++) {
    DEFAULT_SEATS.push({
      seatNumber: `${row}${col}`,
      row: row,
      employeeId: null
    });
  }
});

const DEFAULT_EMPLOYEES = [
  { employeeId: 'EMP001', name: 'Rahul Sharma', department: 'Engineering', designation: 'Senior Developer', seatNumber: 'A1' },
  { employeeId: 'EMP002', name: 'Priya Patel', department: 'Marketing', designation: 'Lead Designer', seatNumber: 'B2' },
  { employeeId: 'EMP003', name: 'Anjali Gupta', department: 'Sales', designation: 'Account Executive', seatNumber: 'C1' },
  { employeeId: 'EMP004', name: 'Amit Singh', department: 'HR', designation: 'HR Specialist', seatNumber: 'D3' }
];

// Helper to manage JSON file storage
const readJsonDb = () => {
  try {
    if (!fs.existsSync(path.dirname(JSON_DB_PATH))) {
      fs.mkdirSync(path.dirname(JSON_DB_PATH), { recursive: true });
    }
    if (!fs.existsSync(JSON_DB_PATH)) {
      const initialDb = { employees: DEFAULT_EMPLOYEES, seats: [...DEFAULT_SEATS] };
      // Map initial seat assignments in the seats array
      DEFAULT_EMPLOYEES.forEach(emp => {
        const seat = initialDb.seats.find(s => s.seatNumber === emp.seatNumber);
        if (seat) seat.employeeId = emp.employeeId;
      });
      fs.writeFileSync(JSON_DB_PATH, JSON.stringify(initialDb, null, 2));
      return initialDb;
    }
    const data = fs.readFileSync(JSON_DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading JSON file DB:", err);
    return { employees: [], seats: [] };
  }
};

const writeJsonDb = (data) => {
  try {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Error writing JSON file DB:", err);
  }
};

// Database Initializer
export const initDb = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (mongoUri) {
    try {
      console.log('Connecting to MongoDB...');
      await mongoose.connect(mongoUri);
      isMongoConnected = true;
      console.log('MongoDB Connected successfully!');
      
      EmployeeModel = mongoose.model('Employee', employeeSchema);
      SeatModel = mongoose.model('Seat', seatSchema);

      // Seed if empty
      const seatCount = await SeatModel.countDocuments();
      if (seatCount === 0) {
        console.log('Seeding default seats to MongoDB...');
        await SeatModel.insertMany(DEFAULT_SEATS);
      }

      const empCount = await EmployeeModel.countDocuments();
      if (empCount === 0) {
        console.log('Seeding default employees to MongoDB...');
        await EmployeeModel.insertMany(DEFAULT_EMPLOYEES);
        
        // Update seat employeeId references in Mongo
        for (const emp of DEFAULT_EMPLOYEES) {
          await SeatModel.updateOne({ seatNumber: emp.seatNumber }, { employeeId: emp.employeeId });
        }
      }

    } catch (err) {
      console.error('MongoDB connection failed. Falling back to JSON File Database.', err.message);
      isMongoConnected = false;
      readJsonDb(); // Ensure local DB exists
    }
  } else {
    console.log('No MONGO_URI specified. Using local JSON File Database.');
    isMongoConnected = false;
    readJsonDb(); // Ensure local DB exists
  }
};

// Unified DB Interface
export const db = {
  isMongo: () => isMongoConnected,

  getEmployees: async () => {
    if (isMongoConnected) {
      return await EmployeeModel.find().lean();
    } else {
      return readJsonDb().employees;
    }
  },

  getEmployeeById: async (id) => {
    if (isMongoConnected) {
      return await EmployeeModel.findOne({ employeeId: id }).lean();
    } else {
      const data = readJsonDb();
      return data.employees.find(e => e.employeeId === id) || null;
    }
  },

  getEmployeeByMongoIdOrEmpId: async (id) => {
    if (isMongoConnected) {
      // Find either by mongo _id or employeeId
      if (mongoose.Types.ObjectId.isValid(id)) {
        return await EmployeeModel.findById(id).lean();
      }
      return await EmployeeModel.findOne({ employeeId: id }).lean();
    } else {
      const data = readJsonDb();
      return data.employees.find(e => e.employeeId === id) || null;
    }
  },

  createEmployee: async (empData) => {
    if (isMongoConnected) {
      const newEmp = new EmployeeModel(empData);
      return await newEmp.save();
    } else {
      const dbData = readJsonDb();
      // Ensure unique employeeId
      if (dbData.employees.some(e => e.employeeId === empData.employeeId)) {
        throw new Error('Employee ID already exists');
      }
      dbData.employees.push(empData);
      writeJsonDb(dbData);
      return empData;
    }
  },

  updateEmployee: async (id, updateData) => {
    if (isMongoConnected) {
      // Find either by MongoDB ObjectId or employeeId
      let filter = { employeeId: id };
      if (mongoose.Types.ObjectId.isValid(id)) {
        filter = { _id: id };
      }
      return await EmployeeModel.findOneAndUpdate(filter, updateData, { new: true });
    } else {
      const dbData = readJsonDb();
      const idx = dbData.employees.findIndex(e => e.employeeId === id);
      if (idx === -1) throw new Error('Employee not found');
      
      const updated = { ...dbData.employees[idx], ...updateData };
      dbData.employees[idx] = updated;
      writeJsonDb(dbData);
      return updated;
    }
  },

  deleteEmployee: async (id) => {
    if (isMongoConnected) {
      let filter = { employeeId: id };
      let employee;
      if (mongoose.Types.ObjectId.isValid(id)) {
        employee = await EmployeeModel.findById(id);
        filter = { _id: id };
      } else {
        employee = await EmployeeModel.findOne({ employeeId: id });
      }

      if (employee) {
        // Free up the seat
        if (employee.seatNumber) {
          await SeatModel.updateOne({ seatNumber: employee.seatNumber }, { employeeId: null });
        }
        await EmployeeModel.deleteOne(filter);
        return true;
      }
      return false;
    } else {
      const dbData = readJsonDb();
      const idx = dbData.employees.findIndex(e => e.employeeId === id);
      if (idx === -1) return false;

      const emp = dbData.employees[idx];
      // Free seat
      if (emp.seatNumber) {
        const seat = dbData.seats.find(s => s.seatNumber === emp.seatNumber);
        if (seat) seat.employeeId = null;
      }

      dbData.employees.splice(idx, 1);
      writeJsonDb(dbData);
      return true;
    }
  },

  getSeats: async () => {
    if (isMongoConnected) {
      return await SeatModel.find().lean();
    } else {
      return readJsonDb().seats;
    }
  },

  updateSeatAllocation: async (seatNumber, employeeId) => {
    if (isMongoConnected) {
      return await SeatModel.updateOne({ seatNumber }, { employeeId });
    } else {
      const dbData = readJsonDb();
      const seat = dbData.seats.find(s => s.seatNumber === seatNumber);
      if (!seat) throw new Error('Seat not found');
      
      seat.employeeId = employeeId;
      writeJsonDb(dbData);
      return true;
    }
  },

  clearSeatAllocationByEmployeeId: async (employeeId) => {
    if (isMongoConnected) {
      return await SeatModel.updateMany({ employeeId }, { employeeId: null });
    } else {
      const dbData = readJsonDb();
      dbData.seats.forEach(s => {
        if (s.employeeId === employeeId) s.employeeId = null;
      });
      writeJsonDb(dbData);
      return true;
    }
  }
};
