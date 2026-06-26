// Import Firebase modules
import { db, auth } from "./firebase-config.js";
import { collection, doc, setDoc, deleteDoc, getDoc, Timestamp, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.3.1/firebase-firestore.js";

// ----------------- Add Member Form Submission  UPDATED 5/11 ---------------------------//

// Wait for DOM to fully load before accessing elements
document.addEventListener('DOMContentLoaded', () => {
    console.log("DOM loaded, initializing add member form");
    
    const addMemberForm = document.getElementById('add-member-form');
    const errorMessage = document.getElementById('error-message');
    
    // Show error message with console logging
    function showError(message) {
        console.error("Error:", message);
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }

    // Check if user is logged in
    auth.onAuthStateChanged(user => {
        if (!user) {
            // Redirect to login page if not authenticated
            console.log("User not authenticated, redirecting to login");
            window.location.href = 'index.html';
        } else {
            console.log("User authenticated:", user.uid);
        }
    });

    // Check if an ID is already used
    async function isIdUsed(id) {
        try {
            console.log("Checking if ID is used:", id);
            const idDocRef = doc(db, "usedIds", id);
            const idDocSnap = await getDoc(idDocRef);
            const exists = idDocSnap.exists();
            console.log("ID exists:", exists);
            return exists;
        } catch (error) {
            console.error("Error checking if ID is used:", error);
            showError(`Database error while checking ID: ${error.message}`);
            return true; // Assume ID is used in case of error
        }
    }

    // Generate a unique numerical ID - improved with better algorithm and validation
    async function generateUniqueId() {
        console.log("Generating unique ID");
        const idLength = 6;
        let attempts = 0;
        const maxAttempts = 20; // Increased max attempts
        let newId;
        let isUnique = false;
        
        while (!isUnique && attempts < maxAttempts) {
            attempts++;
            // Ensure the ID is exactly idLength digits
            const min = Math.pow(10, idLength - 1);
            const max = Math.pow(10, idLength) - 1;
            newId = Math.floor(min + Math.random() * (max - min)).toString();
            
            console.log(`Attempt ${attempts}, trying ID: ${newId}`);
            isUnique = !(await isIdUsed(newId));
        }
        
        if (!isUnique) {
            throw new Error(`Could not generate a unique ID after ${maxAttempts} attempts`);
        }
        
        console.log("Successfully generated unique ID:", newId);
        return newId;
    }


    // Add member handler
    if (addMemberForm) {
        console.log("Add member form found, adding submit event listener");
        
        addMemberForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            console.log("Form submitted");
            
            // Get current user
            const user = auth.currentUser;
            if (!user) {
                showError('You must be logged in to add members');
                return;
            }
            
            // Show loading state on submit button
            const submitButton = event.target.querySelector('button[type="submit"]');
            const originalButtonText = submitButton.innerHTML;
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
            console.log("Button set to loading state");
            
            try {
                // Get form data
                const name = document.getElementById('name').value.trim();
                const membershipType = document.getElementById('membership').value;
                const joinDateInput = document.getElementById('join-date').value;
                const expiryDateInput = document.getElementById('expiry-date').value;
                
                console.log("Form data collected:", { name, membershipType, joinDateInput, expiryDateInput });
                
                // Validate form data
                if (!name || !joinDateInput || !expiryDateInput) {
                    showError('Please fill in all required fields');
                    submitButton.disabled = false;
                    submitButton.innerHTML = originalButtonText;
                    return;
                }
                
                // Generate a unique member ID automatically
                console.log("Generating member ID");
                const memberId = await generateUniqueId();
                console.log("Generated ID:", memberId);
                
                // Parse dates correctly
                console.log("Processing dates");
                let joinDate, expiryDate;
                
                // Handle date format correctly
                if (joinDateInput && expiryDateInput) {
                    joinDate = new Date(joinDateInput);
                    expiryDate = new Date(expiryDateInput);
                    
                    // Validate dates
                    if (isNaN(joinDate.getTime()) || isNaN(expiryDate.getTime())) {
                        showError('Invalid date format');
                        submitButton.disabled = false;
                        submitButton.innerHTML = originalButtonText;
                        return;
                    }
                    
                    // Validate expiry date is after join date
                    if (expiryDate <= joinDate) {
                        showError('Expiry date must be after join date');
                        submitButton.disabled = false;
                        submitButton.innerHTML = originalButtonText;
                        return;
                    }
                }
                
                console.log("Parsed dates:", { 
                    joinDate: joinDate.toISOString(), 
                    expiryDate: expiryDate.toISOString() 
                });
                
                // Create member data object
                const memberData = {
                    name,
                    memberId,
                    membershipType,
                    status: "Active",
                    joinDate: Timestamp.fromDate(joinDate),
                    expiryDate: Timestamp.fromDate(expiryDate),
                    joinDateStr: joinDate.toISOString().split('T')[0],  // YYYY-MM-DD format
                    expiryDateStr: expiryDate.toISOString().split('T')[0],  // YYYY-MM-DD format
                    createdBy: user.uid,
                    createdAt: serverTimestamp()
                };
                
                console.log("Member data prepared:", memberData);
                
                // Create references
                console.log("Creating references");
                const membersCollection = collection(db, "members");
                const memberDocRef = doc(membersCollection, memberId);
                const usedIdsRef = doc(db, "usedIds", memberId);
                
                // Save member to Firestore
                console.log("Saving member to Firestore");
                await setDoc(memberDocRef, memberData);
                console.log("Member saved successfully");
                
                // Record the ID as used
                console.log("Recording ID as used");
                await setDoc(usedIdsRef, {
                    usedAt: serverTimestamp(),
                    usedBy: user.uid,
                    memberId: memberId // Store the member ID here too for reference
                });
                console.log("ID recorded as used");
                
                // Success! Show message and redirect
                console.log("All operations completed successfully");
                alert(`Member added successfully with ID: ${memberId}`);
                window.location.href = 'dashboard.html';
                
            } catch (error) {
                console.error("Error in form submission:", error);
                showError(`Failed to add member: ${error.message}`);
                
                // Always reset button state
                submitButton.disabled = false;
                submitButton.innerHTML = originalButtonText;
            }
        });
    } else {
        console.error("Add member form not found in the DOM");
    }
});

// Export function to delete member (to be used in dashboard.js)
export async function deleteMember(memberId) {
    if (!memberId) {
        throw new Error('Member ID is required');
    }
    
    const user = auth.currentUser;
    if (!user) {
        throw new Error('You must be logged in to delete members');
    }
    
    try {
        // Delete the member document
        const memberRef = doc(db, "members", memberId);
        await deleteDoc(memberRef);
        
        // Note: We're NOT removing the ID from usedIds collection
        // This ensures the ID remains reserved and cannot be reused
        
        return true;
    } catch (error) {
        console.error("Error deleting member:", error);
        throw error;
    }
}