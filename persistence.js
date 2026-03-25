/**
 * Persistence Layer - handles all MongoDB operations
 */

const { MongoClient, ObjectId } = require('mongodb')

// UPDATE THIS WITH YOUR CONNECTION STRING
const uri = 'mongodb+srv://60309595_db_user:j9FqN3esrhnX0EeY@assignment.byinlud.mongodb.net/'
const dbName = 'infs3201_winter2026'

let client = null
let db = null

/**
 * connects to mongodb database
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
    return db
}

/**
 * gets all employees from database
 * 
 * @returns {Array} list of all employees
 */
async function getAllEmployees() {
    let database = await connect()
    let employees = await database.collection('employees').find({}).toArray()
    return employees
}

/**
 * finds one employee by ObjectId
 * 
 * @param {string} empId the employee ObjectId as string
 * @returns {Object|null} the employee or null if not found
 */
async function findEmployee(empId) {
    let database = await connect()
    let empObjectId = new ObjectId(empId)
    let employee = await database.collection('employees').findOne({ _id: empObjectId })
    return employee
}

/**
 * updates an existing employee in database
 * 
 * @param {string} empId the employee ObjectId as string
 * @param {string} name new name
 * @param {string} phone new phone
 */
async function updateEmployee(empId, name, phone) {
    let database = await connect()
    let empObjectId = new ObjectId(empId)
    await database.collection('employees').updateOne(
        { _id: empObjectId },
        { $set: { name: name, phone: phone } }
    )
}

/**
 * gets all shifts from database
 * 
 * @returns {Array} list of all shifts
 */
async function getAllShifts() {
    let database = await connect()
    let shifts = await database.collection('shifts').find({}).toArray()
    return shifts
}

/**
 * gets shifts that contain a specific employee
 * 
 * @param {string} empId employee ObjectId as string
 * @returns {Array} list of shifts for that employee
 */
async function getShiftsByEmployee(empId) {
    let database = await connect()
    let empObjectId = new ObjectId(empId)
    let shifts = await database.collection('shifts').find({ 
        employees: empObjectId 
    }).toArray()
    return shifts
}

/**
 * finds user by username
 * 
 * @param {string} username the username
 * @returns {Object|null} the user or null
 */
async function findUserByUsername(username) {
    let database = await connect()
    let user = await database.collection('users').findOne({ username: username })
    return user
}

/**
 * creates a new session in database
 * 
 * @param {string} sessionId the session id
 * @param {string} username the username
 * @param {Date} expiresAt expiration time
 */
async function createSession(sessionId, username, expiresAt) {
    let database = await connect()
    await database.collection('sessions').insertOne({
        sessionId: sessionId,
        username: username,
        expiresAt: expiresAt
    })
}

/**
 * finds a session by session id
 * 
 * @param {string} sessionId the session id
 * @returns {Object|null} the session or null
 */
async function findSession(sessionId) {
    let database = await connect()
    let session = await database.collection('sessions').findOne({ sessionId: sessionId })
    return session
}

/**
 * updates session expiry time
 * 
 * @param {string} sessionId the session id
 * @param {Date} newExpiresAt new expiration time
 */
async function updateSessionExpiry(sessionId, newExpiresAt) {
    let database = await connect()
    await database.collection('sessions').updateOne(
        { sessionId: sessionId },
        { $set: { expiresAt: newExpiresAt } }
    )
}

/**
 * deletes a session
 * 
 * @param {string} sessionId the session id
 */
async function deleteSession(sessionId) {
    let database = await connect()
    await database.collection('sessions').deleteOne({ sessionId: sessionId })
}

/**
 * logs an access entry to security log
 * 
 * @param {Date} timestamp the time of access
 * @param {string} username the username or null
 * @param {string} url the url accessed
 * @param {string} method GET or POST
 */
async function logAccess(timestamp, username, url, method) {
    let database = await connect()
    await database.collection('security_log').insertOne({
        timestamp: timestamp,
        username: username,
        url: url,
        method: method
    })
}

module.exports = {
    connect,
    getAllEmployees,
    findEmployee,
    updateEmployee,
    getAllShifts,
    getShiftsByEmployee,
    findUserByUsername,
    createSession,
    findSession,
    updateSessionExpiry,
    deleteSession,
    logAccess,
    ObjectId
}
