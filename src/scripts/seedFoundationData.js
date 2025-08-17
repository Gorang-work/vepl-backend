require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../domains/users/models/User');
const ChannelPartner = require('../domains/channel-partners/models/ChannelPartner');
const ChannelPartnerRepresentative = require('../domains/channel-partners/models/ChannelPartnerRepresentative');
const IDGenerator = require('../utils/idGenerator');

async function seedFoundationData() {
  try {
    console.log('🌱 Starting Foundation Data Seeding...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🔗 Connected to MongoDB');

    // Clear existing foundation data (be careful in production!)
    if (process.env.NODE_ENV !== 'production') {
      await User.deleteMany({});
      await ChannelPartner.deleteMany({});
      await ChannelPartnerRepresentative.deleteMany({});
      console.log('🗑️  Cleared existing foundation data');
    }

    // Create VEPL team structure
    const veplTeam = await createVEPLTeamStructure();
    console.log('👥 Created VEPL team structure');

    // Create sample Channel Partner for immediate testing
    const testChannelPartner = await createTestChannelPartner(veplTeam[0]); // Pass HOD for onboardedBy
    console.log('🤝 Created test Channel Partner');

    console.log('\n✅ Foundation Data Seeding Completed Successfully!');
    console.log('\n📊 Summary:');
    console.log(`👥 VEPL Team Members: ${veplTeam.length}`);
    console.log(`🤝 Test Channel Partners: 1`);
    console.log(`🎯 System ready for frontend integration!`);

    console.log('\n🔑 Test Login Credentials:');
    console.log('HOD-SS: priya.singh@vepl.in / vepl@2025');
    console.log('TL: neha.gupta@vepl.in / vepl@2025');
    console.log('SSE: aryan.kumar@vepl.in / vepl@2025');
    console.log('CPR: priya.menon@eduglobal.in / cp@2025');

    process.exit(0);
  } catch (error) {
    console.error('❌ Foundation seeding error:', error);
    process.exit(1);
  }
}

async function createVEPLTeamStructure() {
  const team = [];
  const hashedPassword = await bcrypt.hash('vepl@2025', 10);

  // HOD Student Success
  const hodSS = await User.create({
    name: 'Dr. Priya Singh',
    email: 'priya.singh@vepl.in',
    password: hashedPassword,
    phone: '9876543201',
    role: 'HOD-SS',
    userType: 'internal',
    department: 'Student Success',
    employeeId: 'VEPL-HOD-SS-001',
    isActive: true,
    permissions: ['view_all_leads', 'assign_leads', 'manage_team', 'manage_sps'],
    portalUserID: IDGenerator.generateUserID('HOD-SS'),
    organizationID: 'VEPL-MAIN',
    tenantID: 'TNT-VEPL-MAIN',
    accessKey: IDGenerator.generatePortalAccessKey('HOD-SS', 'VEPL-HOD-SS-001')
  });
  team.push(hodSS);

  // Team Leader
  const tl1 = await User.create({
    name: 'Neha Gupta',
    email: 'neha.gupta@vepl.in',
    password: hashedPassword,
    phone: '9876543203',
    role: 'TL',
    userType: 'internal',
    department: 'Student Success',
    employeeId: 'VEPL-TL-SS-001',
    reportsTo: hodSS._id,
    teamId: 'TEAM-SS-01',
    isActive: true,
    permissions: ['view_team_leads', 'assign_to_sp', 'set_reminders'],
    portalUserID: IDGenerator.generateUserID('TL'),
    organizationID: 'VEPL-MAIN',
    tenantID: 'TNT-VEPL-MAIN',
    accessKey: IDGenerator.generatePortalAccessKey('TL', 'VEPL-TL-SS-001')
  });
  team.push(tl1);

  // Student Success Executives
  const sseData = [
    { name: 'Aryan Kumar', email: 'aryan.kumar@vepl.in', phone: '9876543205', id: 'VEPL-SSE-001' },
    { name: 'Kavya Sharma', email: 'kavya.sharma@vepl.in', phone: '9876543206', id: 'VEPL-SSE-002' }
  ];

  for (let i = 0; i < sseData.length; i++) {
    const sseInfo = sseData[i];
    const sse = await User.create({
      name: sseInfo.name,
      email: sseInfo.email,
      password: hashedPassword,
      phone: sseInfo.phone,
      role: 'SSE',
      userType: 'internal',
      department: 'Student Success',
      employeeId: sseInfo.id,
      reportsTo: tl1._id,
      teamId: 'TEAM-SS-01',
      isActive: true,
      permissions: ['view_assigned_leads', 'update_leads', 'add_call_logs'],
      portalUserID: IDGenerator.generateUserID('SSE'),
      organizationID: 'VEPL-MAIN',
      tenantID: 'TNT-VEPL-MAIN',
      accessKey: IDGenerator.generatePortalAccessKey('SSE', sseInfo.id)
    });
    team.push(sse);
  }

  return team;
}

async function createTestChannelPartner(hodUser) {
  // Create a test Channel Partner with all required fields
  const testCP = await ChannelPartner.create({
    cpName: 'EduGlobal Consultants',
    spocName: 'Priya Menon', // Added required field
    email: 'info@eduglobal.in', // Added required field
    phone: '8012345678', // Added required field
    location: 'Bangalore, Karnataka', // Added required field
    category: 'Education Consultancy', // Added required field
    source: 'Referral', // Added required field
    businessType: 'Education Consultancy',
    registrationNumber: 'EDU/2020/001',
    address: {
      street: '123 MG Road',
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      pincode: '560001'
    },
    contactInfo: {
      primaryPhone: '8012345678',
      email: 'info@eduglobal.in',
      website: 'www.eduglobal.in'
    },
    servicesOffered: ['Education Loan', 'Accommodation', 'Insurance'],
    isActive: true,
    onboardedBy: hodUser._id, // Use actual ObjectId instead of string
    cpPortalID: IDGenerator.generateUserID('CP'),
    organizationID: IDGenerator.generateOrganizationID('CHANNEL_PARTNER'),
    tenantID: 'TNT-VEPL-MAIN',
    accessKey: IDGenerator.generatePortalAccessKey('CP', 'EduGlobal'), // Added required field
    portalInstanceID: IDGenerator.generatePortalInstanceID('CP_PORTAL') // Added required field
  });

  // Create CPR for the test CP
  const hashedCPPassword = await bcrypt.hash('cp@2025', 10);
  
  const testCPR = await ChannelPartnerRepresentative.create({
    name: 'Priya Menon',
    designation: 'Senior Counsellor',
    email: 'priya.menon@eduglobal.in',
    password: hashedCPPassword,
    phone: '9876543210',
    location: 'Bangalore, Karnataka',
    cpId: testCP._id,
    isActive: true,
    permissions: ['upload_leads', 'view_all_leads'],
    cprPortalID: IDGenerator.generateUserID('CPR'),
    parentPortalID: testCP.cpPortalID,
    tenantID: 'TNT-VEPL-MAIN'
  });

  return { cp: testCP, cpr: testCPR };
}

// Run seeding if called directly
if (require.main === module) {
  seedFoundationData();
}

module.exports = { seedFoundationData };
