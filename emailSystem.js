/**
 * Email System Module
 * 
 * This module handles all email functionality for the application.
 * The implementation uses console.log() for output but the interface
 * matches what would be required for a real email system.
 * 
 * @module emailSystem
 */

/**
 * Sends a 2FA verification code to the user's email address.
 * The code is displayed in the console for testing purposes.
 * 
 * @param {string} email - The recipient email address
 * @param {string} code - The 6-digit verification code
 * @returns {boolean} Returns true if the email was sent successfully
 */
function send2FACode(email, code) {
    console.log('========================================')
    console.log('EMAIL SENT - 2FA CODE')
    console.log('========================================')
    console.log('To: ' + email)
    console.log('Subject: Your 2FA Verification Code')
    console.log('')
    console.log('Your verification code is: ' + code)
    console.log('')
    console.log('This code expires in 3 minutes.')
    console.log('========================================')
    return true
}

/**
 * Sends a suspicious activity warning email to the user.
 * This is triggered after 3 failed login attempts.
 * 
 * @param {string} email - The recipient email address
 * @param {string} username - The username with suspicious activity
 * @returns {boolean} Returns true if the email was sent successfully
 */
function sendSuspiciousActivityWarning(email, username) {
    console.log('========================================')
    console.log('EMAIL SENT - SUSPICIOUS ACTIVITY WARNING')
    console.log('========================================')
    console.log('To: ' + email)
    console.log('Subject: Suspicious Activity on Your Account')
    console.log('')
    console.log('We detected suspicious activity on your account: ' + username)
    console.log('There have been multiple failed login attempts.')
    console.log('')
    console.log('If this was not you, please secure your account immediately.')
    console.log('========================================')
    return true
}

/**
 * Sends an account locked notification email to the user.
 * This is triggered after 10 failed login attempts.
 * 
 * @param {string} email - The recipient email address
 * @param {string} username - The username that was locked
 * @returns {boolean} Returns true if the email was sent successfully
 */
function sendAccountLockedNotification(email, username) {
    console.log('========================================')
    console.log('EMAIL SENT - ACCOUNT LOCKED')
    console.log('========================================')
    console.log('To: ' + email)
    console.log('Subject: Account Locked')
    console.log('')
    console.log('Your account (' + username + ') has been locked due to too many failed login attempts.')
    console.log('')
    console.log('Please contact an administrator to unlock your account.')
    console.log('========================================')
    return true
}

module.exports = {
    send2FACode,
    sendSuspiciousActivityWarning,
    sendAccountLockedNotification
}
