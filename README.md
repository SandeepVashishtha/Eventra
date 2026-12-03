# Eventra - Next.js 16 Frontend Application

[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Spring Boot](https://img.shields.io/badge/Backend-Spring%20Boot%203-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Theme](https://img.shields.io/badge/Theme-Forest%20Mint%20(%23f4fbf7)-00b887?style=for-the-badge)](#design-system--theme)
[![API Status](https://img.shields.io/badge/API-Azure%20Cloud%20Live-0089D6?style=for-the-badge&logo=microsoftazure&logoColor=white)](https://eventra-backend-springboot-eybhdvaubxcua7ha.centralindia-01.azurewebsites.net/swagger-ui/index.html)

**Eventra** is the Next.js 16 web application interface for the Eventra Platform, seamlessly connected with a Spring Boot 3 REST API backend deployed on Azure Cloud. Built for developers, technical communities, and university chapters to discover tech workshops, join global hackathons, and showcase open-source projects.

---

## Key Features

- **Forest Mint Design System (`#f4fbf7` / `#00b887`)**: Custom aesthetic with dark headers, glassmorphism overlays, subtle micro-animations, and dynamic layout cards.
- **Event Registration with QR Tickets**: Complete registration flow with unique ticket generation, QR codes for check-in, and optional email delivery with PDF attachments.
- **QR Code Check-in System**: Organizer dashboard with live QR code scanning (`html5-qrcode`) and manual attendee search for seamless event check-in.
- **Ticket Management**: File-based ticket storage with duplicate prevention, status tracking (registered/checked-in/cancelled), and custom registration fields per event.
- **Global Slide-Over Detail Drawer**: Interactive right-side drawer component powered by React Context (`DrawerContext.jsx`), rendering quick action buttons, detailed agendas, and judging criteria.
- **Standalone & Drawer Duality**: Seamless transition between slide-over modal previews and full dedicated pages (`/events/[id]`, `/hackathons/[id]`, `/projects/[id]`).
- **Live Single-Card Step Carousel**: Auto-rotating hero carousel featuring active hackathons and featured community events.
- **JWT Session Persistence**: Client-side state synchronization with secure localStorage JWT storage (`eventra_token`) and automated user authentication headers.
- **Personalized User Dashboard (`/dashboard`)**: Full user profile summary, registered events management, upvoted projects tracker, and dynamic profile editing.

---

## Architecture & Visual Diagrams

### 1. Frontend System Architecture

```mermaid
graph TD
    classDef client fill:#f4fbf7,stroke:#00b887,stroke-width:2px,color:#09382b;
    classDef page fill:#ffffff,stroke:#00b887,stroke-width:2px,color:#09382b;
    classDef context fill:#e6f7f0,stroke:#00b887,stroke-width:2px,color:#09382b;
    classDef backend fill:#0089D6,stroke:#005a9e,stroke-width:2px,color:#ffffff;

    subgraph ClientBrowser ["Browser UI"]
        User["User / Developer"]:::client
    end

    subgraph NextJSApp ["Next.js 16 App Router (src/app)"]
        RootLayout["Root Layout (layout.jsx)"]:::page
        LandingPage["Home Landing Page (page.jsx)"]:::page
        Dashboard["User Dashboard (/dashboard)"]:::page
        EventsModule["Events Module (/events, /events/[id])"]:::page
        HackathonsModule["Hackathons Module (/hackathons, /hackathons/[id])"]:::page
        ProjectsModule["Projects Module (/projects, /projects/[id])"]:::page
        AuthModule["Auth Pages (/login, /signup)"]:::page
    end

    subgraph StateManagement ["Application State"]
        DrawerProvider["Drawer Context Provider (DrawerContext.jsx)"]:::context
        SlideOverDrawer["Global Detail Drawer (DetailDrawer.jsx)"]:::context
    end

    subgraph DataLayer ["API Integration Layer"]
        APIClient["API Client Handler (src/lib/api.js)"]:::context
        LocalStorage["Browser LocalStorage (JWT Token & Session)"]:::client
    end

    subgraph RemoteBackend ["Azure Cloud Backend API"]
        AzureSpring["Azure Spring Boot REST API"]:::backend
    end

    User --> RootLayout
    RootLayout --> LandingPage
    RootLayout --> Dashboard
    RootLayout --> EventsModule
    RootLayout --> HackathonsModule
    RootLayout --> ProjectsModule
    RootLayout --> AuthModule

    LandingPage --> DrawerProvider
    EventsModule --> DrawerProvider
    HackathonsModule --> DrawerProvider
    ProjectsModule --> DrawerProvider
    
    DrawerProvider --> SlideOverDrawer
    RootLayout --> APIClient
    APIClient <--> LocalStorage
    APIClient -->|Bearer JWT HTTP Requests| AzureSpring
```

---

### 2. Slide-Over Detail Drawer & Navigation Workflow

```mermaid
flowchart TD
    classDef action fill:#ffffff,stroke:#00b887,stroke-width:2px,color:#09382b;
    classDef drawer fill:#f4fbf7,stroke:#00b887,stroke-width:2px,color:#09382b;
    classDef api fill:#0089D6,stroke:#005a9e,color:#ffffff;

    Start(["User Browses Cards (Events / Hackathons / Projects)"]) --> ClickCard["Click Item Card"]:::action
    ClickCard --> OpenDrawer["openDrawer(type, item) in DrawerContext"]:::drawer
    OpenDrawer --> SlideIn["Right-Side Detail Drawer Slides Over Screen"]:::drawer

    SlideIn --> UserAction{Select Action}
    
    UserAction -->|Click 'RSVP / Register'| PerformAPI["Call POST /api/{type}/{id}/register"]:::api
    PerformAPI --> UpdateUI["Show Green Toast / Success Banner"]:::drawer
    
    UserAction -->|Click 'Open Full Page'| FullPage["Navigate to Standalone Page (/events/[id])"]:::action
    
    UserAction -->|Click Backdrop / Close 'X'| CloseDrawer["closeDrawer() in DrawerContext"]:::drawer
    CloseDrawer --> End(["Drawer Retracts Smoothly"])
```

---

### 3. Authentication & Protected API Requests Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer / User
    participant App as Next.js App Router
    participant Store as Local Storage
    participant API as API Client (lib/api.js)
    participant Azure as Azure Spring Boot API

    User->>App: Submits Login Form (/login)
    App->>API: loginUser(credentials)
    API->>Azure: POST /api/auth/login
    
    alt Login Successful
        Azure-->>API: 200 OK { token, tokenType: "Bearer", user }
        API->>Store: Save 'eventra_token' & 'eventra_user'
        App->>User: Redirect to /dashboard
        
        App->>API: fetchUserProfile()
        API->>Store: Get Bearer Token
        API->>Azure: GET /api/users/profile (Headers: Authorization: Bearer <token>)
        Azure-->>API: 200 OK User Profile Data
        API-->>App: Render Dashboard Details
    else Login Failed
        Azure-->>API: 401 Unauthorized / 400 Bad Request
        API-->>App: Return Error Response
        App-->>User: Display Toast Error Alert
    end
```

---

## Technology Stack

| Category | Technology | Description |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 | React framework utilizing App Router & Turbopack |
| **UI Core** | React 19 & React DOM 19 | Standardized functional components & hooks |
| **Styling** | Tailwind CSS 4 & PostCSS | Modern utility-first CSS styling engine |
| **Icons** | Lucide React | Clean, responsive vector icon library |
| **State Management**| React Context | Global drawer state and overlay management |
| **API Client** | Native Fetch API (`src/lib/api.js`) | Centralized HTTP wrapper with automatic JWT injection |
| **Tickets & QR** | qrcode, pdf-lib, html5-qrcode | QR code generation, PDF tickets, and scanner |
| **Email Delivery** | Nodemailer | Optional SMTP integration for ticket confirmations |
| **Backend Endpoint**| Azure Spring Boot 3 | Hosted cloud REST API service |

---

## Directory Structure

```
Eventra/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── events/[id]/
│   │   │   │   ├── register/      # Event registration endpoint with ticket generation
│   │   │   │   ├── check-in/      # QR code check-in validation endpoint
│   │   │   │   ├── tickets/       # List tickets for an event
│   │   │   │   ├── analytics/     # Event analytics and attendance data
│   │   │   │   └── registration-fields/ # Custom registration form fields
│   │   │   └── tickets/[ticketId]/
│   │   │       ├── route.js       # Fetch single ticket details
│   │   │       └── pdf/           # Generate & download ticket PDF
│   │   ├── dashboard/         # User profile, registered events & activity dashboard
│   │   ├── events/            # Technical workshops & event listings (+ [id] details)
│   │   │   └── [id]/
│   │   │       ├── check-in/  # Organizer check-in dashboard with QR scanner
│   │   │       └── analytics/ # Event organizer analytics dashboard
│   │   ├── hackathons/        # Global hackathons listing (+ [id] details)
│   │   ├── projects/          # Open-source projects showcase (+ [id] details)
│   │   ├── login/             # Login authentication page
│   │   ├── signup/            # Account registration page
│   │   ├── globals.css        # Global CSS styles, Tailwind imports & animations
│   │   ├── layout.jsx         # App shell with Nav, Footer, and DrawerProvider
│   │   └── page.jsx           # Platform landing page with hero carousel
│   ├── components/
│   │   ├── home/              # Carousel, Featured Events, Hero & Workflow
│   │   ├── tickets/           # EventRegistrationForm, EventTicketCard, TicketQrScanner
│   │   └── ui/                # DetailDrawer, EventCard, HackathonCard, ProjectCard
│   ├── context/
│   │   └── DrawerContext.jsx  # Context management for slide-over drawer drawer state
│   └── lib/
│       ├── api.js             # Live API service connector (Azure Spring Boot API)
│       ├── eventTicketApi.js  # Ticket-specific API client functions
│       ├── ticketStore.js     # File-based ticket database with CRUD operations
│       ├── ticketPdf.js       # PDF generation with QR codes using pdf-lib
│       ├── mailer.js          # Email delivery service using Nodemailer
│       └── dateUtils.js       # Date formatting utilities
├── data/
│   └── tickets.json           # File-based ticket storage (auto-created)
├── public/                    # Static images, icons, and assets
├── .env.example               # Environment variables template (SMTP config)
├── jsconfig.json              # Module alias mapping (@/* -> ./src/*)
├── next.config.ts             # Next.js configuration settings
├── package.json               # NPM scripts and project dependencies
└── README.md                  # Frontend documentation
```

---

## Local Development Setup

### Prerequisites

- **Node.js**: `v18.0.0` or higher
- **npm**: `v9.0.0` or higher

### Step-by-Step Setup

1. **Navigate to the frontend directory**:
   ```bash
   cd Eventra
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Access the application**:
   Open [http://localhost:3000](http://localhost:3000) in your web browser.

5. **Build & Test Production Release**:
   ```bash
   npm run build
   npm run start
   ```

---

## Event Registration & Ticketing System

Eventra includes a complete event registration and check-in system with QR code ticket generation.

### Features

#### 1. **Registration Flow**
- **Registration Form**: Collects attendee name, email, and optional custom fields defined by organizers
- **Duplicate Prevention**: Automatically detects if an email is already registered for an event
- **Instant Ticket Generation**: Creates unique UUID-based tickets with QR codes
- **PDF Download**: Generates professional PDF tickets with event details and QR code
- **Email Delivery**: Optional SMTP integration to send confirmation emails with PDF attachments

#### 2. **Ticket Design**
- Professional PDF layout with event branding
- Attendee information: name, email, ticket ID
- Event details: title, date, time, venue/location
- Large QR code for easy scanning at venue entrance
- Download link available immediately after registration

#### 3. **Organizer Check-in Dashboard**
Located at `/events/{eventId}/check-in`:
- **Live QR Scanner**: Uses device camera to scan ticket QR codes
- **Manual Search**: Search attendees by name, email, or ticket ID
- **Real-time Status**: Visual indicators for checked-in vs. registered attendees
- **Duplicate Check-in Prevention**: Alerts when scanning already checked-in tickets
- **Validation**: Ensures tickets match the correct event

#### 4. **Data Storage**
- **File-based Database**: Stores tickets in `data/tickets.json` (auto-created)
- **Schema**: Includes ticket ID, event ID, user details, status, timestamps
- **Status Tracking**: Tracks registration time and check-in time
- **Custom Fields**: Supports event-specific registration questions

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/events/[id]/register` | POST | Register for event and receive ticket |
| `/api/events/[id]/check-in` | POST | Check in attendee via ticket ID or QR code |
| `/api/events/[id]/tickets` | GET | List all tickets for an event (with search) |
| `/api/events/[id]/registration-fields` | GET/PUT | Manage custom registration form fields |
| `/api/tickets/[ticketId]` | GET | Retrieve single ticket with details |
| `/api/tickets/[ticketId]/pdf` | GET | Download ticket PDF |
| `/api/tickets?email={email}` | GET | List all tickets for an email address |

### Configuration

#### Optional SMTP Setup
To enable email delivery of tickets, create a `.env` file (copy from `.env.example`):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=Eventra <noreply@eventra.com>
```

**Note**: Registration works without SMTP configuration. Tickets are always available for download via PDF link.

### Testing

Run the ticket system tests:

```bash
npm test
```

Tests cover:
- Ticket creation and duplicate prevention
- QR code generation
- PDF rendering with ticket details
- Check-in validation and status updates

### Technology Stack

- **QR Code Generation**: `qrcode` package for creating scannable QR codes
- **PDF Generation**: `pdf-lib` for creating professional ticket PDFs
- **QR Scanner**: `html5-qrcode` for camera-based scanning in check-in dashboard
- **Email**: `nodemailer` for SMTP-based email delivery

---

## Live API Integration

- **Backend Base URL**: `https://eventra-backend-springboot-eybhdvaubxcua7ha.centralindia-01.azurewebsites.net`
- **Interactive OpenAPI Specification**: [Swagger UI Documentation](https://eventra-backend-springboot-eybhdvaubxcua7ha.centralindia-01.azurewebsites.net/swagger-ui/index.html)

---

## License

This project is open-source under the [MIT License](LICENSE).
