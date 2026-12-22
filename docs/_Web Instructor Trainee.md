# Web Instructor Trainee \- Hiring Task 

# This hiring assessment evaluates a candidate's teaching ability, technical knowledge, full-stack development skills, problem-solving approach, and ability to explain technical decisions. It also focuses on their potential as a mentor, particularly their ability to simplify complex topics, guide beginners, engage learners, and deliver interactive and effective learning experiences.

# **Hiring Task 1: Full-stack project**

Build a full-stack web app on any topic you like. The topic is your choice, but every project must meet the same mandatory requirements below.

**Tech stack:** Use Next.js on the frontend. For the backend, Node.js with Express is preferred. Use PostgreSQL or MongoDB as a database.

## **Using AI tools**

You can use AI tools such as ChatGPT, Claude or Copilot while you build. But the project you submit is yours, so you must understand every line of it.

**Be warned:** In the interview, we will open your code and ask you to explain any file, function or decision. If you cannot explain your own code, it leaves a very bad impression and can cost you the role.

## **Choose your topic**

Pick one of these ideas or bring your own. Avoid to-do apps, simple blogs and copies of a tutorial project.

| Topic idea | Example roles | Booking or checkout flow |
| :---- | :---- | :---- |
| Doctor appointment | Patient, Doctor, Admin | Book a time slot; the doctor confirms or declines |
| Turf or court booking | Player, Turf owner, Admin | Book an hourly slot; the owner approves |
| Event tickets | Attendee, Organizer, Admin | Buy tickets; available seats go down |
| Car or bike rental | Customer, Owner, Admin | Book dates without double booking |
| Small business store | Customer, Seller, Admin | Cart, checkout and order tracking |
| Course enrollment | Student, Instructor, Admin | Enroll in a course; the instructor sees enrolled students |
| Home services | Customer, Service provider, Admin | Book a service; the provider accepts and completes it |
| Hostel seat booking | Student, Hostel manager, Admin | Apply for a seat; the manager approves |

 

## **Mandatory requirements**

**1\. Roles and dashboards**

•     2 to 3 roles, each with different permissions (for example User, Provider and Admin).

•     After login, each role lands on its own dashboard with its own menu and data.

•     Dashboards show real data from the database, including at least one stats overview (counts, totals or a chart).

•     The admin can view all users, change a user's role and block a user.

**2\. Authentication and JWT**

•     Email and password registration and login, plus Google login.

•     The server issues a JWT on login, and middleware verifies it on every private API.

•     Role-checking middleware (for example verifyAdmin) blocks users from calling APIs outside their role, even with a valid token.

•     Private routes on the frontend, with a redirect back to the intended page after login.

•     Secrets live in environment variables. Explain in the README where you store the token and why.

**3\. CRUD operations**

•     Full create, read, update and delete on at least two collections or tables, such as services and bookings or products and orders.

•     Users can edit or delete only their own data, and the server checks ownership.

•     The main listing page supports server-side search, filter, sort and pagination.

•     Input is validated on both the client and the server.

**4\. Booking or checkout flow**

• 	A complete flow: browse, open a details page, book or add to cart, pay online, and save to the database.

• 	Payment through a gateway such as Stripe or SSLCommerz (sandbox mode), verified on the server before the booking or order is confirmed.

• 	A status flow handled by the right role (Pending, Paid, Approved, Completed or Cancelled), with at least one business rule enforced on the server, such as no double booking.

• 	Users see their booking or order history with payment status, and the admin sees all payments in the dashboard.

**5\. UI, deployment and code**

•     Responsive on mobile, tablet and desktop, with loading, empty and error states.

•     Client and server both live. Reloading a private route on the live site must not break the page.

•     Public GitHub repos for client and server with a meaningful commit history, not one giant commit.

•     A README covering the problem, roles, features, tech stack, live links, admin login and one design decision you made and why.

## **Bonus (optional)**

Anything beyond the mandatory list is where your creativity shows. Email notifications, image upload, downloadable invoices or receipts, real-time updates and TanStack Query are a few examples, but your own ideas count more.

# **Hiring Task 2: Teaching & Code Demonstration Videos**

Create **two teaching videos (8–12 minutes each)** based on your completed Hiring Task 1 project. Teach as if you are conducting a live class for beginner-level students.

### **Video 1: Theoretical Explanation**

Choose any one concept or technical topic from your project and explain it in a simple, structured, and beginner-friendly way.

**Your video should demonstrate:**

* What the concept is and how it works.  
* Why it matters in real-world development.  
* How and why you used it in your project.  
* At least one real-life analogy or practical example.

### **Video 2: Hands-on Coding & Code Explanation**

Continue with the same concept or feature you explained in Video 1\. Demonstrate its implementation through live coding, explaining each step and the related code. 

**Your video should demonstrate:**

* Step-by-step coding or implementation.  
* Explanation of the code and technical decisions.  
* How different parts work together.  
* Common beginner mistakes and how to avoid them.

### **Recording Guidelines**

* **Duration:** 8–12 minutes per video.  
* **Language:** Teach in Bangla; keep code and technical terms in English.  
* **Screen, Voice & Facecam:** Screen recording and clear voice are mandatory. Facecam is strongly encouraged throughout both videos.   
* **Presentation:** Use clear explanations, practical examples, and an engaging teaching approach.  
* **Tools:** OBS or any suitable screen-recording software.  
* **Submission:** Unlisted YouTube links or Google Drive links with open viewing access.

**Important:** Both videos must be based on your own Task 1 project. one theoretical and one hands-on coding demonstration. You must be able to confidently explain everything you present.

# **Submission Guidelines**

Submit both tasks within 24th December 11:59PM of receiving this brief, through the Submission Link: [https\://forms.gle/TJHksQKY38cZ6DxW7](https://forms.gle/TJHksQKY38cZ6DxW7) 

**What to submit**

1. GitHub Repository Link

• Live client link and live server link

• GitHub repo links for client and server

• Test login details for each role

• Your project topic and its roles, in one line

2. Two video links (Unlisted YouTube video or Google Drive with open view permission)

Links without view access will not be reviewed. Copied projects, reused videos and group work are disqualified  
Thank you and best of luck. 

.