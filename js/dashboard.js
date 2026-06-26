import { db } from './firebase-config.js'; // Import Firestore instance
import { collection, getDocs, deleteDoc, doc, onSnapshot, query, where, Timestamp } from "https://www.gstatic.com/firebasejs/11.3.1/firebase-firestore.js";

// DOM element for the member list table
const membersTableBody = document.getElementById('members-list');
const totalMembersElement = document.getElementById('total-members');
const newMembersListElement = document.getElementById('new-members-list');

window.viewMember = function(memberId) {
    window.open(`profile.html?id=${memberId}`, '_blank');
};

// Function to format Firestore timestamps to readable date strings
function formatTimestamp(timestamp) {
    if (!timestamp) return 'N/A';
    
    // Check if timestamp is a Firestore Timestamp object
    if (timestamp instanceof Timestamp) {
        // Convert Firestore Timestamp to JavaScript Date
        const date = new Date(timestamp.seconds * 1000);
        // Format as MM/DD/YYYY
        return date.toLocaleDateString();
    } 
    // If it's already a string, return as is
    else if (typeof timestamp === 'string') {
        return timestamp;
    }
    // If it's a Date object
    else if (timestamp instanceof Date) {
        return timestamp.toLocaleDateString();
    }
    // Fallback
    return 'Invalid Date';
}

// ------------------------------------UPDATE MEMBER 5/11 -PAO ------------------------------------ //


// Function to update member details
async function fetchMembers() {
    try {
        const querySnapshot = await getDocs(collection(db, "members"));
        membersTableBody.innerHTML = ''; // Clear existing rows

        querySnapshot.forEach((doc) => {
            const memberData = doc.data(); // Get member data from Firestore

            // Create a new row for the table
            const row = document.createElement('tr');

            // Add cells to the row with member details
            row.innerHTML = `
                <td>${memberData.name}</td>
                <td>${memberData.memberId}</td>
                <td>${memberData.membershipType}</td>
                <td>${memberData.status}</td>
                <td>${formatTimestamp(memberData.joinDate)}</td>
                <td>${formatTimestamp(memberData.expiryDate)}</td>
                <td>
                    <button class="view-btn" onclick="viewMember('${doc.id}')">View</button>
                    <button class="delete-btn" onclick="deleteMember('${doc.id}')">Delete</button>
                </td>
            `;
            // Append the row to the table body
            membersTableBody.appendChild(row);
        });
    } catch (error) {
        console.error("Error fetching members: ", error);
    }
}



// Function to listen for real-time updates to the members list
function listenForMemberUpdates() {
    const membersCollection = collection(db, "members");

    // Listen for changes in the members collection
    onSnapshot(membersCollection, (querySnapshot) => {
        membersTableBody.innerHTML = ''; // Clear existing rows
        querySnapshot.forEach((doc) => {
            const memberData = doc.data();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${memberData.name}</td>
                <td>${memberData.memberId}</td>
                <td>${memberData.membershipType}</td>
                <td>${memberData.status}</td>
                <td>${formatTimestamp(memberData.joinDate)}</td>
                <td>${formatTimestamp(memberData.expiryDate)}</td>
                <td>
                    <button class="view-btn" onclick="viewMember('${doc.id}')">View</button>
                    <button class="delete-btn" onclick="deleteMember('${doc.id}')">Delete</button>
                </td>
            `;
            membersTableBody.appendChild(row);
        });
    });
}

// Function to delete a member
async function deleteMember(memberId) {
    try {
        const memberRef = doc(db, "members", memberId);
        await deleteDoc(memberRef); // Delete member from Firestore
        alert('Member deleted successfully!');
    } catch (error) {
        console.error("Error deleting member: ", error);
        alert('Error deleting member.');
    }
}
// Function to get total members count
async function getTotalMembers() {
    try {
        const querySnapshot = await getDocs(collection(db, "members"));
        totalMembersElement.textContent = querySnapshot.size; // Display the total number of members
    } catch (error) {
        console.error("Error fetching total members:", error);
    }
}

/// Function to get new members who joined in the last 30 days
async function getNewMembers() {
    try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30); // Get the date 30 days ago

        // Query to fetch members who joined in the last 30 days
        const querySnapshot = await getDocs(
            query(
                collection(db, "members"),
                where("joinDate", ">=", Timestamp.fromDate(thirtyDaysAgo))
            )
        );

        // Clear the existing list before adding new items
        newMembersListElement.innerHTML = '';

        // Loop through the query results and create a list item for each member
        querySnapshot.forEach((doc) => {
            const memberData = doc.data();
            const memberId = doc.id;
            const memberName = memberData.name;
            const formattedJoinDate = formatTimestamp(memberData.joinDate);

            // Create a new list item for each member
            const listItem = document.createElement('li');
            listItem.innerHTML = `
                <img src="images/user-placeholder.jpg" alt="User" />
                <div class="member-details">
                    <h4>${memberName}</h4>
                    <p>Joined: ${formattedJoinDate}</p>
                </div>
                <button class="view-btn" onclick="viewMember('${doc.id}')">View</button>
            `;
            // Append the list item to the new-members-list
            newMembersListElement.appendChild(listItem);
        });
    } catch (error) {
        console.error("Error fetching new members:", error);
    }
}

// Real-time listener for new members
function listenForNewMembers() {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30); // Get the date 30 days ago

    const newMembersQuery = query(
        collection(db, "members"),
        where("joinDate", ">=", Timestamp.fromDate(thirtyDaysAgo))
    );

    onSnapshot(newMembersQuery, (querySnapshot) => {
        newMembersListElement.innerHTML = ''; // Clear existing list

        querySnapshot.forEach((doc) => {
            const memberData = doc.data();
            const memberName = memberData.name;
            const formattedJoinDate = formatTimestamp(memberData.joinDate);

            const listItem = document.createElement('li');
            listItem.innerHTML = `
                <img src="images/user-placeholder.jpg" alt="User" />
                <div class="member-details">
                    <h4>${memberName}</h4>
                    <p>Joined: ${formattedJoinDate}</p>
                </div>
                <button class="view-btn" onclick="viewMember('${doc.id}')">View</button>
            `;
            newMembersListElement.appendChild(listItem);
        });
    });
}

// Make the deleteMember function available globally
window.deleteMember = deleteMember;

// Call the function to load new members initially
getNewMembers();

// Call the listener for real-time updates
listenForNewMembers();

// Fetch and display the stats when the page loads
function loadDashboardStats() {
    getTotalMembers();
}

// Call the function to load stats
loadDashboardStats();

// Call fetchMembers() to load the data initially
fetchMembers();

// Call listenForMemberUpdates() to listen for real-time changes
listenForMemberUpdates();

document.addEventListener("DOMContentLoaded", function () {
    const links = document.querySelectorAll('[data-section]');
    const sections = document.querySelectorAll('section');
  
    links.forEach(link => {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        const targetSection = this.getAttribute('data-section');
  
        // Remove active class from all sections
        sections.forEach(section => {
          section.classList.remove('active');
        });
  
        // Add active class to the selected section
        const target = document.getElementById(targetSection);
        if (target) {
          target.classList.add('active');
        }
  
        // Optional: highlight active link
        links.forEach(l => l.classList.remove('active'));
        this.classList.add('active');
      });
    });
  
    // Automatically open section if ?section=xyz is in URL
    const params = new URLSearchParams(window.location.search);
    const section = params.get("section");
    if (section) {
      const targetLink = document.querySelector(`[data-section="${section}"]`);
      if (targetLink) {
        targetLink.click(); // Programmatically trigger the sidebar click
      }
    }
  });