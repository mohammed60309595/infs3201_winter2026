/**
 * Helper script to create test users in MongoDB
 * Run this ONCE before using the application
 * 
 * Usage: node create_users.js
 */

const { MongoClient } = require('mongodb')
const crypto = require('crypto')

// UPDATE THIS WITH YOUR CONNECTION STRING
const uri = 'mongodb+srv://60309595_db_user:j9FqN3esrhnX0EeY@assignment.byinlud.mongodb.net/'
const dbName = 'infs3201_winter2026'

/**
 * hashes a password using SHA256
 * 
 * @param {string} password the plain text password
 * @returns {string} the hashed password
 */
function hashPassword(password) {
    let hash = crypto.createHash('sha256')
    hash.update(password)
    return hash.digest('hex')
}

/**
 * creates test users in the database
 */
async function createUsers() {
    console.log('Creating test users...')
    
    let client = new MongoClient(uri)
    await client.connect()
    let db = client.db(dbName)
    
    // check if users already exist
    let existingUsers = await db.collection('users').countDocuments()
    if (existingUsers > 0) {
        console.log('Users already exist in database. Skipping creation.')
        await client.close()
        return
    }
    
    // create test users
    let users = [
        { 
            username: 'admin', 
            password: hashPassword('admin123') 
        },
        { 
            username: 'user1', 
            password: hashPassword('pass123') 
        }
    ]
    
    await db.collection('users').insertMany(users)
    
    console.log('')
    console.log('Test users created successfully!')
    console.log('')
    console.log('Username: admin')
    console.log('Password: admin123')
    console.log('')
    console.log('Username: user1')
    console.log('Password: pass123')
    console.log('')
    
    await client.close()
}

createUsers()
