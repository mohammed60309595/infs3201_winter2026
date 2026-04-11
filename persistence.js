/**
 * Persistence Layer
 * 
 * This module handles all database operations and file system interactions.
 * It provides functions for user authentication, session management,
 * employee data, and document storage.
 * 
 * @module persistence
 */

const fs = require('fs/promises')
const path = require('path')
const mongodb = require('mongodb')
const crypto = require('crypto')

/** @type {mongodb.MongoClient|undefined} Cached MongoDB client */
let cachedClient = undefined

/** @type {mongodb.Db|undefined} Cached database reference */
let cachedDb = undefined

/**
 * Connects to the MongoDB database and returns the database object.
 * Uses connection pooling by caching the client and database.
 * 
 * @returns {Promise<mongodb.Db>} The MongoDB database object
 */
async function getDatabase() {
    if (cachedClient) {
        return cachedDb
    }
    cachedClient = new mongodb.MongoClient('mongodb+srv://mohd60309595:X9ZMK9xb7NK6FMxS@cluster.9xzmqwt.mongodb.net/')
    await cachedClient.connect()
    cachedDb = cachedClient.db('infs3201_winter2026')
    return cachedDb
}

/**
 * Disconnects from the MongoDB database.
 * Should be called when the application shuts down.
 * 
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
    if (!cachedClient) {
        return
    }
    await cachedClient.close()
    cachedClient = undefined
    cachedDb = undefined
}

/**
 * Retrieves all employees from the database.
 * 
 * @returns {Promise<Array<{_id: mongodb.ObjectId, name: string, phone: string, documents: Array}>>} Array of employee objects
 */
async function getAllEmployees() {
    let db = await getDatabase()
    let employeesCollection = db.collection('employees')
    let result = await employeesCollection.find().toArray()
    return result
}

/**
 * Finds a single employee by their ObjectId.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<{_id: mongodb.ObjectId, name: string, phone: string, documents: Array}|null>} The employee object or null if not found
 */
async function findEmployee(empId) {
    let db = await getDatabase()
    let employeesCollection = db.collection('employees')
    let result = await employeesCollection.findOne({_id: new mongodb.ObjectId(empId)})
    return result
}

/**
 * Updates an employee's name and phone number.
 * 
 * @param {Object} empDetails - The employee details to update
 * @param {string} empDetails.employeeId - The employee ObjectId as a string
 * @param {string} empDetails.employeeName - The new name
 * @param {string} empDetails.employeePhone - The new phone number
 * @returns {Promise<string>} Returns "OK" if successful
 */
async function updateEmployee(empDetails) {
    let db = await getDatabase()
    let employees = db.collection('employees')
    let empMongoId = new mongodb.ObjectId(empDetails.employeeId)
    await employees.updateOne(
        { _id: empMongoId }, 
        { $set: { name: empDetails.employeeName, phone: empDetails.employeePhone } }
    )
    return "OK"
}

/**
 * Gets all shifts assigned to a specific employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<Array<{_id: mongodb.ObjectId, date: string, startTime: string, endTime: string}>>} Array of shift objects
 */
async function getEmployeeShifts(empId) {
    let db = await getDatabase()
    let empObjectId = new mongodb.ObjectId(empId)
    let shiftCollection = db.collection('shifts')
    let shiftDetails = await shiftCollection.find({ employees: empObjectId }).toArray()
    return shiftDetails
}

/**
 * Checks if the provided username and password are valid.
 * Password is hashed using SHA256 before comparison.
 * 
 * @param {string} username - The username to check
 * @param {string} password - The plain text password
 * @returns {Promise<Object|null>} The user object if credentials are valid, null otherwise
 */
async function checkCredentials(username, password) {
    let hashedPassword = crypto.createHash('sha256').update(password).digest('hex')
    let db = await getDatabase()
    let users = db.collection('users')
    let result = await users.findOne({
        user: username,
        password: hashedPassword
    })
    return result
}

/**
 * Gets a user by their username.
 * 
 * @param {string} username - The username to find
 * @returns {Promise<{user: string, password: string, email: string, failedAttempts: number, locked: boolean}|null>} The user object or null
 */
async function getUser(username) {
    let db = await getDatabase()
    let users = db.collection('users')
    let result = await users.findOne({ user: username })
    return result
}

/**
 * Updates the failed login attempt count for a user.
 * 
 * @param {string} username - The username to update
 * @param {number} attempts - The new attempt count
 * @returns {Promise<void>}
 */
async function updateFailedAttempts(username, attempts) {
    let db = await getDatabase()
    let users = db.collection('users')
    await users.updateOne(
        { user: username },
        { $set: { failedAttempts: attempts } }
    )
}

/**
 * Locks a user account to prevent further login attempts.
 * 
 * @param {string} username - The username to lock
 * @returns {Promise<void>}
 */
async function lockAccount(username) {
    let db = await getDatabase()
    let users = db.collection('users')
    await users.updateOne(
        { user: username },
        { $set: { locked: true } }
    )
}

/**
 * Resets the failed login attempt count to zero.
 * Called after a successful login.
 * 
 * @param {string} username - The username to reset
 * @returns {Promise<void>}
 */
async function resetFailedAttempts(username) {
    let db = await getDatabase()
    let users = db.collection('users')
    await users.updateOne(
        { user: username },
        { $set: { failedAttempts: 0 } }
    )
}

/**
 * Creates a new session in the database.
 * 
 * @param {string} sessionId - The unique session identifier
 * @param {number} timeout - Session timeout in seconds
 * @param {Object} data - Session data to store
 * @param {string} data.user - The username associated with the session
 * @returns {Promise<void>}
 */
async function createSession(sessionId, timeout, data) {
    let db = await getDatabase()
    let sessions = db.collection('sessions')
    let expiresAt = new Date(Date.now() + timeout * 1000)
    await sessions.insertOne({
        id: sessionId,
        expiry: expiresAt,
        data: data
    })
}

/**
 * Retrieves the data associated with a session.
 * 
 * @param {string} sessionId - The session identifier
 * @returns {Promise<{user: string}|null>} The session data or null if not found
 */
async function getSessionData(sessionId) {
    let db = await getDatabase()
    let sessions = db.collection('sessions')
    let result = await sessions.findOne({ id: sessionId })
    if (result) {
        return result.data
    }
    return null
}

/**
 * Extends the expiry time of an existing session.
 * 
 * @param {string} sessionId - The session identifier
 * @param {number} seconds - Number of seconds to extend the session
 * @returns {Promise<boolean>} True if the session was extended successfully
 */
async function extendSession(sessionId, seconds) {
    let db = await getDatabase()
    let sessions = db.collection('sessions')
    let newExpiry = new Date(Date.now() + seconds * 1000)
    let result = await sessions.updateOne(
        { id: sessionId }, 
        { $set: { expiry: newExpiry } }
    )
    return result.modifiedCount === 1
}

/**
 * Deletes a session from the database.
 * 
 * @param {string} sessionId - The session identifier to delete
 * @returns {Promise<void>}
 */
async function deleteSession(sessionId) {
    let db = await getDatabase()
    let sessions = db.collection('sessions')
    await sessions.deleteOne({ id: sessionId })
}

/**
 * Logs an event to the security log collection.
 * 
 * @param {string} username - The username associated with the event
 * @param {string} url - The URL that was accessed
 * @param {string} method - The HTTP method used (GET, POST, etc.)
 * @returns {Promise<void>}
 */
async function logEvent(username, url, method) {
    let db = await getDatabase()
    let securityLog = db.collection('security_log')
    let timestamp = new Date()
    await securityLog.insertOne({
        timestamp: timestamp,
        username: username,
        url: url,
        method: method
    })
}

/**
 * Stores a 2FA code for a user.
 * Any existing codes for the user are removed first.
 * 
 * @param {string} username - The username to store the code for
 * @param {string} code - The 6-digit verification code
 * @param {Date} expiresAt - When the code expires
 * @returns {Promise<void>}
 */
async function store2FACode(username, code, expiresAt) {
    let db = await getDatabase()
    let twoFactorCodes = db.collection('twofactor_codes')
    
    // remove any existing codes for this user
    await twoFactorCodes.deleteMany({ username: username })
    
    // store new code
    await twoFactorCodes.insertOne({
        username: username,
        code: code,
        expiresAt: expiresAt
    })
}

/**
 * Verifies a 2FA code for a user.
 * The code is deleted after successful verification.
 * 
 * @param {string} username - The username to verify
 * @param {string} code - The code to verify
 * @returns {Promise<boolean>} True if the code is valid and not expired
 */
async function verify2FACode(username, code) {
    let db = await getDatabase()
    let twoFactorCodes = db.collection('twofactor_codes')
    
    let result = await twoFactorCodes.findOne({
        username: username,
        code: code
    })
    
    if (!result) {
        return false
    }
    
    // check if expired
    if (new Date() > result.expiresAt) {
        await twoFactorCodes.deleteOne({ username: username })
        return false
    }
    
    // delete the code after successful verification
    await twoFactorCodes.deleteOne({ username: username })
    
    return true
}

/**
 * Adds a document reference to an employee's documents array.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @param {Object} docInfo - Document information
 * @param {string} docInfo.filename - The stored filename
 * @param {string} docInfo.originalName - The original filename
 * @param {Date} docInfo.uploadDate - When the document was uploaded
 * @returns {Promise<boolean>} True if successful
 */
async function addEmployeeDocument(empId, docInfo) {
    let db = await getDatabase()
    let employees = db.collection('employees')
    let empMongoId = new mongodb.ObjectId(empId)
    
    await employees.updateOne(
        { _id: empMongoId },
        { $push: { documents: docInfo } }
    )
    return true
}

/**
 * Gets all documents for an employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<Array<{filename: string, originalName: string, uploadDate: Date}>>} Array of document objects
 */
async function getEmployeeDocuments(empId) {
    let employee = await findEmployee(empId)
    if (employee && employee.documents) {
        return employee.documents
    }
    return []
}

/**
 * Counts the number of documents for an employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<number>} The number of documents
 */
async function countEmployeeDocuments(empId) {
    let docs = await getEmployeeDocuments(empId)
    return docs.length
}

/**
 * Deletes a document from an employee's documents array.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @param {string} filename - The filename to delete
 * @returns {Promise<void>}
 */
async function deleteEmployeeDocument(empId, filename) {
    let db = await getDatabase()
    let employees = db.collection('employees')
    let empMongoId = new mongodb.ObjectId(empId)
    
    await employees.updateOne(
        { _id: empMongoId },
        { $pull: { documents: { filename: filename } } }
    )
}

module.exports = {
    getDatabase,
    disconnectDatabase,
    getAllEmployees,
    findEmployee,
    updateEmployee,
    getEmployeeShifts,
    checkCredentials,
    getUser,
    updateFailedAttempts,
    lockAccount,
    resetFailedAttempts,
    createSession,
    getSessionData,
    extendSession,
    deleteSession,
    logEvent,
    store2FACode,
    verify2FACode,
    addEmployeeDocument,
    getEmployeeDocuments,
    countEmployeeDocuments,
    deleteEmployeeDocument
}
