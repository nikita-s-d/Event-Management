require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Vendor = require('./models/Vendor');
const Event = require('./models/Event');
const connectDB = require('./config/db');

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing users/vendors (optional, let's keep them if already run, but clear makes it reproducible)
    await User.deleteMany({});
    await Vendor.deleteMany({});
    await Event.deleteMany({});

    console.log('Database cleared.');

    // 1. Create Users
    const users = [
      {
        name: 'Super Admin',
        email: 'admin@memoevents.com',
        phone: '1234567890',
        password: 'Admin@123',
        role: 'Admin'
      },
      {
        name: 'Emma Manager',
        email: 'manager@memoevents.com',
        phone: '9876543210',
        password: 'Manager@123',
        role: 'Event Manager'
      },
      {
        name: 'Alice Client',
        email: 'client@memoevents.com',
        phone: '5551234567',
        password: 'Client@123',
        role: 'Client'
      },
      {
        name: 'Victor Vendor',
        email: 'vendor@memoevents.com',
        phone: '4449876543',
        password: 'Vendor@123',
        role: 'Vendor'
      }
    ];

    const createdUsers = [];
    for (const u of users) {
      const newUser = await User.create(u);
      createdUsers.push(newUser);
      console.log(`Created User: ${newUser.name} (${newUser.role})`);
    }

    const admin = createdUsers[0];
    const manager = createdUsers[1];
    const client = createdUsers[2];
    const vendorUser = createdUsers[3];

    // 2. Create Vendors
    const vendors = [
      {
        name: 'Victor Vendor',
        companyName: 'Victor Catering Services',
        category: 'Catering',
        email: 'vendor@memoevents.com',
        phone: '4449876543',
        address: '123 Foodie Lane, Cityville',
        serviceDescription: 'Premium wedding catering and multi-cuisine buffet spreads.'
      },
      {
        name: 'Elena Light',
        companyName: 'Elena Lighting & Sounds',
        category: 'Lighting',
        email: 'elena@memoevents.com',
        phone: '3335557777',
        address: '456 Spark Ave, Electraville',
        serviceDescription: 'Stunning LED setups, laser effects, and ambient light styling.'
      },
      {
        name: 'David Frame',
        companyName: 'David Pixel Studio',
        category: 'Photography',
        email: 'david@memoevents.com',
        phone: '2228889999',
        address: '789 Snapshot Blvd, Lens town',
        serviceDescription: 'Professional wedding and event cinematography and photography.'
      }
    ];

    for (const v of vendors) {
      const newVendor = await Vendor.create(v);
      console.log(`Created Vendor: ${newVendor.companyName}`);
    }

    // 3. Create Sample Events
    const events = [
      {
        name: 'Alice & Bob Wedding Gala',
        type: 'Weddings',
        date: new Date('2026-08-15'),
        time: '04:00 PM',
        venue: 'Grand Palace Pavilion',
        city: 'Metropolis',
        expectedGuests: 250,
        budget: 50000,
        description: 'A grand traditional wedding celebration with dining, decorations, and live music.',
        client: client._id,
        manager: manager._id,
        status: 'Planning'
      },
      {
        name: 'TechCorp Product Launch',
        type: 'Product Launches',
        date: new Date('2026-07-22'),
        time: '10:00 AM',
        venue: 'Silicon Expo Center',
        city: 'TechCity',
        expectedGuests: 150,
        budget: 35000,
        description: 'Unveiling the next-gen SaaS dashboard to stakeholders and press.',
        client: client._id,
        manager: manager._id,
        status: 'Approved'
      },
      {
        name: '50th Anniversary Bash',
        type: 'Anniversary Celebrations',
        date: new Date('2026-09-05'),
        time: '06:00 PM',
        venue: 'Oakwood Ballroom',
        city: 'Grand Rapids',
        expectedGuests: 80,
        budget: 15000,
        description: 'Golden anniversary family dinner with photography and vintage decorations.',
        client: client._id,
        manager: manager._id,
        status: 'Draft'
      }
    ];

    for (const e of events) {
      const newEvent = await Event.create(e);
      console.log(`Created Event: ${newEvent.name}`);
    }

    console.log('Database seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
