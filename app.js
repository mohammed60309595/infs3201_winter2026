/**
 * Presentation Layer - Express web server with Handlebars
 */

const express = require('express')
const { engine } = require('express-handlebars')
const business = require('./business')

const app = express()
const PORT = 8000

// setup handlebars (no layouts)
app.engine('handlebars', engine({ defaultLayout: false }))
app.set('view engine', 'handlebars')
app.set('views', './views')

// parse form data
app.use(express.urlencoded({ extended: true }))

/**
 * Landing page - shows list of all employees
 */
app.get('/', async function(req, res) {
    let employees = await business.getAllEmployees()
    res.render('home', { employees: employees })
})

/**
 * Employee details page - shows one employee info and their shifts
 */
app.get('/employee/:empId', async function(req, res) {
    let empId = req.params.empId
    let employee = await business.getEmployee(empId)
    
    if (!employee) {
        res.send('Employee not found')
        return
    }
    
    let schedule = await business.getEmployeeSchedule(empId)
    
    res.render('employee', { 
        employee: employee,
        shifts: schedule
    })
})

/**
 * Edit employee page - shows form to edit employee details
 */
app.get('/edit/:empId', async function(req, res) {
    let empId = req.params.empId
    let employee = await business.getEmployee(empId)
    
    if (!employee) {
        res.send('Employee not found')
        return
    }
    
    res.render('edit', { employee: employee })
})

/**
 * Handle edit form submission
 */
app.post('/edit/:empId', async function(req, res) {
    let empId = req.params.empId
    
    // trim inputs
    let name = req.body.name.trim()
    let phone = req.body.phone.trim()
    
    // validate name
    if (!business.validateName(name)) {
        res.send('Name cannot be empty')
        return
    }
    
    // validate phone
    if (!business.validatePhone(phone)) {
        res.send('Phone must be 4 digits, a dash, then 4 digits (e.g. 1234-5678)')
        return
    }
    
    // update in database
    await business.updateEmployee(empId, name, phone)
    
    // PRG - redirect to home
    res.redirect('/')
})

// start server
app.listen(PORT, function() {
    console.log('Server running on http://127.0.0.1:' + PORT)
})