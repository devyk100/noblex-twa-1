# Noblex PWA - Development Status & Next Steps

## Project Overview
A Next.js PWA for campus event management with two user types: Event Organizers (EO) and Students.

## Tech Stack
- **Framework**: Next.js 15 (App Router)
- **Database**: PostgreSQL (Neon) with Prisma ORM
- **Authentication**: NextAuth.js (Google OAuth for students, email/password for EOs)
- **Storage**: AWS S3 + CloudFront CDN
- **Email**: Nodemailer
- **UI**: Tailwind CSS, Sonner (toasts), react-spring + @use-gesture/react (animations)
- **Deployment Target**: PWA (will add Capacitor later)

## Current Status: ✅ CORE FEATURES + IMAGE CROPPING + DETAIL SHEET COMPLETE

### ✅ Completed Features

#### 1. Event Organizer (EO) Flow
- **Sign Up/Sign In**: Email + password authentication
- **Document Upload**: Upload verification documents (stored in S3)
- **Verification**: Admin manually verifies in DB (`UPDATE "EventOrganizer" SET verified = true WHERE email = '...'`)
- **Onboarding**: Name, profile pic (S3), about info
- **Dashboard with 3 Tabs**:
  - **Create Tab**: Event creation form (name, subheading, banner image, activation code, more info, register URL, venue, start/end timestamps)
  - **Analytics Tab**: Shows events with right swipes, left swipes, average rating (only for verified events)
  - **More Tab**: View/edit profile (name, profile pic, about)
- **Event Verification**: Events created with `verified=false`, admin manually verifies (`UPDATE "Event" SET verified = true WHERE id = '...'`)

#### 2. Student Flow
- **Sign In**: Google OAuth (personal email only, NOT @student.nitw.ac.in)
- **Email Verification**: 
  - Enter @student.nitw.ac.in email
  - Receive verification link via email
  - Click link to verify
  - Page polls for verification status (auto-redirects when verified)
- **Onboarding**: Name, profile pic, gender (M/F), branch (ECE/CSE/EEE/MME/CE/ME), section (A/B), year of graduation, degree, interests, DOB
- **Dashboard with 3 Tabs**:
  - **Home Tab**: Welcome message
  - **Buzz Tab**: Event browsing (main feature)
  - **Profile Tab**: Placeholder
- **Buzz Tab Features**:
  - View switcher: Cards / List / Calendar (only Cards implemented)
  - **Card View** (Tinder-style):
    - Drag-to-swipe animations (left = disinterest, right = enroll)
    - LIKE/NOPE indicators appear while swiping
    - Card rotates and follows finger
    - Next card visible behind (95% scale, 50% opacity)
    - Zoom-in animation when next card becomes current
    - Button controls (X and ♥) as alternative to swiping
    - Undo button (top-left) - removes swipe from database
    - "Already Viewed" tag for previously swiped events
    - Card counter (e.g., "Card 1 of 5")
    - Infinite scroll (wraps around)

#### 3. Technical Implementation
- **Image Storage**: S3 upload returns only key, frontend constructs CloudFront URL (`https://d2zuudo7hu2iyd.cloudfront.net/${key}`)
- **Database**: Fresh migration applied, all old S3 URLs removed
- **Toast Notifications**: Using Sonner instead of browser alerts
- **Dark Mode**: Fully supported across all pages
- **Animations**: 
  - Swipe: react-spring + @use-gesture/react
  - Zoom-in: CSS keyframes
  - Transitions: Tailwind classes

### ✅ Recently Completed

#### ✅ Priority 2: "Know More" Detail Sheet (COMPLETED)
**Implementation**:
1. **Created EventDetailSheet component** (`components/event-detail-sheet.tsx`):
   - Slide-in sheet from right side
   - Full-screen on mobile, 500px width on desktop
   - Dark backdrop with click-to-close
   - Escape key support
   - Prevents body scroll when open
   - Smooth slide-in/out animations
2. **Sheet Content**:
   - Full event banner image (16:9)
   - Event name and subheading
   - Organizer info with profile picture
   - Venue with location icon
   - Start and end date/time (formatted for Indian locale)
   - Full event description (not truncated)
   - "Register Now" button linking to registration URL
   - **Does NOT show**: Activation code (reserved for attendance marking)
3. **Integration**:
   - Added "Know More" button to event cards
   - Button has pointer-events-auto to work within swipeable card
   - Opens detail sheet on click
   - Sheet closes with backdrop click, X button, or Escape key
4. **Features**:
   - Responsive design (full-width on mobile, sidebar on desktop)
   - Dark mode support
   - Smooth transitions
   - Prevents accidental swipes when viewing details

#### ✅ Priority 1: Image Aspect Ratio & Cropping (COMPLETED)
**Implementation**:
1. **Installed react-easy-crop** package for image cropping functionality
2. **Created reusable ImageCropper component** (`components/image-cropper.tsx`):
   - Full-screen modal with dark overlay
   - Drag-to-crop with zoom slider
   - Cancel/Done buttons
   - Supports any aspect ratio (configurable)
   - Returns cropped image as Blob
3. **Integrated into all upload flows**:
   - ✅ **EO Event Creation** (`app/eo/create-event/page.tsx`): 16:9 aspect ratio for banners
   - ✅ **EO Onboarding** (`app/eo/onboarding/page.tsx`): 1:1 aspect ratio for profile pics
   - ✅ **Student Onboarding** (`app/student/onboarding/page.tsx`): 1:1 aspect ratio for profile pics
4. **Updated Student Onboarding API** (`app/api/student/onboarding/route.ts`):
   - Now accepts FormData instead of JSON
   - Handles profile picture upload to S3
   - Stores S3 key in database
5. **Features**:
   - Image preview after cropping
   - Remove image button
   - Fixed aspect ratios enforced
   - Smooth cropping experience with zoom control

### 📋 Next Steps (TODO)

#### ✅ Priority 1: Enhanced Analytics with Demographics (COMPLETED)
**Implementation**:
1. ✅ **Updated EO Events API** with demographic breakdowns
2. ✅ **Created Analytics Detail Sheet** with bar charts
3. ✅ **Shows comprehensive analytics**:
   - Enrollment & Attendance counts with percentage
   - Demographics by gender, degree, branch, section, year
   - Separate breakdowns for enrollments vs attendance
   - Simple CSS-based bar charts (no external library)

#### ✅ Priority 2: Calendar/Schedule View (MOSTLY COMPLETE)
**Implemented**:
- ✅ Day/3-Day/Week view switcher
- ✅ Time grid from 12 AM to 11:59 PM
- ✅ Current time indicator (red line)
- ✅ Event boxes for enrolled events
- ✅ Multi-day event handling
- ✅ Click event to open detail sheet
- ✅ Navigation (prev/next/today)
- ✅ Sticky time column and day headers

**Still Needed**:
- ⚠️ **URGENT**: Make Buzz header with view switcher FIXED (like bottom tabs)
  - Currently scrolls with content
  - Should be `position: fixed` at top
  - Adjust content padding to account for fixed header
- Auto-scroll to current time on load
- Handle event overlaps (side-by-side when multiple events at same time)

#### Priority 2.5: URGENT - Refactor Student Dashboard
**Current**: Single 1000+ line file
**Problem**: 
#### ✅ Priority 2: Calendar/Schedule View (COMPLETE)
**Implemented**:
- ✅ Day/3-Day/Week view switcher
- ✅ Time grid from 12 AM to 11:59 PM
- ✅ Current time indicator (red line)
- ✅ Event boxes for enrolled events
- ✅ Multi-day event handling
- ✅ Click event to open detail sheet
- ✅ Navigation (prev/next/today)
- ✅ Sticky time column and day headers
- ✅ Proper scrolling with fixed headers

#### Priority 2.5: URGENT - Fix Buzz Header & Refactor Dashboard
**Current Issues**:
1. **Buzz header scrolls** - should be fixed like bottom tabs
2. **Dashboard file is 1000+ lines** - needs to be split
3. **Profile shows "Not set"** - data not loading from database

**Needed**:
1. **Calendar View Switcher**: Day / 3-Day / Week views
2. **Time Grid Layout**:
   - Vertical timeline from 12:00 AM to 11:59 PM
   - Horizontal line showing current time
   - Event boxes positioned by start/end time
3. **Show Enrolled Events Only**:
   - Only display events where `userSwipeType === 'right'`
   - Event boxes with event name, venue
   - Color-coded or styled boxes
4. **Handle Overlaps**:
   - When multiple events overlap in time, show them side-by-side
   - Reduce width of each overlapping event proportionally
5. **Handle Multi-Day Events**:
   - Events spanning multiple days should show on each day
   - Truncate at midnight and continue on next day
6. **Click Event Box**:
   - Opens EventDetailSheet with full event info
   - Same sheet used in card/list views
7. **Navigation**:
   - Previous/Next buttons to navigate days/weeks
   - "Today" button to jump to current date

#### Priority 3: Fix Student Profile & Dashboard Refactoring
**Current Issues**:
1. **Profile shows "Not set" for all fields**
   - Data exists in database but not displaying
   - Need to debug `/api/student/status` response
   - Check if onboarding data was saved correctly
2. **No edit functionality**
   - Profile is read-only (correct, since data from Google OAuth)
   - But onboarding data should be editable
   - Need edit button + form for onboarding fields only

**Refactoring Needed**:
1. **Split `app/student/dashboard/page.tsx` into components**:
   - `components/student/CardView.tsx` - Tinder card view
   - `components/student/ListView.tsx` - List view with accordion
   - `components/student/CalendarView.tsx` - Calendar/schedule view
   - `components/student/ProfileView.tsx` - Profile display
   - Keep main dashboard as orchestrator
2. **Fix Buzz Header**:
   - Make it `position: fixed` at top
   - Add `top-16` (or appropriate) to content
   - Ensure it doesn't scroll with content
3. **Debug Profile Data**:
   - Check what `/api/student/status` returns
   - Verify onboarding data was saved
   - Fix data display if API is correct

#### Priority 3: Material UI Styling
**Current**: Using Tailwind with basic styling
**Requested**: Make UI look more like React Native Paper / Material UI
**Areas to improve**:
- Buttons (ripple effects, elevation)
- Cards (elevation, shadows)
- Forms (Material-style inputs)
- Navigation (Material bottom nav)
- Consider: Install @mui/material or keep Tailwind but add Material-like styling

#### Priority 4: List & Calendar Views
**Current**: Only Card view implemented in Buzz tab
**Needed**:
1. **List View**:
   - Show events in list format
   - Each item: banner thumbnail, name, date, venue
   - Click to see details (use same sheet as "Know More")
2. **Calendar View**:
   - Show events organized by date
   - Calendar grid with event markers
   - Click date to see events on that day

### 🗂️ File Structure (Key Files)

```
app/
├── api/
│   ├── auth/[...nextauth]/route.ts - NextAuth config
│   ├── eo/
│   │   ├── signup/route.ts
│   │   ├── status/route.ts
│   │   ├── upload-docs/route.ts
│   │   ├── onboarding/route.ts
│   │   ├── create-event/route.ts
│   │   ├── events/route.ts - Fetch EO events with analytics
│   │   └── update-profile/route.ts
│   └── student/
│       ├── status/route.ts
│       ├── onboarding/route.ts
│       ├── send-verification/route.ts
│       ├── verify-email/route.ts
│       ├── events/route.ts - Fetch verified events for students
│       ├── swipe/route.ts - Record swipe interaction
│       └── undo-swipe/route.ts - Delete swipe from DB
├── auth/
│   ├── signin/page.tsx - Landing page (2 buttons)
│   ├── eo/page.tsx - EO sign in/up
│   └── student/page.tsx - Student OAuth
├── eo/
│   ├── upload-docs/page.tsx
│   ├── verification-pending/page.tsx - Polls for verification
│   ├── onboarding/page.tsx
│   └── dashboard/page.tsx - 3 tabs (Create, Analytics, More)
├── student/
│   ├── verify/page.tsx - Email verification, polls for status
│   ├── onboarding/page.tsx
│   └── dashboard/page.tsx - 3 tabs (Home, Buzz, Profile)
├── globals.css - Includes scale-in animation
├── layout.tsx
├── page.tsx - Redirects to /auth/signin
└── providers.tsx - SessionProvider, ThemeProvider, Toaster

components/
├── theme-provider.tsx
├── theme-toggle.tsx
├── image-cropper.tsx - Reusable image cropper (16:9 or 1:1)
├── event-detail-sheet.tsx - Slide-in event details sheet
├── tinder-card.tsx - Swipeable card component
└── swipeable-card.tsx - Old version (not used)

lib/
├── prisma.ts
├── s3.ts - uploadToS3 returns key only
└── email.ts - Nodemailer config

prisma/
└── schema.prisma - Database schema
```

### 🗄️ Database Schema (Key Models)

```prisma
EventOrganizer {
  id, email, password, verified, onboarded
  name, profilePic, aboutInfo
  events[], documents[]
}

Student {
  id, email, name, profilePic
  studentEmail, studentEmailVerified, onboarded
  gender, branch, section, yearOfGraduation, degree, interests, dob
  eventInteractions[], eventAttendances[]
}

Event {
  id, name, subheading, bannerImg, activationCode
  moreInfo, registerUrl, venue
  startTimestamp, endTimestamp, verified
  organizerId, organizer
  interactions[], attendances[]
}

EventInteraction {
  id, studentId, eventId
  swipeType (left/right), rating (1-5, only for right swipes)
  @@unique([studentId, eventId])
}
```

### 🔑 Important Notes

1. **Image URLs**: All images stored as S3 keys, displayed as `https://d2zuudo7hu2iyd.cloudfront.net/${key}`
2. **Verification**: Both EO and Events require manual admin verification in DB
3. **Student Email**: Must be @student.nitw.ac.in, cannot be reused
4. **Swipe Rating**: Auto-assigned as 5 stars for right swipes
5. **Undo**: Deletes EventInteraction from DB, updates analytics
6. **Polling**: Both EO and Student verification pages poll every 5 seconds
7. **Infinite Scroll**: Cards wrap around, show "Already Viewed" tag

### 🚀 How to Continue

1. **Read this file** to understand current state
2. **Test existing features** to see what's working
3. **Implement Priority 1**: Image cropping with fixed aspect ratios
4. **Implement Priority 2**: "Know More" detail sheet
5. **Consider Priority 3 & 4** based on time/requirements

### 📝 Testing Checklist

**EO Flow:**
1. Sign up → Upload docs → Admin verify → Onboard → Create event → Admin verify event → Check analytics

**Student Flow:**
1. Google sign in → Verify student email → Onboard → Browse events → Swipe → Undo → Check EO analytics

**Admin Verification Commands:**
```sql
-- Verify EO
UPDATE "EventOrganizer" SET verified = true WHERE email = 'eo@example.com';

-- Verify Event
UPDATE "Event" SET verified = true WHERE id = 'event-id-here';
```i

### 🎨 Design Preferences
- Mobile-first (PWA target)
- Bottom tab navigation (like React Native)
- Material UI / React Native Paper aesthetic
- Dark mode support
- Smooth animations
- CloudFront for all images

---

**Last Updated**: December 10, 2025, 10:10 PM IST
**Status**: Calendar view implemented, profile showing. URGENT: Fix Buzz header sticky + refactor large dashboard file
