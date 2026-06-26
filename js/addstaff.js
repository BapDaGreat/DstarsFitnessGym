import { db } from './firebase-config.js'; // Import Firestore instance
import { collection, doc, setDoc, Timestamp } from "https://www.gstatic.com/firebasejs/11.3.1/firebase-firestore.js";

// DOM elements
const addStaffForm = document.getElementById('add-staff-form');
const errorMessage = document.getElementById('error-message');

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 5000);
}

// Add staff handler
addStaffForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Get form data
    const name = document.getElementById('name').value.trim();
    const staffId = document.getElementById('id').value.trim();
    const role = document.getElementById('role').value;
    const status = document.getElementById('status').value;
    const joinDate = document.getElementById('join-date').value;

    // Validate form data
    if (!name || !staffId || !role || !status || !joinDate) {
        showError('Please fill in all required fields');
        return;
    }

    try {
        // Create staff data object
        const staffData = {
            name,
            staffId,
            role,
            status,
            joinDate: Timestamp.fromDate(new Date(joinDate)), // Convert to Firestore Timestamp
            createdAt: Timestamp.now(), // Timestamp when the staff was added
        };

        // Reference to the staff collection
        const staffCollection = collection(db, "staff");

        // Create a new document with a unique ID in Firestore
        await setDoc(doc(staffCollection), staffData);

        // Show success message and redirect to dashboard
        alert('Staff added successfully!');
        window.location.href = 'dashboard.html'; // Redirect to dashboard or wherever needed
    } catch (error) {
        console.error("Error adding staff:", error);
        showError(error.message || 'Failed to add staff');
    }
});
