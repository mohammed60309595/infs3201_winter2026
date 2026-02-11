/**
 * Persistence Layer - handles all file reading and writing
 */

const fs = require('fs/promises')

/**
 * reads employees from json file
 * 
 * @returns {Array} list of all employees
 */
async function getAllEmployees() {
    let raw = await fs.readFile('employees.json', 'utf8')
    let data = JSON.parse(raw)
    return data
}

/**
 * finds one employee by their id
 * 
 * @param {string} empId the employee id to find
 * @returns {Object|undefined} the employee or undefined if not found
 */
async function findEmployee(empId) {
    let raw = await fs.readFile('employees.json', 'utf8')
    let employees = JSON.parse(raw)
    
    for (let emp of employees) {
        if (emp.employeeId === empId) {
            return emp
        }
    }
    return undefined
}

/**
 * saves a new employee to the file
 * 
 * @param {Object} employee the employee object to save
 */
async function saveEmployee(employee) {
    let raw = await fs.readFile('employees.json', 'utf8')
    let employees = JSON.parse(raw)
    employees.push(employee)
    await fs.writeFile('employees.json', JSON.stringify(employees, null, 4))
}

/**
 * gets all shifts from file
 * 
 * @returns {Array} list of all shifts
 */
async function getAllShifts() {
    let raw = await fs.readFile('shifts.json', 'utf8')
    let data = JSON.parse(raw)
    return data
}

/**
 * finds one shift by its id
 * 
 * @param {string} shiftId the shift id to find
 * @returns {Object|undefined} the shift or undefined
 */
async function findShift(shiftId) {
    let raw = await fs.readFile('shifts.json', 'utf8')
    let shifts = JSON.parse(raw)
    
    for (let s of shifts) {
        if (s.shiftId === shiftId) {
            return s
        }
    }
    return undefined
}

/**
 * gets all assignments from file
 * 
 * @returns {Array} list of all assignments
 */
async function getAllAssignments() {
    let raw = await fs.readFile('assignments.json', 'utf8')
    let data = JSON.parse(raw)
    return data
}

/**
 * finds an assignment by employee and shift id
 * 
 * @param {string} empId employee id
 * @param {string} shiftId shift id
 * @returns {Object|undefined} the assignment or undefined
 */
async function findAssignment(empId, shiftId) {
    let raw = await fs.readFile('assignments.json', 'utf8')
    let assignments = JSON.parse(raw)
    
    for (let a of assignments) {
        if (a.employeeId === empId && a.shiftId === shiftId) {
            return a
        }
    }
    return undefined
}

/**
 * gets all assignments for one employee
 * 
 * @param {string} empId the employee id
 * @returns {Array} list of assignments for that employee
 */
async function getAssignmentsByEmployee(empId) {
    let raw = await fs.readFile('assignments.json', 'utf8')
    let assignments = JSON.parse(raw)
    
    let result = []
    for (let a of assignments) {
        if (a.employeeId === empId) {
            result.push(a)
        }
    }
    return result
}

/**
 * saves a new assignment to file
 * 
 * @param {Object} assignment the assignment to save
 */
async function saveAssignment(assignment) {
    let raw = await fs.readFile('assignments.json', 'utf8')
    let assignments = JSON.parse(raw)
    assignments.push(assignment)
    await fs.writeFile('assignments.json', JSON.stringify(assignments, null, 4))
}

/**
 * gets the config settings from config.json
 * 
 * @returns {Object} the config object
 */
async function getConfig() {
    let raw = await fs.readFile('config.json', 'utf8')
    let config = JSON.parse(raw)
    return config
}

module.exports = {
    getAllEmployees,
    findEmployee,
    saveEmployee,
    getAllShifts,
    findShift,
    getAllAssignments,
    findAssignment,
    getAssignmentsByEmployee,
    saveAssignment,
    getConfig
}
