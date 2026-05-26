const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Room = require('./models/room.model');
const User = require('./models/user.model');

// Sample rooms data (using only valid amenities from Room model enum)
const sampleRooms = [
  {
    name: 'Conference Room A',
    capacity: 20,
    location: 'Building 1, Floor 2',
    amenities: ['Projector', 'Whiteboard', 'Video Conference', 'WiFi', 'Air Conditioning'],
    pricePerHour: 500,
    description: 'Large conference room with modern amenities, perfect for team meetings and presentations.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400'
  },
  {
    name: 'Meeting Room B',
    capacity: 10,
    location: 'Building 1, Floor 3',
    amenities: ['Whiteboard', 'WiFi', 'Sound System'],
    pricePerHour: 300,
    description: 'Cozy meeting room ideal for small team discussions and brainstorming sessions.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=400'
  },
  {
    name: 'Executive Boardroom',
    capacity: 30,
    location: 'Building 2, Floor 5',
    amenities: ['Projector', 'Whiteboard', 'Video Conference', 'WiFi', 'Air Conditioning', 'Sound System', 'Kitchen'],
    pricePerHour: 1000,
    description: 'Premium boardroom with luxury furnishings for high-level meetings and client presentations.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=400'
  },
  {
    name: 'Innovation Lab',
    capacity: 15,
    location: 'Building 2, Floor 1',
    amenities: ['Whiteboard', 'WiFi', 'Projector', 'Air Conditioning'],
    pricePerHour: 400,
    description: 'Creative space with flexible seating arrangements for workshops and collaborative work.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=400'
  },
  {
    name: 'Training Room C',
    capacity: 25,
    location: 'Building 3, Floor 2',
    amenities: ['Projector', 'Whiteboard', 'WiFi', 'Air Conditioning', 'Sound System'],
    pricePerHour: 600,
    description: 'Spacious training room with theater-style seating, ideal for workshops and seminars.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=400'
  },
  {
    name: 'Quick Meet Room',
    capacity: 6,
    location: 'Building 1, Floor 1',
    amenities: ['Whiteboard', 'WiFi'],
    pricePerHour: 200,
    description: 'Small huddle room for quick stand-ups and one-on-one meetings.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1560439514-4e9645039924?w=400'
  },
  {
    name: 'Collaboration Hub',
    capacity: 12,
    location: 'Building 2, Floor 3',
    amenities: ['Whiteboard', 'WiFi', 'Projector', 'Kitchen'],
    pricePerHour: 350,
    description: 'Open collaboration space with movable furniture for agile team meetings.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1556761175-4b46a572b786?w=400'
  },
  {
    name: 'Video Conference Suite',
    capacity: 8,
    location: 'Building 3, Floor 4',
    amenities: ['Video Conference', 'WiFi', 'Air Conditioning', 'Wheelchair Accessible'],
    pricePerHour: 450,
    description: 'Dedicated video conferencing room with professional AV equipment for remote meetings.',
    isAvailable: true,
    imageUrl: 'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400'
  }
];

async function seedRooms() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/confo-champs');
    console.log('✅ MongoDB connected successfully');

    // Find or create an admin user
    let adminUser = await User.findOne({ role: 'admin' });
    
    if (!adminUser) {
      console.log('⚠️  No admin user found. Creating default admin...');
      adminUser = await User.create({
        name: 'System Admin',
        email: 'admin@confo-champs.com',
        password: 'admin123',
        role: 'admin',
        isActive: true
      });
      console.log('✅ Admin user created (email: admin@confo-champs.com, password: admin123)');
    }

    // Check if rooms already exist
    const existingRooms = await Room.countDocuments();
    
    if (existingRooms > 0) {
      console.log(`⚠️  Database already has ${existingRooms} room(s).`);
      const readline = require('readline').createInterface({
        input: process.stdin,
        output: process.stdout
      });

      readline.question('Do you want to delete existing rooms and add new ones? (yes/no): ', async (answer) => {
        if (answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y') {
          await Room.deleteMany({});
          console.log('🗑️  Existing rooms deleted');
          await insertRooms(adminUser._id);
        } else {
          console.log('❌ Seed operation cancelled');
        }
        readline.close();
        await mongoose.connection.close();
        process.exit(0);
      });
    } else {
      await insertRooms(adminUser._id);
      await mongoose.connection.close();
      process.exit(0);
    }

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

async function insertRooms(adminId) {
  // Add createdBy and updatedBy to each room
  const roomsWithAdmin = sampleRooms.map(room => ({
    ...room,
    createdBy: adminId,
    updatedBy: adminId
  }));

  // Insert rooms
  const createdRooms = await Room.insertMany(roomsWithAdmin);
  console.log(`✅ Successfully added ${createdRooms.length} rooms to the database`);

  // Display created rooms
  console.log('\n📋 Created Rooms:');
  createdRooms.forEach((room, index) => {
    console.log(`${index + 1}. ${room.name} - Capacity: ${room.capacity}, Price: ₹${room.pricePerHour}/hr`);
  });

  console.log('\n✨ Database seeding completed successfully!');
  console.log('\n📌 Next steps:');
  console.log('1. Login to the application');
  console.log('2. Go to Bookings page (/bookings)');
  console.log('3. Browse and book available rooms');
  console.log('\n🔐 Admin Login:');
  console.log('   Email: admin@confo-champs.com');
  console.log('   Password: admin123');
}

// Run the seed function
seedRooms();
