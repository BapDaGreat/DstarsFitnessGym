// profile.js
import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.3.1/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {
    const memberId = new URLSearchParams(window.location.search).get('id');
    if (!memberId) {
        alert('No member ID found');
        return;
    }

    try {
        // Fetch the member data from Firestore
        const memberRef = doc(db, "members", memberId);
        const memberSnap = await getDoc(memberRef);

        if (memberSnap.exists()) {
            const memberData = memberSnap.data();
            // Format Firestore Timestamps to readable dates
            const joinDate = memberData.joinDate?.seconds
                ? new Date(memberData.joinDate.seconds * 1000).toLocaleDateString()
                : memberData.joinDate || '';
            const expiryDate = memberData.expiryDate?.seconds
                ? new Date(memberData.expiryDate.seconds * 1000).toLocaleDateString()
                : memberData.expiryDate || '';

            // Set the values in the profile fields
            document.getElementById('member-name').textContent = memberData.name || '';
            document.getElementById('member-id').textContent = memberData.memberId || '';
            document.getElementById('member-membership').textContent = memberData.membershipType || '';
            document.getElementById('member-status').textContent = memberData.status || '';
            document.getElementById('member-join-date').textContent = joinDate;
            document.getElementById('member-expiry-date').textContent = expiryDate;
        } else {
            alert('No such member found');
        }
    } catch (error) {
        console.error("Error fetching member data:", error);
    }
});
