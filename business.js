/**
 * Business Logic Layer - handles all the business rules and logic
 */

const persistence = require('./persistence')

/**
 * gets all employees (passthrough)
 * 
 * @returns {Array} list of employees
 */
async function getAllEmployees() {
    let employees = await persistence.getAllEmployees()
    return employees
}

/**
 * figures out the next employee id number
 * 
 * @returns {string} the next id like E007
 */
async function generateNextEmployeeId() {
    let employees = await persistence.getAllEmployees()
    
    let maxNum = 0
    for (let emp of employees) {
        // get number part after the E
        let num = parseInt(emp.employeeId.substring(1))
        if (num > maxNum) {
            maxNum = num
        }
    }
    
    let nextNum = maxNum + 1
    let padded = String(nextNum).padStart(3, '0')
    return 'E' + padded
}

/**
 * adds a new employee to the system
 * 
 * @param {string} name employee name
 * @param {string} phone phone number
 * @returns {Object} the created employee
 */
async function addEmployee(name, phone) {
    let newId = await generateNextEmployeeId()
    
    let newEmp = {
        employeeId: newId,
        name: name,
        phone: phone
    }
    
    await persistence.saveEmployee(newEmp)
    return newEmp
}

/**
 * Calculates the duration of a shift in hours
 * 
 * LLM Used: chatGPT
 * Prompt: "write a javascript function that takes startTime and endTime as strings 
 * in HH:MM format and returns the number of hours between them as a decimal number"
 * 
 * @param {string} startTime start time in HH:MM format
 * @param {string} endTime end time in HH:MM format
 * @returns {number} hours between the times as decimal
 */
function computeShiftDuration(startTime, endTime) {
    // split the times into hours and minutes
    let startParts = startTime.split(':')
    let startHours = parseInt(startParts[0])
    let startMins = parseInt(startParts[1])
    
    let endParts = endTime.split(':')
    let endHours = parseInt(endParts[0])
    let endMins = parseInt(endParts[1])
    
    // convert to total minutes
    let startTotal = startHours * 60 + startMins
    let endTotal = endHours * 60 + endMins
    
    // get difference and convert to hours
    let diffMins = endTotal - startTotal
    let hours = diffMins / 60
    
    return hours
}

/**
 * calculates total hours an employee works on a specific date
 * 
 * @param {string} empId employee id
 * @param {string} date the date to check (YYYY-MM-DD)
 * @returns {number} total hours for that day
 */
async function getEmployeeHoursOnDate(empId, date) {
    let assignments = await persistence.getAssignmentsByEmployee(empId)
    let shifts = await persistence.getAllShifts()
    
    let totalHours = 0
    
    for (let assign of assignments) {
        // find the shift details
        for (let shift of shifts) {
            if (shift.shiftId === assign.shiftId && shift.date === date) {
                let hours = computeShiftDuration(shift.startTime, shift.endTime)
                totalHours = totalHours + hours
            }
        }
    }
    
    return totalHours
}

/**
 * tries to assign employee to shift with all the checks
 * checks: employee exists, shift exists, not already assigned, and max hours not exceeded
 * 
 * @param {string} empId employee id
 * @param {string} shiftId shift id
 * @returns {Object} result with success boolean and message
 */
async function assignShift(empId, shiftId) {
    // check employee exists
    let employee = await persistence.findEmployee(empId)
    if (!employee) {
        return { success: false, message: 'Employee does not exist' }
    }
    
    // check shift exists
    let shift = await persistence.findShift(shiftId)
    if (!shift) {
        return { success: false, message: 'Shift does not exist' }
    }
    
    // check not already assigned
    let existing = await persistence.findAssignment(empId, shiftId)
    if (existing) {
        return { success: false, message: 'Employee already assigned to shift' }
    }
    
    // check max hours limit
    let config = await persistence.getConfig()
    let maxHours = config.maxDailyHours
    
    // get current hours for that day
    let currentHours = await getEmployeeHoursOnDate(empId, shift.date)
    
    // calculate how long this new shift is
    let newShiftHours = computeShiftDuration(shift.startTime, shift.endTime)
    
    // check if adding this shift would go over the limit
    let totalHours = currentHours + newShiftHours
    if (totalHours > maxHours) {
        return { success: false, message: 'Exceeds maximum daily hours (' + maxHours + ' hours)' }
    }
    
    // all checks passed, save the assignment
    let newAssign = {
        employeeId: empId,
        shiftId: shiftId
    }
    await persistence.saveAssignment(newAssign)
    
    return { success: true, message: 'Shift Recorded' }
}

/**
 * gets the schedule for an employee (their shift details)
 * 
 * @param {string} empId employee id
 * @returns {Array} list of shift details
 */
async function getEmployeeSchedule(empId) {
    let assignments = await persistence.getAssignmentsByEmployee(empId)
    let shifts = await persistence.getAllShifts()
    
    let schedule = []
    
    for (let assign of assignments) {
        for (let shift of shifts) {
            if (shift.shiftId === assign.shiftId) {
                schedule.push({
                    date: shift.date,
                    startTime: shift.startTime,
                    endTime: shift.endTime
                })
            }
        }
    }
    
    return schedule
}

module.exports = {
    getAllEmployees,
    addEmployee,
    assignShift,
    getEmployeeSchedule,
    computeShiftDuration
}
