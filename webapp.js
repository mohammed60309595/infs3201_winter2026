/**
 * Presentation Layer - Express Web Application
 * 
 * This module handles all HTTP routes and user interactions including:
 * - User authentication with 2FA
 * - Employee management views
 * - Document upload and download
 * 
 * @module webapp
 */

const express = require('express')
const handlebars = require('express-handlebars')
const cookieParser = require('cookie-parser')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const business = require('./business.js')

const app = express()
const PORT = 8000

// Setup handlebars template engine
app.set('view engine', 'hbs')
app.set('views', __dirname + '/template')
app.engine('hbs', handlebars.engine())

// Middleware setup
app.use('/public', express.static(__dirname + '/static'))
app.use(express.urlencoded({ extended: false }))
app.use(cookieParser())

/**
 * Configure multer for file uploads.
 * Files are stored in the uploads folder (not publicly accessible).
 */
const storage = multer.diskStorage({
    /**
     * Sets the destination folder for uploaded files.
     * 
     * @param {Object} req - Express request object
     * @param {Object} file - Uploaded file object
     * @param {Function} cb - Callback function
     */
    destination: function(req, file, cb) {
        let uploadDir = __dirname + '/uploads'
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir)
        }
        cb(null, uploadDir)
    },
    /**
     * Generates a unique filename for the uploaded file.
     * 
     * @param {Object} req - Express request object
     * @param {Object} file - Uploaded file object
     * @param {Function} cb - Callback function
     */
    filename: function(req, file, cb) {
        let uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + '.pdf'
        cb(null, uniqueName)
    }
})

const upload = multer({ storage: storage })

/**
 * Middleware: Security Access Logging
 * Logs all requests to the security_log collection.
 */
app.use(async function(req, res, next) {
    let sessionId = req.cookies.session
    await business.logEvent(sessionId, req.url, req.method)
    next()
})

/**
 * GET /login - Display the login page.
 */
app.get('/login', function(req, res) {
    let message = req.query.msg || ''
    res.render('login', { message: message, layout: undefined })
})

/**
 * POST /login - Handle login form submission.
 * Validates credentials and redirects to 2FA page if successful.
 */
app.post('/login', async function(req, res) {
    let username = req.body.username
    let password = req.body.password
    
    if (!username || !password) {
        res.redirect('/login?msg=' + encodeURIComponent('Username and password required'))
        return
    }
    
    let result = await business.attemptLogin(username, password)
    
    if (!result.success) {
        res.redirect('/login?msg=' + encodeURIComponent(result.message))
        return
    }
    
    // Credentials valid, redirect to 2FA page
    // Store username in a temporary cookie for 2FA verification
    res.cookie('pending2fa', username, { maxAge: 3 * 60 * 1000, httpOnly: true })
    res.redirect('/verify-2fa')
})

/**
 * GET /verify-2fa - Display the 2FA verification page.
 */
app.get('/verify-2fa', function(req, res) {
    let username = req.cookies.pending2fa
    
    if (!username) {
        res.redirect('/login?msg=' + encodeURIComponent('Please login first'))
        return
    }
    
    let message = req.query.msg || ''
    res.render('verify2fa', { message: message, layout: undefined })
})

/**
 * POST /verify-2fa - Handle 2FA code verification.
 * Creates a session if the code is valid.
 */
app.post('/verify-2fa', async function(req, res) {
    let username = req.cookies.pending2fa
    let code = req.body.code
    
    if (!username) {
        res.redirect('/login?msg=' + encodeURIComponent('Session expired. Please login again.'))
        return
    }
    
    if (!code) {
        res.redirect('/verify-2fa?msg=' + encodeURIComponent('Please enter the code'))
        return
    }
    
    let sessionDetails = await business.verify2FAAndStartSession(username, code)
    
    if (!sessionDetails) {
        res.redirect('/verify-2fa?msg=' + encodeURIComponent('Invalid or expired code'))
        return
    }
    
    // Clear pending 2FA cookie
    res.clearCookie('pending2fa')
    
    // Set session cookie
    res.cookie('session', sessionDetails.sessionId, { maxAge: sessionDetails.duration * 1000, httpOnly: true })
    
    res.redirect('/')
})

/**
 * GET /logout - Handle user logout.
 * Clears session and cookies.
 */
app.get('/logout', async function(req, res) {
    let sessionId = req.cookies.session
    
    if (sessionId) {
        await business.endSession(sessionId)
    }
    
    res.clearCookie('session')
    res.clearCookie('pending2fa')
    res.redirect('/login?msg=' + encodeURIComponent('You have been logged out'))
})

/**
 * Middleware: Authentication Check
 * Protects all routes below this point.
 * Redirects to login if not authenticated.
 */
app.use(async function(req, res, next) {
    let sessionId = req.cookies.session
    
    if (!sessionId) {
        res.redirect('/login?msg=' + encodeURIComponent('You must be logged in'))
        return
    }
    
    let valid = await business.validSession(sessionId)
    
    if (!valid) {
        res.redirect('/login?msg=' + encodeURIComponent('Session not valid'))
        return
    }
    
    // Extend session on each request
    let validTime = await business.extendSession(sessionId)
    res.cookie('session', sessionId, { maxAge: validTime * 1000, httpOnly: true })
    
    next()
})

/**
 * GET / - Display the landing page with employee list.
 */
app.get('/', async function(req, res) {
    let empList = await business.getAllEmployees()
    res.render('landing', { empList: empList, layout: undefined })
})

/**
 * GET /employee/:eid - Display employee details and documents.
 */
app.get('/employee/:eid', async function(req, res) {
    let empId = req.params.eid
    
    let employeeDetails = await business.getEmployee(empId)
    
    if (!employeeDetails) {
        res.send('Employee not found')
        return
    }
    
    let shifts = await business.getEmployeeShifts(empId)
    let documents = await business.getEmployeeDocuments(empId)
    
    // Mark early shifts (before 12:00)
    for (let i = 0; i < shifts.length; i++) {
        let s = shifts[i]
        s.startEarly = s.startTime < '12:00'
        s.endEarly = s.endTime < '12:00'
    }
    
    res.render('single_employee', { 
        employeeDetails: employeeDetails, 
        shifts: shifts,
        documents: documents,
        layout: undefined 
    })
})

/**
 * GET /edit/:eid - Display the edit employee form.
 */
app.get('/edit/:eid', async function(req, res) {
    let empId = req.params.eid
    
    let employeeDetails = await business.getEmployee(empId)
    
    if (!employeeDetails) {
        res.send('Employee not found')
        return
    }
    
    res.render('edit_employee', { employeeDetails: employeeDetails, layout: undefined })
})

/**
 * POST /update-employee - Handle employee update form submission.
 */
app.post('/update-employee', async function(req, res) {
    let employeeId = req.body.id
    let employeeName = req.body.name
    let employeePhone = req.body.phone
    
    if (!employeeId) {
        res.send('Employee ID required')
        return
    }
    
    employeeName = employeeName.trim()
    employeePhone = employeePhone.trim()
    
    if (employeeName === '' || employeePhone === '') {
        res.send('Form inputs invalid...')
        return
    }
    
    let result = await business.updateEmployee({
        employeeId: employeeId,
        employeeName: employeeName,
        employeePhone: employeePhone
    })
    
    if (result === 'OK') {
        res.redirect('/')
    } else {
        res.send('Error updating employee record')
    }
})

/**
 * POST /upload-document/:eid - Handle document upload.
 * Validates file type (PDF), size (2MB max), and count (5 max).
 */
app.post('/upload-document/:eid', upload.single('document'), async function(req, res) {
    let empId = req.params.eid
    let file = req.file
    
    // Validate upload
    let validation = await business.validateDocumentUpload(file, empId)
    
    if (!validation.valid) {
        // Delete uploaded file if validation failed
        if (file && file.path) {
            try {
                fs.unlinkSync(file.path)
            } catch (err) {
                console.log('Error deleting invalid file: ' + err.message)
            }
        }
        res.send(validation.message)
        return
    }
    
    // Save document info to database
    let docInfo = {
        filename: file.filename,
        originalName: file.originalname,
        uploadDate: new Date()
    }
    
    await business.saveEmployeeDocument(empId, docInfo)
    
    res.redirect('/employee/' + empId)
})

/**
 * GET /document/:eid/:filename - Download a document.
 * Protected route - requires authentication and verifies document ownership.
 */
app.get('/document/:eid/:filename', async function(req, res) {
    let empId = req.params.eid
    let filename = req.params.filename
    
    // Verify document belongs to employee
    let documents = await business.getEmployeeDocuments(empId)
    let found = false
    
    for (let i = 0; i < documents.length; i++) {
        if (documents[i].filename === filename) {
            found = true
            break
        }
    }
    
    if (!found) {
        res.status(404).send('Document not found')
        return
    }
    
    let filePath = path.join(__dirname, 'uploads', filename)
    
    if (!fs.existsSync(filePath)) {
        res.status(404).send('File not found')
        return
    }
    
    res.download(filePath)
})

/**
 * POST /delete-document/:eid/:filename - Delete a document.
 */
app.post('/delete-document/:eid/:filename', async function(req, res) {
    let empId = req.params.eid
    let filename = req.params.filename
    
    // Delete from database
    await business.deleteEmployeeDocument(empId, filename)
    
    // Delete file from filesystem
    let filePath = path.join(__dirname, 'uploads', filename)
    if (fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath)
        } catch (err) {
            console.log('Error deleting file: ' + err.message)
        }
    }
    
    res.redirect('/employee/' + empId)
})

// Start server
app.listen(PORT, function() {
    console.log('Server running on http://127.0.0.1:' + PORT)
})
