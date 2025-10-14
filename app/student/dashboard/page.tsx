'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import { ThemeToggle } from '@/components/theme-toggle'
import { TinderCard } from '@/components/tinder-card'
import EventDetailSheet from '@/components/event-detail-sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner, LoadingDots } from '@/components/ui/loading'
import { FadeIn, SlideIn, StaggerContainer, StaggerItem } from '@/components/ui/page-transitions'

type Tab = 'home' | 'buzz' | 'profile'
type BuzzView = 'cards' | 'list' | 'calendar'

export default function StudentDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('buzz')
  const [buzzView, setBuzzView] = useState<BuzzView>('cards')
  const [calendarView, setCalendarView] = useState<'day' | '3day' | 'week'>('day')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<any[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [swipeHistory, setSwipeHistory] = useState<Array<{ index: number; eventId: string }>>([])
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null)
  const [activationCode, setActivationCode] = useState('')
  const [feedbackRating, setFeedbackRating] = useState(0)
  const [feedbackText, setFeedbackText] = useState('')
  const [studentProfile, setStudentProfile] = useState<any>(null)
  const [editMode, setEditMode] = useState(false)
  const [profileFormData, setProfileFormData] = useState({
    name: '',
    gender: '',
    branch: '',
    section: '',
    yearOfGraduation: '',
    degree: '',
    interests: '',
    dob: '',
  })
  const [newProfilePic, setNewProfilePic] = useState<File | null>(null)
  const [updatingProfile, setUpdatingProfile] = useState(false)
  const cardRefs = useRef<any[]>([])

  useEffect(() => {
    async function checkAccess() {
      try {
        const res = await fetch('/api/student/status')
        const data = await res.json()

        if (!data.student) {
          router.push('/')
          return
        }

        if (!data.student.studentEmailVerified) {
          router.push('/student/verify')
          return
        }

        if (!data.student.onboarded) {
          router.push('/student/onboarding')
          return
        }

        setLoading(false)
      } catch (error) {
        console.error('Error checking access:', error)
        router.push('/')
      }
    }

    checkAccess()
  }, [router])

  useEffect(() => {
    if (activeTab === 'buzz') {
      fetchEvents()
    } else if (activeTab === 'profile') {
      fetchProfile()
    }
  }, [activeTab])

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/student/status')
      const data = await res.json()
      if (res.ok && data.student) {
        setStudentProfile(data.student)
        setProfileFormData({
          name: data.student.name || '',
          gender: data.student.gender || '',
          branch: data.student.branch || '',
          section: data.student.section || '',
          yearOfGraduation: data.student.yearOfGraduation?.toString() || '',
          degree: data.student.degree || '',
          interests: data.student.interests || '',
          dob: data.student.dob ? new Date(data.student.dob).toISOString().split('T')[0] : '',
        })
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    }
  }

  const fetchEvents = async () => {
    setLoadingEvents(true)
    try {
      const res = await fetch('/api/student/events')
      const data = await res.json()
      if (res.ok) {
        setEvents(data.events || [])
        setCurrentIndex(0)
      }
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoadingEvents(false)
    }
  }

  const handleSwipe = async (direction: 'left' | 'right') => {
    const currentEvent = events[currentIndex]
    if (!currentEvent) return

    try {
      await fetch('/api/student/swipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: currentEvent.id,
          swipeType: direction,
          rating: direction === 'right' ? 5 : null,
        }),
      })

      // Save current index and event ID to history
      setSwipeHistory(prev => [...prev, { index: currentIndex, eventId: currentEvent.id }])
      
      // Move to next card
      setCurrentIndex((prev) => (prev + 1) % events.length)
    } catch (error) {
      console.error('Swipe error:', error)
    }
  }

  const handleUndo = async () => {
    if (swipeHistory.length === 0) return
    
    const lastSwipe = swipeHistory[swipeHistory.length - 1]
    
    try {
      // Delete the swipe from database
      await fetch('/api/student/undo-swipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: lastSwipe.eventId }),
      })
      
      // Update UI
      setSwipeHistory(prev => prev.slice(0, -1))
      setCurrentIndex(lastSwipe.index)
      
      // Refresh events to update "Already Viewed" status
      await fetchEvents()
      setCurrentIndex(lastSwipe.index)
    } catch (error) {
      console.error('Undo error:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center space-y-6"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          >
            <LoadingSpinner size="xl" color="primary" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col items-center space-y-2"
          >
            <LoadingDots size="lg" color="primary" />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-gray-600 dark:text-gray-300 text-sm font-medium"
            >
              Loading your dashboard...
            </motion.p>
          </motion.div>
        </motion.div>
      </div>
    )
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Welcome to Noblex!</h2>
              <p className="text-gray-600 dark:text-gray-300">Discover campus events in the Buzz tab</p>
            </div>
          </div>
        )
      
      case 'buzz':
        return (
          <div className="h-full">
            {/* Enhanced Buzz Header */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="fixed top-0 left-0 right-0 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-4 z-40"
            >
              <div className="max-w-7xl mx-auto flex justify-between items-center">
                {/* Enhanced Noblex Logo */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="flex items-center"
                >
                  <h2 className="text-xl font-bold gradient-text">Noblex</h2>
                </motion.div>

                {/* Mobile-First View Switcher */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex bg-gray-200 dark:bg-gray-600 rounded-xl p-0.5 shadow-inner"
                >
                  <motion.button
                    onClick={() => setBuzzView('cards')}
                    className={`relative flex items-center justify-center px-2 py-1.5 rounded-lg transition-all duration-200 ${
                      buzzView === 'cards'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    title="Card View"
                  >
                    {/* Active Background */}
                    {buzzView === 'cards' && (
                      <motion.div
                        layoutId="activeSegment"
                        className="absolute inset-0 bg-white dark:bg-gray-800 rounded-lg shadow-sm"
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    
                    {/* Ripple Effect */}
                    <motion.div
                      className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                      whileTap={{
                        scale: [0, 1],
                        opacity: [0, 0.2, 0],
                      }}
                      transition={{ duration: 0.3 }}
                    />
                    
                    <div className="relative z-10 flex items-center space-x-1">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <span className="text-xs font-medium">Cards</span>
                    </div>
                  </motion.button>
                  
                  <motion.button
                    onClick={() => setBuzzView('list')}
                    className={`relative flex items-center justify-center px-2 py-1.5 rounded-lg transition-all duration-200 ${
                      buzzView === 'list'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    title="List View"
                  >
                    {/* Active Background */}
                    {buzzView === 'list' && (
                      <motion.div
                        layoutId="activeSegment"
                        className="absolute inset-0 bg-white dark:bg-gray-800 rounded-lg shadow-sm"
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    
                    {/* Ripple Effect */}
                    <motion.div
                      className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                      whileTap={{
                        scale: [0, 1],
                        opacity: [0, 0.2, 0],
                      }}
                      transition={{ duration: 0.3 }}
                    />
                    
                    <div className="relative z-10 flex items-center space-x-1">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                      <span className="text-xs font-medium">List</span>
                    </div>
                  </motion.button>
                  
                  <motion.button
                    onClick={() => setBuzzView('calendar')}
                    className={`relative flex items-center justify-center px-2 py-1.5 rounded-lg transition-all duration-200 ${
                      buzzView === 'calendar'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    title="Calendar View"
                  >
                    {/* Active Background */}
                    {buzzView === 'calendar' && (
                      <motion.div
                        layoutId="activeSegment"
                        className="absolute inset-0 bg-white dark:bg-gray-800 rounded-lg shadow-sm"
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    
                    {/* Ripple Effect */}
                    <motion.div
                      className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                      whileTap={{
                        scale: [0, 1],
                        opacity: [0, 0.2, 0],
                      }}
                      transition={{ duration: 0.3 }}
                    />
                    
                    <div className="relative z-10 flex items-center space-x-1">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs font-medium">Cal</span>
                    </div>
                  </motion.button>
                </motion.div>
              </div>
            </motion.div>

            {/* Buzz Content */}
            <div className="p-4 pt-8">
              {buzzView === 'cards' && (
                <div className="max-w-md mx-auto">
                  {loadingEvents ? (
                    <div className="relative h-[600px] overflow-hidden rounded-2xl shadow-xl">
                      <Skeleton className="w-full h-64" />
                      <div className="p-6 space-y-4">
                        <Skeleton className="h-8 w-3/4" />
                        <Skeleton className="h-5 w-1/2" />
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 w-20" />
                          <Skeleton className="h-4 w-28" />
                        </div>
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-12 w-full" />
                      </div>
                    </div>
                  ) : events.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
                      <p className="text-gray-600 dark:text-gray-300">No events available</p>
                    </div>
                  ) : (
                    <div className="relative h-[600px] overflow-hidden">
                      {/* Undo Button */}
                      {swipeHistory.length > 0 && (
                        <button
                          onClick={handleUndo}
                          className="absolute top-4 left-4 z-20 bg-white dark:bg-gray-800 rounded-full p-3 shadow-lg hover:scale-110 transition-transform"
                          title="Undo"
                        >
                          <svg className="w-6 h-6 text-gray-700 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                          </svg>
                        </button>
                      )}
                      {/* Next card (behind) */}
                      {events[(currentIndex + 1) % events.length] && currentIndex < events.length && (
                        <div 
                          key={`next-${events[(currentIndex + 1) % events.length].id}`}
                          className="absolute w-full transition-all duration-500 ease-out scale-95 opacity-50"
                        >
                          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
                            {events[(currentIndex + 1) % events.length].bannerImg ? (
                              <img 
                                src={`https://d2zuudo7hu2iyd.cloudfront.net/${events[(currentIndex + 1) % events.length].bannerImg}`}
                                alt={events[(currentIndex + 1) % events.length].name}
                                className="w-full h-64 object-cover"
                              />
                            ) : (
                              <div className="w-full h-64 bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                                <span className="text-gray-400">No Image</span>
                              </div>
                            )}
                            <div className="p-6">
                              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                {events[(currentIndex + 1) % events.length].name}
                              </h3>
                              <p className="text-gray-600 dark:text-gray-400 mb-4">
                                {events[(currentIndex + 1) % events.length].subheading}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Current card (front) - with swipe */}
                      {events[currentIndex] && (
                        <div 
                          key={`current-${events[currentIndex].id}`}
                          className="absolute w-full animate-scale-in"
                        >
                          <TinderCard
                            key={events[currentIndex].id}
                            onSwipe={handleSwipe}
                          >
                          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
                            {events[currentIndex].alreadyViewed && (
                              <div className="absolute top-4 right-4 bg-yellow-500 text-white px-3 py-1 rounded-full text-sm font-medium z-10">
                                Already Viewed
                              </div>
                            )}
                            {events[currentIndex].bannerImg ? (
                              <img 
                                src={`https://d2zuudo7hu2iyd.cloudfront.net/${events[currentIndex].bannerImg}`}
                                alt={events[currentIndex].name}
                                className="w-full h-64 object-cover pointer-events-none select-none"
                              />
                            ) : (
                              <div className="w-full h-64 bg-gray-200 dark:bg-gray-700 flex items-center justify-center pointer-events-none">
                                <span className="text-gray-400">No Image</span>
                              </div>
                            )}
                            <div className="p-6">
                              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 pointer-events-none select-none">
                                {events[currentIndex].name}
                              </h3>
                              <p className="text-gray-600 dark:text-gray-400 mb-3 pointer-events-none select-none">
                                {events[currentIndex].subheading}
                              </p>
                              
                              {/* Compact Info Row */}
                              <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400 mb-3 pointer-events-none select-none">
                                <div className="flex items-center gap-1 flex-1 min-w-0">
                                  <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                  <span className="truncate">{events[currentIndex].venue}</span>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  <span>{new Date(events[currentIndex].startTimestamp).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                                </div>
                                <div className="flex items-center gap-1 flex-1 min-w-0">
                                  <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  <span className="truncate">{events[currentIndex].organizer.name}</span>
                                </div>
                              </div>
                              
                              <p className="text-gray-700 dark:text-gray-300 line-clamp-2 text-sm pointer-events-none select-none">
                                {events[currentIndex].moreInfo}
                              </p>
                              
                              {/* Know More Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  e.preventDefault()
                                  setSelectedEvent(events[currentIndex])
                                  setTimeout(() => setIsSheetOpen(true), 10)
                                }}
                                className="mt-3 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors pointer-events-auto relative z-10"
                              >
                                Know More
                              </button>
                            </div>
                          </div>
                          </TinderCard>
                        </div>
                      )}
                      <div className="absolute bottom-4 left-0 right-0 text-center text-sm text-gray-600 dark:text-gray-400 pointer-events-none">
                        Card {currentIndex + 1} of {events.length}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {buzzView === 'list' && (
                <div className="max-w-4xl mx-auto">
                  {loadingEvents ? (
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
                          <div className="flex gap-3">
                            <Skeleton className="w-12 h-12 rounded-lg" />
                            <div className="flex-1 min-w-0 space-y-2">
                              <Skeleton className="h-6 w-3/4" />
                              <Skeleton className="h-4 w-1/2" />
                              <Skeleton className="h-4 w-full" />
                            </div>
                            <div className="flex items-start gap-2 flex-shrink-0">
                              <Skeleton className="w-10 h-10 rounded-full" />
                              <Skeleton className="w-10 h-10 rounded-full" />
                            </div>
                          </div>
                          <div className="flex items-center gap-3 mt-2 ml-15 space-y-2">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-4 w-56" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : events.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
                      <p className="text-gray-600 dark:text-gray-300">No events available</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Filter and sort events */}
                      {(() => {
                        const now = new Date()
                        const upcomingEvents = events.filter(
                          (event) => new Date(event.endTimestamp) > now
                        )
                        
                        // Separate events by interaction type
                        const enrolled = upcomingEvents.filter(
                          (event) => event.userSwipeType === 'right'
                        )
                        const notInterested = upcomingEvents.filter(
                          (event) => event.userSwipeType === 'left'
                        )
                        const noInteraction = upcomingEvents.filter(
                          (event) => !event.userSwipeType
                        )
                        
                        // Combine: enrolled first, then no interaction, then not interested
                        const sortedEvents = [...enrolled, ...noInteraction, ...notInterested]
                        
                        return sortedEvents.map((event) => {
                          const isExpanded = expandedEventId === event.id
                          const isEnrolled = event.userSwipeType === 'right'
                          
                          return (
                          <div
                            key={event.id}
                            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4"
                          >
                            <div className="flex gap-3">
                              {/* Organizer Profile Picture */}
                              <div className="flex-shrink-0">
                                {event.organizer.profilePic ? (
                                  <img
                                    src={`https://d2zuudo7hu2iyd.cloudfront.net/${event.organizer.profilePic}`}
                                    alt={event.organizer.name}
                                    className="w-12 h-12 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-semibold">
                                    {event.organizer.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              
                              {/* Event Info and Action Buttons Container */}
                              <div className="flex-1 min-w-0 flex justify-between gap-3">
                                {/* Event Info */}
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-semibold text-gray-900 dark:text-white text-lg truncate">
                                    {event.name}
                                  </h3>
                                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                    {event.organizer.name}
                                  </p>
                                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 truncate">
                                    {event.subheading}
                                  </p>
                                </div>
                                
                                {/* Action Buttons */}
                                <div className="flex items-start gap-2 flex-shrink-0">
                                {/* Info Button */}
                                <button
                                  onClick={() => {
                                    setSelectedEvent(event)
                                    setTimeout(() => setIsSheetOpen(true), 10)
                                  }}
                                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                  title="More Info"
                                >
                                  <svg
                                    className="w-6 h-6 text-gray-600 dark:text-gray-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <circle cx="12" cy="12" r="10" strokeWidth={2} />
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 16v-4m0-4h.01"
                                    />
                                  </svg>
                                </button>
                                
                                {/* Heart Button */}
                                <button
                                  onClick={async () => {
                                    const newSwipeType = event.userSwipeType === 'right' ? null : 'right'
                                    
                                    try {
                                      if (newSwipeType === null) {
                                        // Remove interaction
                                        await fetch('/api/student/undo-swipe', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ eventId: event.id }),
                                        })
                                      } else {
                                        // Add/update interaction
                                        await fetch('/api/student/swipe', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({
                                            eventId: event.id,
                                            swipeType: 'right',
                                            rating: 5,
                                          }),
                                        })
                                      }
                                      
                                      // Refresh events to update the list
                                      await fetchEvents()
                                    } catch (error) {
                                      console.error('Error toggling enrollment:', error)
                                    }
                                  }}
                                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                  title={event.userSwipeType === 'right' ? 'Unenroll' : 'Enroll'}
                                >
                                  {event.userSwipeType === 'right' ? (
                                    <svg
                                      className="w-6 h-6 text-red-500"
                                      fill="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                    </svg>
                                  ) : (
                                    <svg
                                      className="w-6 h-6 text-gray-400 dark:text-gray-500"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                                      />
                                    </svg>
                                  )}
                                </button>
                                </div>
                              </div>
                            </div>
                            
                            {/* Venue and Time - Full Width Below */}
                            <div className="flex items-center gap-3 mt-2 ml-15 text-xs text-gray-500 dark:text-gray-400">
                              <div className="flex items-center gap-1">
                                <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="truncate">{event.venue}</span>
                              </div>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{new Date(event.startTimestamp).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} {new Date(event.startTimestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </div>
                            
                            {/* Accordion for Enrolled Events */}
                            {isEnrolled && (
                              <div className="mt-3">
                                <button
                                  onClick={() => setExpandedEventId(isExpanded ? null : event.id)}
                                  className="w-full text-left text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center justify-between"
                                >
                                  <span>{isExpanded ? 'Hide Options' : 'Show Attendance & Feedback'}</span>
                                  <svg
                                    className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                                
                                {isExpanded && (
                                  <div className="mt-3 space-y-4 border-t border-gray-200 dark:border-gray-700 pt-4">
                                    {/* Attendance Section */}
                                    <div>
                                      <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Mark Attendance</h4>
                                      {event.attended ? (
                                        <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 p-3 rounded-lg text-sm">
                                          ✓ Attendance Marked
                                        </div>
                                      ) : (
                                        <div className="space-y-2">
                                          <input
                                            type="text"
                                            placeholder="Enter activation code"
                                            value={activationCode}
                                            onChange={(e) => setActivationCode(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-sm"
                                          />
                                          <button
                                            onClick={async () => {
                                              try {
                                                const res = await fetch('/api/student/mark-attendance', {
                                                  method: 'POST',
                                                  headers: { 'Content-Type': 'application/json' },
                                                  body: JSON.stringify({
                                                    eventId: event.id,
                                                    activationCode: activationCode,
                                                  }),
                                                })
                                                
                                                const data = await res.json()
                                                
                                                if (!res.ok) {
                                                  alert(data.error || 'Failed to mark attendance')
                                                  return
                                                }
                                                
                                                alert('Attendance marked successfully!')
                                                setActivationCode('')
                                                await fetchEvents()
                                              } catch (error) {
                                                console.error('Error marking attendance:', error)
                                                alert('Failed to mark attendance')
                                              }
                                            }}
                                            className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg text-sm font-medium"
                                          >
                                            Mark Attendance
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                    
                                    {/* Divider */}
                                    <div className="border-t border-gray-200 dark:border-gray-700"></div>
                                    
                                    {/* Feedback Section */}
                                    <div>
                                      <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Feedback</h4>
                                      {event.feedbackSubmitted ? (
                                        <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 p-3 rounded-lg text-sm">
                                          ✓ Feedback Already Submitted
                                        </div>
                                      ) : (
                                        <div className="space-y-3">
                                          {/* Star Rating */}
                                          <div>
                                            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Rating</label>
                                            <div className="flex gap-1">
                                              {[1, 2, 3, 4, 5].map((star) => (
                                                <button
                                                  key={star}
                                                  onClick={() => setFeedbackRating(star)}
                                                  className="focus:outline-none"
                                                >
                                                  <svg
                                                    className={`w-8 h-8 ${
                                                      star <= feedbackRating
                                                        ? 'text-yellow-400 fill-current'
                                                        : 'text-gray-300 dark:text-gray-600'
                                                    }`}
                                                    fill={star <= feedbackRating ? 'currentColor' : 'none'}
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                  >
                                                    <path
                                                      strokeLinecap="round"
                                                      strokeLinejoin="round"
                                                      strokeWidth={2}
                                                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                                                    />
                                                  </svg>
                                                </button>
                                              ))}
                                            </div>
                                          </div>
                                          
                                          {/* Feedback Text */}
                                          <div>
                                            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Your Feedback</label>
                                            <textarea
                                              value={feedbackText}
                                              onChange={(e) => setFeedbackText(e.target.value)}
                                              placeholder="Share your experience..."
                                              rows={3}
                                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-sm resize-none"
                                            />
                                          </div>
                                          
                                          <button
                                            onClick={async () => {
                                              // TODO: Implement feedback submission API
                                              console.log('Submit feedback for', event.id, {
                                                rating: feedbackRating,
                                                text: feedbackText
                                              })
                                            }}
                                            disabled={feedbackRating === 0}
                                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm font-medium"
                                          >
                                            Submit Feedback
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )})
                      })()}
                    </div>
                  )}
                </div>
              )}
              {buzzView === 'calendar' && (
                <div className="max-w-7xl mx-auto h-full flex flex-col">
                  {/* Calendar Header - Sticky */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-4 p-4 flex-shrink-0">
                    <div className="flex items-center justify-between mb-4">
                      {/* View Switcher */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => setCalendarView('day')}
                          className={`px-4 py-2 rounded-lg text-sm font-medium ${
                            calendarView === 'day'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          Day
                        </button>
                        <button
                          onClick={() => setCalendarView('3day')}
                          className={`px-4 py-2 rounded-lg text-sm font-medium ${
                            calendarView === '3day'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          3 Days
                        </button>
                        <button
                          onClick={() => setCalendarView('week')}
                          className={`px-4 py-2 rounded-lg text-sm font-medium ${
                            calendarView === 'week'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          Week
                        </button>
                      </div>

                      {/* Navigation */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            const newDate = new Date(currentDate)
                            newDate.setDate(newDate.getDate() - (calendarView === 'day' ? 1 : calendarView === '3day' ? 3 : 7))
                            setCurrentDate(newDate)
                          }}
                          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setCurrentDate(new Date())}
                          className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600"
                        >
                          Today
                        </button>
                        <button
                          onClick={() => {
                            const newDate = new Date(currentDate)
                            newDate.setDate(newDate.getDate() + (calendarView === 'day' ? 1 : calendarView === '3day' ? 3 : 7))
                            setCurrentDate(newDate)
                          }}
                          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Current Date Display */}
                    <div className="text-center">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {currentDate.toLocaleDateString('en-IN', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </h3>
                    </div>
                  </div>

                  {/* Calendar Grid - Scrollable */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow flex-1 overflow-auto">
                    <div className="flex min-w-max">
                      {/* Time Column - Sticky */}
                      <div className="w-20 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 sticky left-0 bg-white dark:bg-gray-800 z-10">
                        <div className="h-12 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"></div>
                        {Array.from({ length: 24 }, (_, i) => (
                          <div key={i} className="h-20 border-b border-gray-200 dark:border-gray-700 flex items-start justify-end pr-2 pt-1">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {i === 0 ? '12 AM' : i < 12 ? `${i} AM` : i === 12 ? '12 PM' : `${i - 12} PM`}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Days Columns */}
                      <div className="flex-1 flex">
                        {(() => {
                          const days = calendarView === 'day' ? 1 : calendarView === '3day' ? 3 : 7
                          const enrolledEvents = events.filter(e => e.userSwipeType === 'right')
                          
                          return Array.from({ length: days }, (_, dayOffset) => {
                            const dayDate = new Date(currentDate)
                            dayDate.setDate(dayDate.getDate() + dayOffset)
                            const dayStart = new Date(dayDate.setHours(0, 0, 0, 0))
                            const dayEnd = new Date(dayDate.setHours(23, 59, 59, 999))
                            
                            // Get events for this day
                            const dayEvents = enrolledEvents.filter(event => {
                              const eventStart = new Date(event.startTimestamp)
                              const eventEnd = new Date(event.endTimestamp)
                              return (eventStart <= dayEnd && eventEnd >= dayStart)
                            })

                            const now = new Date()
                            const isToday = dayStart.toDateString() === now.toDateString()
                            const currentHour = now.getHours()
                            const currentMinute = now.getMinutes()
                            const currentTimePosition = (currentHour * 60 + currentMinute) / (24 * 60) * 100

                            return (
                              <div key={dayOffset} className="flex-1 border-r border-gray-200 dark:border-gray-700 last:border-r-0 relative">
                                {/* Day Header - Sticky */}
                                <div className="h-12 border-b border-gray-200 dark:border-gray-700 flex items-center justify-center sticky top-0 bg-white dark:bg-gray-800 z-10">
                                  <span className={`text-sm font-medium ${
                                    isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-300'
                                  }`}>
                                    {dayDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}
                                  </span>
                                </div>

                                {/* Hour Grid */}
                                <div className="relative" style={{ height: '1920px' }}>
                                  {Array.from({ length: 24 }, (_, i) => (
                                    <div key={i} className="h-20 border-b border-gray-100 dark:border-gray-700"></div>
                                  ))}

                                  {/* Current Time Indicator */}
                                  {isToday && (
                                    <div 
                                      className="absolute left-0 right-0 border-t-2 border-red-500 z-10"
                                      style={{ top: `${currentTimePosition}%` }}
                                    >
                                      <div className="w-2 h-2 bg-red-500 rounded-full -mt-1"></div>
                                    </div>
                                  )}

                                  {/* Event Boxes */}
                                  {dayEvents.map(event => {
                                    const eventStart = new Date(event.startTimestamp)
                                    const eventEnd = new Date(event.endTimestamp)
                                    
                                    // Calculate position and height
                                    let displayStart = eventStart
                                    let displayEnd = eventEnd
                                    
                                    // Truncate to day boundaries
                                    if (displayStart < dayStart) displayStart = dayStart
                                    if (displayEnd > dayEnd) displayEnd = dayEnd
                                    
                                    const startMinutes = displayStart.getHours() * 60 + displayStart.getMinutes()
                                    const endMinutes = displayEnd.getHours() * 60 + displayEnd.getMinutes()
                                    const duration = endMinutes - startMinutes
                                    
                                    const top = (startMinutes / (24 * 60)) * 100
                                    const height = (duration / (24 * 60)) * 100
                                    
                                    return (
                                      <div
                                        key={event.id}
                                        onClick={() => {
                                          setSelectedEvent(event)
                                          setTimeout(() => setIsSheetOpen(true), 10)
                                        }}
                                        className="absolute left-1 right-1 bg-indigo-100 dark:bg-indigo-900/30 border-l-4 border-indigo-600 rounded p-1 cursor-pointer hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors overflow-hidden z-20"
                                        style={{ 
                                          top: `${top}%`, 
                                          height: `${Math.max(height, 2)}%`,
                                          minHeight: '30px'
                                        }}
                                      >
                                        <div className="text-xs font-semibold text-indigo-900 dark:text-indigo-100 truncate">
                                          {event.name}
                                        </div>
                                        <div className="text-xs text-indigo-700 dark:text-indigo-300 truncate">
                                          {event.venue}
                                        </div>
                                        <div className="text-xs text-indigo-600 dark:text-indigo-400">
                                          {displayStart.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          })
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      
      case 'profile':
        return (
          <div className="max-w-3xl mx-auto px-4 py-8">
            {!studentProfile ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-8 text-center">
                  <Skeleton className="w-32 h-32 rounded-full mx-auto border-4 border-white shadow-lg" />
                  <Skeleton className="h-8 w-48 mx-auto mt-4" />
                  <Skeleton className="h-4 w-32 mx-auto mt-1" />
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <div className="flex-1 min-w-0 space-y-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <div className="flex-1 min-w-0 space-y-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <Skeleton className="w-6 h-6 rounded-full" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-4 w-full" />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <Skeleton className="w-6 h-6 rounded-full" />
                      <div className="flex-1 space-y-1">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <Skeleton className="w-6 h-6 rounded-full" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-4 w-full" />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <Skeleton className="w-6 h-6 rounded-full" />
                      <div className="flex-1 space-y-1">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                {/* Profile Header */}
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-8 text-center">
                  {studentProfile.profilePic ? (
                    <img
                      src={studentProfile.profilePic.startsWith('http') 
                        ? studentProfile.profilePic 
                        : `https://d2zuudo7hu2iyd.cloudfront.net/${studentProfile.profilePic}`}
                      alt={studentProfile.name || 'Student'}
                      className="w-32 h-32 rounded-full mx-auto border-4 border-white shadow-lg object-cover"
                    />
                  ) : (
                    <div className="w-32 h-32 rounded-full mx-auto border-4 border-white shadow-lg bg-white flex items-center justify-center">
                      <span className="text-4xl text-indigo-600 font-bold">
                        {studentProfile.name?.charAt(0).toUpperCase() || 'S'}
                      </span>
                    </div>
                  )}
                  <h2 className="text-2xl font-bold text-white mt-4">{studentProfile.name || 'Student'}</h2>
                  <p className="text-indigo-100 text-sm mt-1">Student Profile</p>
                </div>

                {/* Profile Details */}
                <div className="p-6 space-y-4">
                  {/* Email */}
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Personal Email</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{studentProfile.email}</p>
                    </div>
                  </div>

                  {/* Student Email */}
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Student Email</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{studentProfile.studentEmail}</p>
                    </div>
                  </div>

                  {/* Gender */}
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Gender</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {studentProfile.gender === 'M' ? 'Male' : studentProfile.gender === 'F' ? 'Female' : studentProfile.gender || 'Not set'}
                      </p>
                    </div>
                  </div>

                  {/* Academic Info Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    {/* Branch */}
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <div className="flex-shrink-0">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Branch</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{studentProfile.branch || 'Not set'}</p>
                      </div>
                    </div>

                    {/* Section */}
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <div className="flex-shrink-0">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Section</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{studentProfile.section || 'Not set'}</p>
                      </div>
                    </div>

                    {/* Degree */}
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <div className="flex-shrink-0">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Degree</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{studentProfile.degree || 'Not set'}</p>
                      </div>
                    </div>

                    {/* Year of Graduation */}
                    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <div className="flex-shrink-0">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Graduation Year</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{studentProfile.yearOfGraduation || 'Not set'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.701 2.701 0 00-1.5-.454M9 6v2m3-2v2m3-2v2M9 3h.01M12 3h.01M15 3h.01M21 21v-7a2 2 0 00-2-2H5a2 2 0 00-2 2v7h18zm-3-9v-2a2 2 0 00-2-2H8a2 2 0 00-2 2v2h12z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Date of Birth</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {studentProfile.dob ? new Date(studentProfile.dob).toLocaleDateString('en-IN', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        }) : 'Not set'}
                      </p>
                    </div>
                  </div>

                  {/* Interests */}
                  <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex-shrink-0 mt-1">
                      <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Interests</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{studentProfile.interests || 'Not set'}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20 overflow-x-hidden">
      {/* Enhanced Header - Only show on non-buzz tabs */}
      {activeTab !== 'buzz' && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed top-0 left-0 right-0 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-800 shadow-lg border-b border-gray-200 dark:border-gray-700 z-40"
        >
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            {/* Enhanced Noblex Logo */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="flex items-center"
            >
              <h1 className="text-xl font-bold gradient-text">Noblex</h1>
            </motion.div>
            
            {/* Enhanced Action Buttons */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="flex gap-2"
            >
              <ThemeToggle />
              <motion.button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="p-2.5 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg transition-all duration-200"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                title="Sign Out"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </motion.button>
            </motion.div>
          </div>
        </motion.div>
      )}

      {/* Tab Content */}
      <div className={activeTab === 'buzz' ? 'h-[calc(100vh-4rem)] pt-16' : 'pt-16'}>
        {renderTabContent()}
      </div>

      {/* Enhanced Bottom Navigation - Native Android Style */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-2xl z-50 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-2">
          <div className="flex justify-around py-2 overflow-hidden">
            <motion.button 
              onClick={() => setActiveTab('home')}
              className={`relative flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 ${
                activeTab === 'home'
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              {/* Active Background */}
              {activeTab === 'home' && (
                <motion.div
                  layoutId="activeTabBg"
                  className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              
              {/* Ripple Effect */}
              <motion.div
                className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                whileTap={{
                  scale: [0, 1],
                  opacity: [0, 0.2, 0],
                }}
                transition={{ duration: 0.3 }}
              />
              
              <motion.div
                className="relative z-10 flex flex-col items-center"
                animate={{ 
                  scale: activeTab === 'home' ? 1.02 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <svg className={`w-5 h-5 mb-1 ${activeTab === 'home' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span className={`text-xs font-medium ${activeTab === 'home' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>Home</span>
              </motion.div>
            </motion.button>
            
            <motion.button 
              onClick={() => setActiveTab('buzz')}
              className={`relative flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 ${
                activeTab === 'buzz'
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              {/* Active Background */}
              {activeTab === 'buzz' && (
                <motion.div
                  layoutId="activeTabBg"
                  className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              
              {/* Ripple Effect */}
              <motion.div
                className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                whileTap={{
                  scale: [0, 1],
                  opacity: [0, 0.2, 0],
                }}
                transition={{ duration: 0.3 }}
              />
              
              <motion.div
                className="relative z-10 flex flex-col items-center"
                animate={{ 
                  scale: activeTab === 'buzz' ? 1.02 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <svg className={`w-5 h-5 mb-1 ${activeTab === 'buzz' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <span className={`text-xs font-medium ${activeTab === 'buzz' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>Buzz</span>
              </motion.div>
            </motion.button>
            
            <motion.button 
              onClick={() => setActiveTab('profile')}
              className={`relative flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 ${
                activeTab === 'profile'
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              {/* Active Background */}
              {activeTab === 'profile' && (
                <motion.div
                  layoutId="activeTabBg"
                  className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              
              {/* Ripple Effect */}
              <motion.div
                className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                whileTap={{
                  scale: [0, 1],
                  opacity: [0, 0.2, 0],
                }}
                transition={{ duration: 0.3 }}
              />
              
              <motion.div
                className="relative z-10 flex flex-col items-center"
                animate={{ 
                  scale: activeTab === 'profile' ? 1.02 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <svg className={`w-5 h-5 mb-1 ${activeTab === 'profile' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span className={`text-xs font-medium ${activeTab === 'profile' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>Profile</span>
              </motion.div>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Event Detail Sheet */}
      {selectedEvent && (
        <EventDetailSheet
          event={selectedEvent}
          isOpen={isSheetOpen}
          onClose={() => {
            setIsSheetOpen(false)
            setTimeout(() => setSelectedEvent(null), 300)
          }}
        />
      )}
    </div>
  )
}
