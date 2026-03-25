/**
 * Business Logic Layer - handles all business rules and logic
 */

const persistence = require('./persistence')
const crypto = require('crypto')

/**
 * gets all employees
 * 
 * @returns {Array} list of employees
 */
async function getAllEmployees() {
    let employees = await persistence.getAllEmployees()
    return employees
}

/**
 * gets one employee by ObjectId
 * 
 * @param {string} empId employee ObjectId as string
 * @returns {Object|null} the employee or null
 */
async function getEmployee(empId) {
    let employee = await persistence.findEmployee(empId)
    return employee
}

/**
 * updates employee details
 * 
 * @param {string} empId employee ObjectId as string
 * @param {string} name new name
 * @param {string} phone new phone
 */
async function updateEmployee(empId, name, phone) {
    await persistence.updateEmployee(empId, name, phone)
}

/**
 * validates phone number format (4 digits, dash, 4 digits)
 * 
 * @param {string} phone the phone to validate
 * @returns {boolean} true if valid
 */
function validatePhone(phone) {
    if (phone.length !== 9) {
        return false
    }
    
    for (let i = 0; i < 4; i++) {
        if (phone[i] < '0' || phone[i] > '9') {
            return false
        }
    }
    
    if (phone[4] !== '-') {
        return false
    }
    
    for (let i = 5; i < 9; i++) {
        if (phone[i] < '0' || phone[i] > '9') {
            return false
        }
    }
    
    return true
}

/**
 * validates name (must not be empty)
 * 
 * @param {string} name the name to validate
 * @returns {boolean} true if valid
 */
function validateName(name) {
    if (name.length === 0) {
        return false
    }
    return true
}

/**
 * gets employee schedule with shift details sorted by date and time
 * 
 * @param {string} empId employee ObjectId as string
 * @returns {Array} list of shifts with details
 */
async function getEmployeeSchedule(empId) {
    let shifts = await persistence.getShiftsByEmployee(empId)
    
    let schedule = []
    
    for (let i = 0; i < shifts.length; i++) {
        let shift = shifts[i]
        let isMorning = false
        let hour = parseInt(shift.startTime.split(':')[0])
        if (hour < 12) {
            isMorning = true
        }
        
        schedule.push({
            date: shift.date,
            startTime: shift.startTime,
            endTime: shift.endTime,
            isMorning: isMorning
        })
    }
    
    // sort by date and start time using bubble sort
    for (let i = 0; i < schedule.length - 1; i++) {
        for (let j = i + 1; j < schedule.length; j++) {
            let dateA = schedule[i].date + schedule[i].startTime
            let dateB = schedule[j].date + schedule[j].startTime
            if (dateA > dateB) {
                let temp = schedule[i]
                schedule[i] = schedule[j]
                schedule[j] = temp
            }
        }
    }
    
    return schedule
}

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
 * validates user login credentials
 * 
 * @param {string} username the username
 * @param {string} password the plain text password
 * @returns {Object|null} user object if valid, null if invalid
 */
async function validateLogin(username, password) {
    let user = await persistence.findUserByUsername(username)
    
    if (!user) {
        return null
    }
    
    let hashedPassword = hashPassword(password)
    
    if (user.password === hashedPassword) {
        return user
    }
    
    return null
}

/**
 * generates a random session id
 * 
 * @returns {string} random 64 character hex string
 */
function generateSessionId() {
    return crypto.randomBytes(32).toString('hex')
}

/**
 * creates a new session for a user
 * 
 * @param {string} username the username
 * @returns {Object} session info with sessionId and expiresAt
 */
async function createSession(username) {
    let sessionId = generateSessionId()
    // 5 minutes expiry
    let expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    
    await persistence.createSession(sessionId, username, expiresAt)
    
    return {
        sessionId: sessionId,
        expiresAt: expiresAt
    }
}

/**
 * validates a session and extends expiry if valid
 * 
 * @param {string} sessionId the session id from cookie
 * @returns {Object|null} session object if valid, null if invalid or expired
 */
async function validateSession(sessionId) {
    if (!sessionId) {
        return null
    }
    
    let session = await persistence.findSession(sessionId)
    
    if (!session) {
        return null
    }
    
    // check if session has expired
    let now = new Date()
    if (now > session.expiresAt) {
        // session expired, delete it
        await persistence.deleteSession(sessionId)
        return null
    }
    
    // session is valid, extend by 5 more minutes
    let newExpiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await persistence.updateSessionExpiry(sessionId, newExpiresAt)
    
    // update session object with new expiry
    session.expiresAt = newExpiresAt
    
    return session
}

/**
 * destroys a session (logout)
 * 
 * @param {string} sessionId the session id
 */
async function destroySession(sessionId) {
    if (sessionId) {
        await persistence.deleteSession(sessionId)
    }
}

/**
 * logs an access to security log
 * 
 * @param {string} username the username or null if not logged in
 * @param {string} url the url accessed
 * @param {string} method the HTTP method (GET, POST)
 */
async function logAccess(username, url, method) {
    let timestamp = new Date()
    await persistence.logAccess(timestamp, username, url, method)
}

module.exports = {
    getAllEmployees,
    getEmployee,
    updateEmployee,
    validatePhone,
    validateName,
    getEmployeeSchedule,
    hashPassword,
    validateLogin,
    createSession,
    validateSession,
    destroySession,
    logAccess
}
