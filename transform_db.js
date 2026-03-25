/**
 * Database Transformation Script
 * Converts Assignment 3 schema to Assignment 4 schema
 * 
 * Run this script ONCE to migrate your database
 * Make a backup of your database before running!
 * 
 * Usage: node transform_db.js
 */

const { MongoClient, ObjectId } = require('mongodb')

// UPDATE THIS WITH YOUR CONNECTION STRING
const uri = 'mongodb+srv://60309595_db_user:j9FqN3esrhnX0EeY@assignment.byinlud.mongodb.net/'
const dbName = 'infs3201_winter2026'

let client = null
let db = null

/**
 * connects to mongodb
 * 
 * @returns {Object} database connection
 */
async function connect() {
    if (db) {
        return db
    }
    client = new MongoClient(uri)
    await client.connect()
    db = client.db(dbName)
    console.log('Connected to database: ' + dbName)
    return db
}

/**
 * Step 1: Add empty employees array to each shift
 * This prepares the shifts collection for embedding
 */
async function step1_addEmptyEmployeesArray() {
    console.log('\n--- Step 1: Adding empty employees array to shifts ---')
    
    let database = await connect()
    
    let result = await database.collection('shifts').updateMany(
        {},
        { $set: { employees: [] } }
    )
    
    console.log('Modified ' + result.modifiedCount + ' shifts')
    console.log('Step 1 complete!')
}

/**
 * Step 2: Embed employee ObjectIds into shifts based on assignments
 * Goes through assignments collection and adds employee ObjectIds to shift
 */
async function step2_embedEmployeesInShifts() {
    console.log('\n--- Step 2: Embedding employees into shifts ---')
    
    let database = await connect()
    
    // get all assignments
    let assignments = await database.collection('assignments').find({}).toArray()
    console.log('Found ' + assignments.length + ' assignments to process')
    
    let embedded = 0
    
    for (let i = 0; i < assignments.length; i++) {
        let assign = assignments[i]
        
        // find the employee by employeeId to get their ObjectId
        let employee = await database.collection('employees').findOne({ 
            employeeId: assign.employeeId 
        })
        
        if (!employee) {
            console.log('Warning: Employee not found: ' + assign.employeeId)
            continue
        }
        
        // find the shift by shiftId and add employee ObjectId to array
        let result = await database.collection('shifts').updateOne(
            { shiftId: assign.shiftId },
            { $push: { employees: employee._id } }
        )
        
        if (result.modifiedCount > 0) {
            embedded++
            console.log('Embedded ' + assign.employeeId + ' into shift ' + assign.shiftId)
        }
    }
    
    console.log('Embedded ' + embedded + ' employee references into shifts')
    console.log('Step 2 complete!')
}

/**
 * Step 3: Remove unnecessary fields and collections
 * Cleans up the old relational-style fields
 */
async function step3_removeUnnecessaryItems() {
    console.log('\n--- Step 3: Removing unnecessary items ---')
    
    let database = await connect()
    
    // 1. Remove employeeId from employees collection
    let empResult = await database.collection('employees').updateMany(
        {},
        { $unset: { employeeId: "" } }
    )
    console.log('Removed employeeId from ' + empResult.modifiedCount + ' employees')
    
    // 2. Remove shiftId from shifts collection
    let shiftResult = await database.collection('shifts').updateMany(
        {},
        { $unset: { shiftId: "" } }
    )
    console.log('Removed shiftId from ' + shiftResult.modifiedCount + ' shifts')
    
    // 3. Drop assignments collection
    try {
        await database.collection('assignments').drop()
        console.log('Dropped assignments collection')
    } catch (err) {
        console.log('Note: assignments collection may already be dropped')
    }
    
    console.log('Step 3 complete!')
    
    /*
     * Alternative: If you prefer to do this manually in MongoDB Compass or shell:
     * 
     * db.employees.updateMany({}, { $unset: { employeeId: "" } })
     * db.shifts.updateMany({}, { $unset: { shiftId: "" } })
     * db.assignments.drop()
     */
}

/**
 * Run all transformation steps in order
 */
async function runTransformation() {
    console.log('===========================================')
    console.log('Starting Database Transformation')
    console.log('===========================================')
    
    try {
        await step1_addEmptyEmployeesArray()
        await step2_embedEmployeesInShifts()
        await step3_removeUnnecessaryItems()
        
        console.log('\n===========================================')
        console.log('Transformation Complete!')
        console.log('===========================================')
        console.log('\nYour database has been migrated to Assignment 4 schema.')
        console.log('Please verify the data in MongoDB Compass.')
        
    } catch (err) {
        console.log('ERROR: ' + err.message)
    }
    
    // close connection
    if (client) {
        await client.close()
    }
}

// Run the transformation
runTransformation()
