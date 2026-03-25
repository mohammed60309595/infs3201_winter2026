/**
 * Presentation Layer - Express web server with Handlebars
 * Includes authentication and security logging middleware
 */

const express = require('express')
const { engine } = require('express-handlebars')
const cookieParser = require('cookie-parser')
const business = require('./business')

const app = express()
const PORT = 8000

// setup handlebars (no layouts)
app.engine('handlebars', engine({ defaultLayout: false }))
app.set('view engine', 'handlebars')
app.set('views', './views')

// parse form data and cookies
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

/**
 * Middleware: Security Access Log
 * Logs all requests to security_log collection
 * Records: timestamp, username, url, method
 */
app.use(async function(req, res, next) {
    let username = null
    
    // try to get username from session if exists
    let sessionId = req.cookies.sessionId
    if (sessionId) {
        let session = await business.validateSession(sessionId)
        if (session) {
            username = session.username
        }
    }
    
    // log the access
    await business.logAccess(username, req.url, req.method)
    
    next()
})

/**
 * Middleware: Authentication check
 * Protects routes that require login
 * 
 * @param {Object} req request object
 * @param {Object} res response object
 * @param {Function} next next middleware
 */
async function requireAuth(req, res, next) {
    let sessionId = req.cookies.sessionId
    
    let session = await business.validateSession(sessionId)
    
    if (!session) {
        // no valid session, redirect to login
        res.redirect('/login?error=Please login to access this page')
        return
    }
    
    // store username in request for use in routes
    req.username = session.username
    
    // update cookie expiry to match session
    res.cookie('sessionId', sessionId, {
        httpOnly: true,
        expires: session.expiresAt
    })
    
    next()
}

/**
 * Login page - GET
 */
app.get('/login', function(req, res) {
    let error = req.query.error || null
    res.render('login', { error: error })
})

/**
 * Login form submission - POST
 */
app.post('/login', async function(req, res) {
    let username = req.body.username.trim()
    let password = req.body.password
    
    // validate credentials
    let user = await business.validateLogin(username, password)
    
    if (!user) {
        // invalid login
        res.redirect('/login?error=Invalid username or password')
        return
    }
    
    // create session
    let session = await business.createSession(username)
    
    // set cookie with session id
    res.cookie('sessionId', session.sessionId, {
        httpOnly: true,
        expires: session.expiresAt
    })
    
    // redirect to home page
    res.redirect('/')
})

/**
 * Logout - clears session and cookie
 */
app.get('/logout', async function(req, res) {
    let sessionId = req.cookies.sessionId
    
    // destroy session in database
    await business.destroySession(sessionId)
    
    // clear the cookie
    res.clearCookie('sessionId')
    
    // redirect to login with message
    res.redirect('/login?error=You have been logged out')
})

/**
 * Landing page - shows list of all employees (protected)
 */
app.get('/', requireAuth, async function(req, res) {
    let employees = await business.getAllEmployees()
    res.render('home', { employees: employees, username: req.username })
})

/**
 * Employee details page (protected)
 */
app.get('/employee/:empId', requireAuth, async function(req, res) {
    let empId = req.params.empId
    let employee = await business.getEmployee(empId)
    
    if (!employee) {
        res.send('Employee not found')
        return
    }
    
    let schedule = await business.getEmployeeSchedule(empId)
    
    res.render('employee', { 
        employee: employee,
        shifts: schedule,
        username: req.username
    })
})

/**
 * Edit employee page (protected)
 */
app.get('/edit/:empId', requireAuth, async function(req, res) {
    let empId = req.params.empId
    let employee = await business.getEmployee(empId)
    
    if (!employee) {
        res.send('Employee not found')
        return
    }
    
    res.render('edit', { employee: employee, username: req.username })
})

/**
 * Handle edit form submission (protected)
 */
app.post('/edit/:empId', requireAuth, async function(req, res) {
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
