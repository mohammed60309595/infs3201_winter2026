/**
 * Database Seed Script
 * 
 * This script creates all collections and inserts initial data.
 * Run this ONCE to set up your database.
 * 
 * Usage: node seed_db.js
 */

const { MongoClient } = require('mongodb')

const uri = 'mongodb+srv://mohd60309595:X9ZMK9xb7NK6FMxS@cluster.9xzmqwt.mongodb.net/'
const dbName = 'infs3201_winter2026'

/**
 * Main function to seed the database
 */
async function seedDatabase() {
    console.log('Connecting to MongoDB...')
    
    let client = new MongoClient(uri)
    await client.connect()
    let db = client.db(dbName)
    
    console.log('Connected to database: ' + dbName)
    console.log('')

    // ============================================
    // 1. CREATE USERS COLLECTION
    // ============================================
    console.log('Creating users collection...')
    
    try {
        await db.collection('users').drop()
    } catch (err) {
        // collection doesn't exist, that's fine
    }
    
    await db.collection('users').insertMany([
        {
            user: 'admin',
            password: '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
            email: 'admin@example.com',
            failedAttempts: 0,
            locked: false
        },
        {
            user: 'user1',
            password: '9b8769a4a742959a2d0298c36fb70623f2dfacda8436237df08d8dfd5b37374c',
            email: 'user1@example.com',
            failedAttempts: 0,
            locked: false
        }
    ])
    console.log('✓ Users created: admin/admin123, user1/pass123')

    // ============================================
    // 2. CREATE EMPLOYEES COLLECTION
    // ============================================
    console.log('Creating employees collection...')
    
    try {
        await db.collection('employees').drop()
    } catch (err) {
        // collection doesn't exist
    }
    
    let employeesResult = await db.collection('employees').insertMany([
        { name: 'Alex Morgan', phone: '5555-0101', documents: [] },
        { name: 'Samir Khan', phone: '5555-0102', documents: [] },
        { name: 'Lina Perez', phone: '5555-0103', documents: [] },
        { name: 'Daniel Wu', phone: '5555-0104', documents: [] },
        { name: 'Fatima Noor', phone: '5555-0105', documents: [] }
    ])
    console.log('✓ 5 employees created')

    // Get employee IDs for shifts
    let employees = await db.collection('employees').find().toArray()
    let alexId = employees[0]._id
    let linaId = employees[2]._id

    // ============================================
    // 3. CREATE SHIFTS COLLECTION
    // ============================================
    console.log('Creating shifts collection...')
    
    try {
        await db.collection('shifts').drop()
    } catch (err) {
        // collection doesn't exist
    }
    
    await db.collection('shifts').insertMany([
        { date: '2026-01-05', startTime: '09:00', endTime: '15:00', employees: [alexId] },
        { date: '2026-01-05', startTime: '15:00', endTime: '21:00', employees: [] },
        { date: '2026-01-06', startTime: '09:00', endTime: '15:00', employees: [] },
        { date: '2026-01-06', startTime: '15:00', endTime: '21:00', employees: [linaId] },
        { date: '2026-01-07', startTime: '09:00', endTime: '15:00', employees: [] },
        { date: '2026-01-07', startTime: '15:00', endTime: '21:00', employees: [] },
        { date: '2026-01-08', startTime: '09:00', endTime: '15:00', employees: [linaId] },
        { date: '2026-01-08', startTime: '15:00', endTime: '21:00', employees: [linaId] },
        { date: '2026-01-09', startTime: '09:00', endTime: '15:00', employees: [] },
        { date: '2026-01-09', startTime: '15:00', endTime: '21:00', employees: [] }
    ])
    console.log('✓ 10 shifts created')
    console.log('  - Alex Morgan assigned to shift on 2026-01-05 09:00')
    console.log('  - Lina Perez assigned to shifts on 2026-01-06, 2026-01-08')

    // ============================================
    // 4. CREATE SESSIONS COLLECTION (empty)
    // ============================================
    console.log('Creating sessions collection...')
    
    try {
        await db.collection('sessions').drop()
    } catch (err) {
        // collection doesn't exist
    }
    
    await db.createCollection('sessions')
    console.log('✓ Sessions collection created')

    // ============================================
    // 5. CREATE TWOFACTOR_CODES COLLECTION (empty)
    // ============================================
    console.log('Creating twofactor_codes collection...')
    
    try {
        await db.collection('twofactor_codes').drop()
    } catch (err) {
        // collection doesn't exist
    }
    
    await db.createCollection('twofactor_codes')
    console.log('✓ Twofactor_codes collection created')

    // ============================================
    // 6. CREATE SECURITY_LOG COLLECTION (empty)
    // ============================================
    console.log('Creating security_log collection...')
    
    try {
        await db.collection('security_log').drop()
    } catch (err) {
        // collection doesn't exist
    }
    
    await db.createCollection('security_log')
    console.log('✓ Security_log collection created')

    // ============================================
    // DONE
    // ============================================
    console.log('')
    console.log('========================================')
    console.log('DATABASE SEEDED SUCCESSFULLY!')
    console.log('========================================')
    console.log('')
    console.log('Test accounts:')
    console.log('  Username: admin    Password: admin123')
    console.log('  Username: user1    Password: pass123')
    console.log('')
    console.log('Now run: node webapp.js')
    console.log('')

    await client.close()
}

// Run the seed
seedDatabase()
