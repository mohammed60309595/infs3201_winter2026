/**
 * Business Logic Layer
 * 
 * This module handles all business rules and logic including:
 * - Employee management
 * - Authentication with 2FA
 * - Session management
 * - Document validation
 * 
 * @module business
 */

const persistence = require('./persistence.js')
const emailSystem = require('./emailSystem.js')
const crypto = require('crypto')

/**
 * Retrieves all employees from the database.
 * 
 * @returns {Promise<Array<{_id: Object, name: string, phone: string}>>} Array of employee objects
 */
async function getAllEmployees() {
    return await persistence.getAllEmployees()
}

/**
 * Gets a single employee by their ObjectId.
 * 
 * @param {string} id - The employee ObjectId as a string
 * @returns {Promise<{_id: Object, name: string, phone: string}|null>} The employee object or null
 */
async function getEmployee(id) {
    return await persistence.findEmployee(id)
}

/**
 * Gets all shifts assigned to an employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<Array<{date: string, startTime: string, endTime: string}>>} Array of shift objects
 */
async function getEmployeeShifts(empId) {
    return await persistence.getEmployeeShifts(empId)
}

/**
 * Updates an employee's information.
 * 
 * @param {Object} emp - The employee details
 * @param {string} emp.employeeId - The employee ObjectId as a string
 * @param {string} emp.employeeName - The new name
 * @param {string} emp.employeePhone - The new phone number
 * @returns {Promise<string>} Returns "OK" if successful
 */
async function updateEmployee(emp) {
    return await persistence.updateEmployee(emp)
}

/**
 * Generates a random 6-digit code for 2FA.
 * 
 * @returns {string} A 6-digit numeric code
 */
function generate2FACode() {
    let code = ''
    for (let i = 0; i < 6; i++) {
        code = code + Math.floor(Math.random() * 10)
    }
    return code
}

/**
 * Attempts to login a user (Step 1 of 2FA).
 * Validates credentials, handles failed attempts, and sends 2FA code.
 * 
 * - After 3 failed attempts: sends suspicious activity email
 * - After 10 failed attempts: locks the account
 * 
 * @param {string} username - The username
 * @param {string} password - The plain text password
 * @returns {Promise<{success: boolean, requires2FA?: boolean, username?: string, message: string}>} Result object
 */
async function attemptLogin(username, password) {
    // check if user exists
    let user = await persistence.getUser(username)
    
    if (!user) {
        return { success: false, message: 'Invalid username or password' }
    }
    
    // check if account is locked
    if (user.locked === true) {
        return { success: false, message: 'Account is locked. Contact administrator.' }
    }
    
    // check credentials
    let validUser = await persistence.checkCredentials(username, password)
    
    if (!validUser) {
        // increment failed attempts
        let currentAttempts = user.failedAttempts || 0
        let newAttempts = currentAttempts + 1
        
        await persistence.updateFailedAttempts(username, newAttempts)
        
        // check for suspicious activity (3 failed attempts)
        if (newAttempts === 3) {
            let email = user.email || username + '@example.com'
            emailSystem.sendSuspiciousActivityWarning(email, username)
        }
        
        // check for account lock (10 failed attempts)
        if (newAttempts >= 10) {
            await persistence.lockAccount(username)
            let email = user.email || username + '@example.com'
            emailSystem.sendAccountLockedNotification(email, username)
            return { success: false, message: 'Account is locked due to too many failed attempts.' }
        }
        
        return { success: false, message: 'Invalid username or password' }
    }
    
    // credentials are valid - generate 2FA code
    let code = generate2FACode()
    let expiresAt = new Date(Date.now() + 3 * 60 * 1000) // 3 minutes
    
    await persistence.store2FACode(username, code, expiresAt)
    
    // send email with code
    let email = user.email || username + '@example.com'
    emailSystem.send2FACode(email, code)
    
    return { 
        success: true, 
        requires2FA: true, 
        username: username,
        message: '2FA code sent to your email' 
    }
}

/**
 * Verifies a 2FA code and starts a session (Step 2 of 2FA).
 * 
 * @param {string} username - The username
 * @param {string} code - The 6-digit code entered by the user
 * @returns {Promise<{sessionId: string, duration: number}|null>} Session details or null if invalid
 */
async function verify2FAAndStartSession(username, code) {
    let valid = await persistence.verify2FACode(username, code)
    
    if (!valid) {
        return null
    }
    
    // reset failed attempts on successful login
    await persistence.resetFailedAttempts(username)
    
    // create session
    let sessionId = crypto.randomUUID()
    await persistence.createSession(sessionId, 5 * 60, { user: username })
    
    return { sessionId: sessionId, duration: 5 * 60 }
}

/**
 * Checks if a session is valid and not expired.
 * 
 * @param {string} session - The session identifier
 * @returns {Promise<boolean>} True if the session is valid
 */
async function validSession(session) {
    let result = await persistence.getSessionData(session)
    return result != null
}

/**
 * Extends a session's validity by 5 minutes.
 * 
 * @param {string} session - The session identifier
 * @returns {Promise<number>} The extension time in seconds
 */
async function extendSession(session) {
    let extension = 5 * 60
    await persistence.extendSession(session, extension)
    return extension
}

/**
 * Ends a session (logout).
 * 
 * @param {string} sessionId - The session identifier
 * @returns {Promise<void>}
 */
async function endSession(sessionId) {
    await persistence.deleteSession(sessionId)
}

/**
 * Logs an event to the security log.
 * 
 * @param {string} sessionId - The session identifier
 * @param {string} url - The URL accessed
 * @param {string} method - The HTTP method
 * @returns {Promise<void>}
 */
async function logEvent(sessionId, url, method) {
    let sessionData = await persistence.getSessionData(sessionId)
    let username = ''
    if (sessionData) {
        username = sessionData.user
    }
    await persistence.logEvent(username, url, method)
}

/**
 * Validates a file upload for employee documents.
 * Checks: file exists, is PDF, under 2MB, employee has less than 5 documents.
 * 
 * @param {Object} file - The uploaded file object from multer
 * @param {string} file.mimetype - The file MIME type
 * @param {number} file.size - The file size in bytes
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<{valid: boolean, message: string}>} Validation result
 */
async function validateDocumentUpload(file, empId) {
    // check if file exists
    if (!file) {
        return { valid: false, message: 'No file uploaded' }
    }
    
    // check file type - PDF only
    if (file.mimetype !== 'application/pdf') {
        return { valid: false, message: 'Only PDF files are allowed' }
    }
    
    // check file size - max 2MB
    let maxSize = 2 * 1024 * 1024
    if (file.size > maxSize) {
        return { valid: false, message: 'File size must not exceed 2MB' }
    }
    
    // check document count - max 5
    let docCount = await persistence.countEmployeeDocuments(empId)
    if (docCount >= 5) {
        return { valid: false, message: 'Maximum 5 documents allowed per employee' }
    }
    
    return { valid: true, message: 'OK' }
}

/**
 * Saves a document reference for an employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @param {Object} docInfo - Document information
 * @param {string} docInfo.filename - The stored filename
 * @param {string} docInfo.originalName - The original filename
 * @param {Date} docInfo.uploadDate - The upload date
 * @returns {Promise<boolean>} True if successful
 */
async function saveEmployeeDocument(empId, docInfo) {
    return await persistence.addEmployeeDocument(empId, docInfo)
}

/**
 * Gets all documents for an employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @returns {Promise<Array<{filename: string, originalName: string, uploadDate: Date}>>} Array of documents
 */
async function getEmployeeDocuments(empId) {
    return await persistence.getEmployeeDocuments(empId)
}

/**
 * Deletes a document from an employee.
 * 
 * @param {string} empId - The employee ObjectId as a string
 * @param {string} filename - The filename to delete
 * @returns {Promise<void>}
 */
async function deleteEmployeeDocument(empId, filename) {
    await persistence.deleteEmployeeDocument(empId, filename)
}

/**
 * Gets the username associated with a session.
 * 
 * @param {string} sessionId - The session identifier
 * @returns {Promise<string|null>} The username or null
 */
async function getUsernameFromSession(sessionId) {
    let sessionData = await persistence.getSessionData(sessionId)
    if (sessionData) {
        return sessionData.user
    }
    return null
}

module.exports = {
    getAllEmployees,
    getEmployee,
    getEmployeeShifts,
    updateEmployee,
    attemptLogin,
    verify2FAAndStartSession,
    validSession,
    extendSession,
    endSession,
    logEvent,
    validateDocumentUpload,
    saveEmployeeDocument,
    getEmployeeDocuments,
    deleteEmployeeDocument,
    getUsernameFromSession
}
