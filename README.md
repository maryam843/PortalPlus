<div align="center">

  # PortalPlus
  
*UDST Capstone Project · April 2026*
   
  
![PortalPlus Logo](/public/logo.png)


[![Next.js](https://img.shields.io/badge/Next.js-15.5-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18.2-blue)](https://reactjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248)](https://www.mongodb.com/)
[![Azure](https://img.shields.io/badge/Azure-Blob%20Storage-0078D4)](https://azure.microsoft.com/)
[![Groq](https://img.shields.io/badge/Groq-gpt--oss--120b-F55036)](https://groq.com/)

*A smart eco-aesthetic hub connecting sustainability initiatives, campus resources, and student achievements at UDST*

   *An independent student project. Not affiliated with or endorsed by the university.*
   
</div>

---

## Demo


https://github.com/user-attachments/assets/f587ac51-fbb4-495a-abdd-5e1d09f83b5c

---

## About PortalPlus

UDST (University of Doha for Science and Technology) students buy textbooks they use for one term, keep certificates in scattered places, and have few practical ways to learn green IT. PortalPlus is a team-built student platform that puts sustainability learning, textbook and calculator sharing, campus navigation and certificate storage in one place.

### Mission
To give UDST students one platform to manage their academic life, access campus resources, stay organized and connect with campus opportunities, built by students for students.

---

## Features

### **Sustainability Hub**

### **EcoQuest: Sustainability Learning**
- 5-level course (Planet First → Impact Maker) with 50 topics and quizzes
- Each level opens after you pass the previous level's quiz
- Eco points, 5 tiers and achievement badges based on your results

### **Eco Clash Leaderboard**
- Opt in with a display name and compete on eco points
- Top-50 ranking, refreshed every 30 seconds

### **Sage: AI Sustainability Assistant**
- Chatbot powered by Groq (gpt-oss-120b)
- Personalised answers using your quiz progress, points and tier
- Quick actions: eco tips, footprint check, quiz me, my progress

### **Rental Hub**
- Borrow and share textbooks with fellow students
- Browse available calculators for exams
- Post items you're willing to share
- Manage your active listings
- Reduce waste through resource sharing

### **Campus Map**
- Interactive map of UDST campus
- Locate important buildings and facilities
- Find classrooms, labs, and offices
- Navigate campus efficiently

### **Certificate Repository**
- Upload and store your academic certificates
- Manage extracurricular achievements
- Cloud storage for important documents
- Easy access to your credentials

### **Smart Search**
- Search across sample rental items and certificates, grouped by type

### **User Profile**
- Personal dashboard with eco points
- Edit your name and program
- Certificate management

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **Next.js 15** | React framework with App Router and API routes |
| **React 18** | UI library |
| **Tailwind CSS** | Styling and responsive design |
| **Framer Motion** | Animations and transitions |
| **MongoDB Atlas** | Users, rental listings, leaderboard |
| **SQLite** | Certificate records |
| **Azure Blob Storage** | Certificate files and rental images |
| **JWT + bcrypt** | Authentication |
| **Groq API (gpt-oss-120b)** | Sage AI assistant |
| **react-zoom-pan-pinch** | Interactive campus map |
| **Lucide Icons** | Icon set |

---

## Installation & Setup

### Prerequisites
- Node.js 20.19+
- A MongoDB Atlas database, an Azure Storage account, and a Groq API key

### Step 1: Clone the repository
```
git clone https://github.com/maryam843/PortalPlus.git
cd PortalPlus
```

### Step 2: Install dependencies
```
npm install
```

### Step 3: Add environment variables
Copy `.env.template` to `.env.local` and fill in your own values
(MongoDB URI, JWT secret, Azure connection string and container names, Groq API key, and optionally the Groq model, default gpt-oss-120b).
Never commit `.env.local`.

### Step 4: Run the app
```
npm run dev
```
Then open http://localhost:3000

---

## Testing

21 Vitest API tests (listings, leaderboard and rental requests) run against an in-memory MongoDB. GitHub Actions runs them and `npm run build` on every push.

```
npm test
```

## Limitations

- Search runs over built-in sample items and certificates, not over the listings collection.
- Sage followed injected instructions in 2 of 2 prompt-injection tests, and the chat route has no per-user rate limit.
- The upload and chat routes are not fully token-checked, the login token is kept in localStorage, and quiz progress and profile edits stay in one browser.
- Demo numbers on the About page are sample content, not usage data.

---

## Team

Supervisor: Dr. Mostafa Hamadi

Aisha Uddin · Asma Ruma · Hanan Ahmed Moosa · [Maryam Mahaboob](https://github.com/maryam843) · Rabiya Ishaq · Rawana Poovathingal

---

## Slides

<a href="https://canva.link/l7s5tabz5knbzf8"><img src="https://github.com/user-attachments/assets/b81c1a7a-aa96-404f-8f13-94f9ef3ff2c8" width="100%" alt="PortalPlus slides"></a>

[View slides](https://canva.link/l7s5tabz5knbzf8)


*This platform was informed by our scoping review of sustainability education in IT (16 studies, PRISMA-ScR) and a student survey the team ran to shape the features.*
