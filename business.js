/**
 * Business Logic Layer - handles all business rules and logic
 */

const persistence = require('./persistence')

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
 * gets one employee by id
 * 
 * @param {string} empId employee id
 * @returns {Object|null} the employee or null
 */
async function getEmployee(empId) {
    let employee = await persistence.findEmployee(empId)
    return employee
}

/**
 * updates employee details
 * 
 * @param {string} empId employee id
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
 * @param {string} empId employee id
 * @returns {Array} list of shifts with details
 */
async function getEmployeeSchedule(empId) {
    let assignments = await persistence.getAssignmentsByEmployee(empId)
    let allShifts = await persistence.getAllShifts()
    
    let schedule = []
    
    for (let assign of assignments) {
        for (let shift of allShifts) {
            if (shift.shiftId === assign.shiftId) {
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
        }
    }
    
    // sort by date and start time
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

module.exports = {
    getAllEmployees,
    getEmployee,
    updateEmployee,
    validatePhone,
    validateName,
    getEmployeeSchedule
}