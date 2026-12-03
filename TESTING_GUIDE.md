# Testing Guide for Event Registration & Ticket System

## Quick Start

The event registration feature is fully implemented and ready for testing! This guide will help you verify all functionality.

## Prerequisites

1. **Development Server Running**
   ```bash
   cd Eventra
   npm install
   npm run dev
   ```
   Access at: http://localhost:3000

2. **Automated Tests** (Optional)
   ```bash
   npm test
   ```
   All tests should pass ✅

## Feature Testing Checklist

### 1. Event Registration Flow

**Steps:**
1. Navigate to http://localhost:3000/events
2. Click on any event card to view details
3. Scroll down to the registration section
4. Click **"Register for this event"** button
5. Fill in the registration form:
   - Name: Enter your full name
   - Email: Enter a valid email address
   - Organization: (optional field)
   - Notes: (optional field)
6. Click **"Register for this event"** button

**Expected Results:**
- ✅ Form validates required fields
- ✅ Success message appears
- ✅ Ticket card displays with QR code
- ✅ Download PDF button is visible
- ✅ Ticket includes: name, email, event details, QR code, ticket ID

### 2. PDF Ticket Download

**Steps:**
1. After successful registration, click **"Download PDF"** button

**Expected Results:**
- ✅ PDF file downloads (filename: `eventra-ticket-{uuid}.pdf`)
- ✅ PDF contains professional ticket design
- ✅ QR code is clearly visible and scannable
- ✅ All event details are present
- ✅ Ticket ID matches the one shown on screen

### 3. Duplicate Registration Prevention

**Steps:**
1. Register for an event (as above)
2. Try to register again with the **same email**
3. Use a different name but same email

**Expected Results:**
- ✅ Warning message: "You are already registered for this event"
- ✅ Your existing ticket is displayed
- ✅ No new ticket is created
- ✅ Original ticket remains accessible

### 4. QR Code Scanner (Check-in Dashboard)

**Steps:**
1. Navigate to `/events/{eventId}/check-in` (replace {eventId} with actual event ID, e.g., `/events/1/check-in`)
2. Allow camera permissions when prompted
3. Hold a generated QR code up to your camera (from PDF or screen)
   - Use the QR code from your ticket
   - Or use a smartphone to display the ticket

**Expected Results:**
- ✅ Camera feed starts automatically
- ✅ QR code is detected and decoded
- ✅ Success message: "Attendee Name is checked in"
- ✅ Ticket status updates in the attendee list

**Troubleshooting:**
- Camera requires HTTPS or localhost
- Ensure good lighting for QR code scanning
- Hold QR code steady and within frame

### 5. Manual Check-in (Search)

**Steps:**
1. On the check-in dashboard (`/events/{eventId}/check-in`)
2. Use the search bar on the right side
3. Search by:
   - Attendee name
   - Email address
   - Ticket ID (UUID)
4. Click **"Check in"** button next to the attendee

**Expected Results:**
- ✅ Search filters the attendee list
- ✅ Matching attendees appear
- ✅ Check-in button marks attendance
- ✅ Status changes to "Checked in"
- ✅ Button becomes disabled with green badge

### 6. Duplicate Check-in Prevention

**Steps:**
1. Check in an attendee (via QR or manual)
2. Try to check them in again

**Expected Results:**
- ✅ Message: "Attendee Name was already checked in"
- ✅ No duplicate check-in timestamp
- ✅ Original check-in time preserved

### 7. Ticket Retrieval by Email

**Steps:**
1. Navigate to `/api/tickets?email={your-email}`
   - Replace {your-email} with the email you used for registration
2. View JSON response

**Expected Results:**
- ✅ Returns array of all tickets for that email
- ✅ Includes tickets from multiple events (if registered)
- ✅ Each ticket has complete details

### 8. Custom Registration Fields

**Steps:**
1. Try modifying fields via API:
   ```bash
   curl -X PUT http://localhost:3000/api/events/1/registration-fields \
     -H "Content-Type: application/json" \
     -d '{
       "fields": [
         {"key": "phone", "label": "Phone Number", "type": "text", "required": true},
         {"key": "dietary", "label": "Dietary Restrictions", "type": "text", "required": false}
       ]
     }'
   ```
2. Refresh the event registration form

**Expected Results:**
- ✅ New fields appear in registration form
- ✅ Required fields are validated
- ✅ Custom answers saved with ticket

### 9. Email Delivery (Optional - Requires SMTP)

**Setup:**
1. Create `.env` file in project root:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   SMTP_FROM=Eventra <noreply@eventra.com>
   ```
2. Restart dev server
3. Register for an event

**Expected Results:**
- ✅ Confirmation email received
- ✅ Email includes ticket details
- ✅ PDF ticket attached to email
- ✅ HTML formatted email body

**Note:** Email is optional. Registration works without SMTP configuration.

## Test Data & State

### Ticket Storage
- Location: `Eventra/data/tickets.json`
- Auto-created on first registration
- JSON format with two collections: `tickets` and `registrationFields`

### Reset Test Data
To start fresh:
```bash
# Delete the tickets database
rm data/tickets.json

# Restart the dev server
# File will be recreated on next registration
```

### Inspect Tickets
```bash
# View all tickets
cat data/tickets.json

# Or use jq for pretty printing (if installed)
jq . data/tickets.json
```

## API Endpoints Reference

### Registration
```bash
# Register for event
POST http://localhost:3000/api/events/{eventId}/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "customAnswers": {
    "organization": "Tech Corp"
  }
}
```

### Check-in
```bash
# Check in attendee
POST http://localhost:3000/api/events/{eventId}/check-in
Content-Type: application/json

{
  "ticketId": "uuid-here"
}
```

### Retrieve Ticket
```bash
# Get single ticket
GET http://localhost:3000/api/tickets/{ticketId}

# Get tickets by email
GET http://localhost:3000/api/tickets?email=john@example.com

# List all tickets for event
GET http://localhost:3000/api/events/{eventId}/tickets

# Search tickets
GET http://localhost:3000/api/events/{eventId}/tickets?q=john
```

### Download PDF
```bash
# Download ticket PDF
GET http://localhost:3000/api/tickets/{ticketId}/pdf
```

## Browser Testing

### Recommended Browsers
- ✅ Chrome/Edge (best QR scanner support)
- ✅ Firefox
- ✅ Safari (requires HTTPS for camera)

### Mobile Testing
1. Find your local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
2. Access from phone: `http://192.168.x.x:3000`
3. QR scanner works on mobile browsers
4. Test ticket display on mobile screens

## Common Issues & Solutions

### Camera Permission Denied
- **Solution**: Check browser permissions
- Chrome: Settings → Privacy → Camera
- Allow localhost access

### QR Code Not Scanning
- **Solution**: Ensure good lighting
- Try different distances from camera
- Use print instead of screen (avoid reflections)

### Email Not Sending
- **Solution**: Check SMTP credentials
- Verify `.env` file exists and has correct format
- Check spam folder
- Registration still works without email

### "Ticket Not Found" Error
- **Solution**: Verify ticket UUID is correct
- Check `data/tickets.json` exists
- Ensure using correct event ID

## Performance Testing

### Load Testing
```bash
# Test multiple registrations
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/events/1/register \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"User $i\",\"email\":\"user$i@test.com\"}"
done
```

### Concurrent Check-ins
- Open multiple browser tabs
- Check in different attendees simultaneously
- Verify no race conditions

## Automated Test Suite

### Run All Tests
```bash
npm test
```

### Test Output
```
✔ generates a QR data URL for a UUID ticket
✔ renders a PDF ticket with registrant details
✔ creates a unique ticket and prevents duplicate email registration
✔ check-in validates ticket and marks attendance

ℹ tests 4
ℹ pass 4
ℹ fail 0
```

### Coverage Areas
- ✅ Ticket creation
- ✅ Duplicate prevention
- ✅ Check-in validation
- ✅ QR code generation
- ✅ PDF rendering

## User Acceptance Testing

### Scenario 1: Tech Conference Registration
**Goal:** Register 50 attendees for a tech conference

**Steps:**
1. Create event with custom fields (company, job title)
2. Register attendees with varied data
3. Generate tickets with QR codes
4. Set up check-in desk with tablet/laptop
5. Check in attendees as they arrive
6. Monitor attendance rate

### Scenario 2: University Workshop
**Goal:** Manage small workshop with 20 students

**Steps:**
1. Configure email delivery
2. Students register and receive tickets via email
3. Students arrive with printed tickets
4. Scan QR codes at entrance
5. Verify no duplicate entries
6. Export attendee list

### Scenario 3: Hybrid Event
**Goal:** Handle both virtual and in-person attendees

**Steps:**
1. Register attendees from different locations
2. Some download PDFs, some use email
3. In-person attendees checked in via QR
4. Virtual attendees tracked separately
5. Generate analytics report

## Analytics & Reporting

### Check Attendance Rates
```javascript
// Open browser console on check-in page
fetch('/api/events/1/tickets')
  .then(r => r.json())
  .then(d => {
    const total = d.tickets.length;
    const checkedIn = d.tickets.filter(t => t.status === 'checked_in').length;
    console.log(`${checkedIn}/${total} attended (${(checkedIn/total*100).toFixed(1)}%)`);
  });
```

### Export Attendee List
1. Navigate to check-in dashboard
2. Open browser console
3. Run:
   ```javascript
   fetch('/api/events/1/tickets')
     .then(r => r.json())
     .then(d => console.table(d.tickets));
   ```

## Accessibility Testing

### Screen Reader Support
- Form labels are properly associated
- Error messages are announced
- Success confirmations are accessible

### Keyboard Navigation
- Tab through form fields
- Submit with Enter key
- Navigate ticket list with keyboard

### Color Contrast
- All text meets WCAG AA standards
- Error messages use color + text
- Status indicators have clear labels

## Security Testing

### Input Validation
- Try SQL injection in email field (should be safe - no SQL)
- Test XSS in name field (should be escaped)
- Submit empty forms (should validate)
- Use extremely long inputs (should be handled)

### Authorization
- Access tickets from different events (should be validated)
- Try to check in with wrong event ID (should fail)
- Modify ticket IDs in URLs (should handle gracefully)

## Ready for PR!

Once you've verified these scenarios work correctly:

1. ✅ All automated tests pass
2. ✅ Registration flow works end-to-end
3. ✅ QR scanning functions properly
4. ✅ PDF generation produces valid tickets
5. ✅ Manual check-in works as expected
6. ✅ Duplicate prevention is working

**The feature is ready for pull request submission!**

## Support

For questions or issues:
1. Check `TICKET_FEATURE.md` for implementation details
2. Review automated test files for examples
3. Inspect `data/tickets.json` for current state
4. Check browser console for client-side errors
5. Review terminal for server-side logs
