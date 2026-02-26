/**
 * Persistence Layer - handles all MongoDB operations
 */

const { MongoClient } = require('mongodb')

// CHANGE THIS TO YOUR CONNECTION STRING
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
 * finds one employee by their id
 * 
 * @param {string} empId the employee id to find
 * @returns {Object|null} the employee or null if not found
 */
async function findEmployee(empId) {
    let database = await connect()
    let employee = await database.collection('employees').findOne({ employeeId: empId })
    return employee
}

/**
 * updates an existing employee in database
 * 
 * @param {string} empId the employee id to update
 * @param {string} name new name
 * @param {string} phone new phone
 */
async function updateEmployee(empId, name, phone) {
    let database = await connect()
    await database.collection('employees').updateOne(
        { employeeId: empId },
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
 * gets all assignments for one employee
 * 
 * @param {string} empId the employee id
 * @returns {Array} list of assignments for that employee
 */
async function getAssignmentsByEmployee(empId) {
    let database = await connect()
    let assignments = await database.collection('assignments').find({ employeeId: empId }).toArray()
    return assignments
}

module.exports = {
    connect,
    getAllEmployees,
    findEmployee,
    updateEmployee,
    getAllShifts,
    getAssignmentsByEmployee
}