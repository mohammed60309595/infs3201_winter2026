/**
 * Presentation Layer - handles all user interaction
 * menu display and input/output
 */

const business = require('./business')
const promptSync = require('prompt-sync')
const prompt = promptSync()

/**
 * displays the main menu
 */
function showMenu() {
    console.log('')
    console.log('1. Show all employees')
    console.log('2. Add new employee')
    console.log('3. Assign employee to shift')
    console.log('4. View employee schedule')
    console.log('5. Exit')
}

/**
 * displays all employees in a formatted table
 */
async function displayEmployees() {
    let employees = await business.getAllEmployees()
    
    // figure out the longest name for column width
    let maxLen = 19
    for (let emp of employees) {
        if (emp.name.length > maxLen) {
            maxLen = emp.name.length
        }
    }
    
    // print header
    let header = 'Employee ID  Name'
    for (let i = 0; i < maxLen - 4; i++) {
        header = header + ' '
    }
    header = header + '  Phone'
    console.log(header)
    
    // print separator line
    let sep = '-----------  '
    for (let i = 0; i < maxLen; i++) {
        sep = sep + '-'
    }
    sep = sep + '  ---------'
    console.log(sep)
    
    // print each employee
    for (let emp of employees) {
        let line = emp.employeeId + '        '
        line = line + emp.name
        // add padding after name
        for (let i = 0; i < maxLen - emp.name.length; i++) {
            line = line + ' '
        }
        line = line + '  ' + emp.phone
        console.log(line)
    }
}

/**
 * handles adding a new employee
 */
async function handleAddEmployee() {
    let name = prompt('Enter employee name: ')
    let phone = prompt('Enter phone number: ')
    
    await business.addEmployee(name, phone)
    console.log('Employee added...')
}

/**
 * handles assigning shift to employee
 */
async function handleAssignShift() {
    let empId = prompt('Enter employee ID: ')
    let shiftId = prompt('Enter shift ID: ')
    
    let result = await business.assignShift(empId, shiftId)
    console.log(result.message)
}

/**
 * displays employee schedule in csv format
 */
async function displaySchedule() {
    let empId = prompt('Enter employee ID: ')
    
    let schedule = await business.getEmployeeSchedule(empId)
    
    console.log('date,startTime,endTime')
    for (let s of schedule) {
        console.log(s.date + ',' + s.startTime + ',' + s.endTime)
    }
}

/**
 * main program loop
 */
async function main() {
    let running = true
    
    while (running) {
        showMenu()
        let choice = prompt('What is your choice> ')
        
        if (choice === '1') {
            await displayEmployees()
            console.log('')
        }
        else if (choice === '2') {
            await handleAddEmployee()
            console.log('')
        }
        else if (choice === '3') {
            await handleAssignShift()
            console.log('')
        }
        else if (choice === '4') {
            await displaySchedule()
            console.log('')
        }
        else if (choice === '5') {
            running = false
        }
        else {
            console.log('Invalid choice, try again')
        }
    }
    
    console.log('Goodbye!')
}

main()
