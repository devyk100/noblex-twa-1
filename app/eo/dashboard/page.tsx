'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { ThemeToggle } from '@/components/theme-toggle'
import AnalyticsDetailSheet from '@/components/analytics-detail-sheet'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner, LoadingDots, LoadingOverlay } from '@/components/ui/loading'
import { FadeIn, SlideIn, StaggerContainer, StaggerItem } from '@/components/ui/page-transitions'
import ImageCropper from '@/components/image-cropper'

type Tab = 'create' | 'analytics' | 'more'

export default function EODashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('create')
  const [formData, setFormData] = useState({
    name: '',
    subheading: '',
    activationCode: '',
    moreInfo: '',
    registerUrl: '',
    venue: '',
    startTimestamp: '',
    endTimestamp: '',
  })
  const [bannerImg, setBannerImg] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [events, setEvents] = useState<any[]>([])
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [eoProfile, setEoProfile] = useState<any>(null)
  const [editMode, setEditMode] = useState(false)
  const [profileFormData, setProfileFormData] = useState({
    name: '',
    aboutInfo: '',
  })
  const [newProfilePic, setNewProfilePic] = useState<File | null>(null)
  const [updatingProfile, setUpdatingProfile] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null)
  const [isAnalyticsSheetOpen, setIsAnalyticsSheetOpen] = useState(false)
  
  // Image cropping states
  const [showBannerCropper, setShowBannerCropper] = useState(false)
  const [showProfileCropper, setShowProfileCropper] = useState(false)
  const [bannerImageToCrop, setBannerImageToCrop] = useState<string>('')
  const [profileImageToCrop, setProfileImageToCrop] = useState<string>('')

  useEffect(() => {
    async function checkAccess() {
      try {
        const res = await fetch('/api/eo/status')
        const data = await res.json()

        if (!data.eo) {
          router.push('/')
          return
        }

        if (!data.eo.verified) {
          router.push('/eo/verification-pending')
          return
        }

        if (!data.eo.onboarded) {
          router.push('/eo/onboarding')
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
    if (activeTab === 'analytics') {
      fetchEvents()
    } else if (activeTab === 'more') {
      fetchProfile()
    }
  }, [activeTab])

  const fetchEvents = async () => {
    setLoadingEvents(true)
    try {
      const res = await fetch('/api/eo/events')
      const data = await res.json()
      console.log('EO Events API Response:', data)
      if (res.ok) {
        console.log('Events received:', data.events)
        console.log('Events length:', data.events?.length)
        console.log('First event:', data.events?.[0])
        setEvents(data.events || [])
      } else {
        console.error('API Error:', data)
      }
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoadingEvents(false)
    }
  }

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/eo/status')
      const data = await res.json()
      if (res.ok && data.eo) {
        setEoProfile(data.eo)
        setProfileFormData({
          name: data.eo.name || '',
          aboutInfo: data.eo.aboutInfo || '',
        })
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    }
  }

  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const reader = new FileReader()
      reader.onload = () => {
        setProfileImageToCrop(reader.result as string)
        setShowProfileCropper(true)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setUpdatingProfile(true)

    try {
      const formDataToSend = new FormData()
      formDataToSend.append('name', profileFormData.name)
      formDataToSend.append('aboutInfo', profileFormData.aboutInfo)
      if (newProfilePic) {
        formDataToSend.append('profilePic', newProfilePic)
      }

      const res = await fetch('/api/eo/update-profile', {
        method: 'POST',
        body: formDataToSend,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile')
      }

      toast.success('Profile updated successfully!')
      setEditMode(false)
      setNewProfilePic(null)
      fetchProfile()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setUpdatingProfile(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const reader = new FileReader()
      reader.onload = () => {
        setBannerImageToCrop(reader.result as string)
        setShowBannerCropper(true)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleBannerCropComplete = (croppedBlob: Blob) => {
    const file = new File([croppedBlob], 'banner.jpg', { type: 'image/jpeg' })
    setBannerImg(file)
    setShowBannerCropper(false)
    setBannerImageToCrop('')
  }

  const handleProfileCropComplete = (croppedBlob: Blob) => {
    const file = new File([croppedBlob], 'profile.jpg', { type: 'image/jpeg' })
    setNewProfilePic(file)
    setShowProfileCropper(false)
    setProfileImageToCrop('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const formDataToSend = new FormData()
      Object.entries(formData).forEach(([key, value]) => {
        formDataToSend.append(key, value)
      })
      if (bannerImg) {
        formDataToSend.append('bannerImg', bannerImg)
      }

      const res = await fetch('/api/eo/create-event', {
        method: 'POST',
        body: formDataToSend,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create event')
      }

      toast.success('Event created successfully! It will be visible to students once verified by admin.')
      // Reset form
      setFormData({
        name: '',
        subheading: '',
        activationCode: '',
        moreInfo: '',
        registerUrl: '',
        venue: '',
        startTimestamp: '',
        endTimestamp: '',
      })
      setBannerImg(null)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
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
      case 'create':
        return (
          <FadeIn>
            <div className="max-w-3xl mx-auto">
              <Card className="p-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mb-6"
                >
                  <h2 className="text-2xl font-bold gradient-text mb-2">Create New Event</h2>
                  <p className="text-gray-600 dark:text-gray-400">Fill in the details to create an amazing event</p>
                </motion.div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <StaggerContainer>
                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Event Name *
                        </label>
                        <Input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Enter event name"
                          required
                        />
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Subheading *
                        </label>
                        <Input
                          type="text"
                          value={formData.subheading}
                          onChange={(e) => setFormData({ ...formData, subheading: e.target.value })}
                          placeholder="Brief description"
                          required
                        />
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Banner Image *
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                          required
                        />
                        {bannerImg && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="mt-2 text-sm text-green-600 dark:text-green-400"
                          >
                            ✓ Selected: {bannerImg.name}
                          </motion.div>
                        )}
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Activation Code *
                        </label>
                        <Input
                          type="text"
                          value={formData.activationCode}
                          onChange={(e) => setFormData({ ...formData, activationCode: e.target.value })}
                          placeholder="Code for attendance marking"
                          required
                        />
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          More Info *
                        </label>
                        <textarea
                          value={formData.moreInfo}
                          onChange={(e) => setFormData({ ...formData, moreInfo: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                          rows={4}
                          placeholder="Detailed description of the event..."
                          required
                        />
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Registration URL *
                        </label>
                        <Input
                          type="url"
                          value={formData.registerUrl}
                          onChange={(e) => setFormData({ ...formData, registerUrl: e.target.value })}
                          placeholder="https://..."
                          required
                        />
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Venue *
                        </label>
                        <Input
                          type="text"
                          value={formData.venue}
                          onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                          placeholder="Event location"
                          required
                        />
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Start Date & Time *
                          </label>
                          <Input
                            type="datetime-local"
                            value={formData.startTimestamp}
                            onChange={(e) => setFormData({ ...formData, startTimestamp: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            End Date & Time *
                          </label>
                          <Input
                            type="datetime-local"
                            value={formData.endTimestamp}
                            onChange={(e) => setFormData({ ...formData, endTimestamp: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                    </StaggerItem>

                    {error && (
                      <StaggerItem>
                        <Alert variant="destructive">
                          {error}
                        </Alert>
                      </StaggerItem>
                    )}

                    <StaggerItem>
                      <LoadingOverlay isLoading={submitting} text="Creating event...">
                        <Button
                          type="submit"
                          disabled={submitting}
                          size="mobile"
                          className="w-full btn-hover-lift"
                        >
                          {submitting ? (
                            <div className="flex items-center space-x-1">
                              <LoadingSpinner size="sm" color="white" />
                              <span className="text-xs">Creating...</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              <span className="text-xs">Create Event</span>
                            </div>
                          )}
                        </Button>
                      </LoadingOverlay>
                    </StaggerItem>
                  </StaggerContainer>
                </form>
              </Card>
            </div>
          </FadeIn>
        )
      
      case 'analytics':
        return (
          <FadeIn>
            <div className="max-w-7xl mx-auto space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-center mb-8"
              >
                <h2 className="text-2xl font-bold gradient-text mb-2">Event Analytics</h2>
                <p className="text-gray-600 dark:text-gray-400">Track your event performance and engagement</p>
              </motion.div>
              
              {loadingEvents ? (
                <StaggerContainer>
                  {[...Array(3)].map((_, i) => (
                    <StaggerItem key={i}>
                      <Card className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="space-y-2">
                            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
                            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
                          </div>
                          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse w-24"></div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                          {[...Array(4)].map((_, j) => (
                            <div key={j} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                          ))}
                        </div>
                        <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse mt-4"></div>
                        <div className="mt-4 space-y-2">
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-40"></div>
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-56"></div>
                        </div>
                      </Card>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              ) : events.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <Card className="p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Events Yet</h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">Create your first event to start tracking analytics!</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">Debug: Events array length = {events.length}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">Debug: Loading = {loadingEvents.toString()}</p>
                    <Button 
                      onClick={() => setActiveTab('create')}
                      className="btn-hover-lift"
                      size="mobile"
                    >
                      <span className="text-xs">Create Event</span>
                    </Button>
                  </Card>
                </motion.div>
              ) : (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">Debug: Rendering {events.length} events</p>
                  <StaggerContainer>
                  {events.map((event, index) => (
                    <StaggerItem key={event.id}>
                      <Card className="p-6 card-hover">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{event.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{event.subheading}</p>
                          </div>
                          <Badge 
                            variant={event.verified ? "default" : "secondary"}
                            className={event.verified ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"}
                          >
                            {event.verified ? 'Verified' : 'Pending Verification'}
                          </Badge>
                        </div>
                        
                        {/* Analytics for all events, not just verified ones */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                          <motion.div 
                            className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                          >
                            <p className="text-sm text-gray-600 dark:text-gray-400">Right Swipes</p>
                            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                              {event._count?.enrollments || 0}
                            </p>
                          </motion.div>
                          <motion.div 
                            className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                          >
                            <p className="text-sm text-gray-600 dark:text-gray-400">Attendance</p>
                            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                              {event._count?.attendances || 0}
                            </p>
                            <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                              {event._count?.enrollments > 0 
                                ? `${((event._count.attendances / event._count.enrollments) * 100).toFixed(0)}%`
                                : '0%'
                              }
                            </p>
                          </motion.div>
                          <motion.div 
                            className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                          >
                            <p className="text-sm text-gray-600 dark:text-gray-400">Left Swipes</p>
                            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                              {event._count?.disinterests || 0}
                            </p>
                          </motion.div>
                          <motion.div 
                            className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                          >
                            <p className="text-sm text-gray-600 dark:text-gray-400">Avg Rating</p>
                            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                              {event.avgRating ? event.avgRating.toFixed(1) : 'N/A'}
                            </p>
                          </motion.div>
                        </div>
                        
                        <Button
                          onClick={() => {
                            setSelectedEvent(event)
                            setTimeout(() => setIsAnalyticsSheetOpen(true), 10)
                          }}
                          className="mt-4 w-full btn-hover-lift"
                          variant="outline"
                          size="mobile"
                        >
                          <div className="flex items-center space-x-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            <span className="text-xs">View Analytics</span>
                          </div>
                        </Button>
                        
                        <div className="mt-4 text-sm text-gray-600 dark:text-gray-400 space-y-1">
                          <p><span className="font-medium">Venue:</span> {event.venue}</p>
                          <p><span className="font-medium">Start:</span> {new Date(event.startTimestamp).toLocaleString()}</p>
                        </div>
                      </Card>
                    </StaggerItem>
                  ))}
                  </StaggerContainer>
                </div>
              )}
            </div>
          </FadeIn>
        )
      
      case 'more':
        return (
          <FadeIn>
            <div className="max-w-3xl mx-auto space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-center mb-8"
              >
                <h2 className="text-2xl font-bold gradient-text mb-2">Profile Settings</h2>
                <p className="text-gray-600 dark:text-gray-400">Manage your organization profile and preferences</p>
              </motion.div>
              
              {!eoProfile ? (
                <StaggerContainer>
                  <StaggerItem>
                    <Card className="p-6">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="h-20 w-20 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse"></div>
                        <div className="space-y-2">
                          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-3/4"></div>
                      </div>
                    </Card>
                  </StaggerItem>
                </StaggerContainer>
              ) : !editMode ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <Card className="p-6">
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        {eoProfile.profilePic ? (
                          <motion.img 
                            src={`https://d2zuudo7hu2iyd.cloudfront.net/${eoProfile.profilePic}`}
                            alt="Profile" 
                            className="w-20 h-20 rounded-full object-cover"
                            whileHover={{ scale: 1.05 }}
                            transition={{ duration: 0.2 }}
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                            <span className="text-2xl text-white font-bold">{eoProfile.name?.[0] || 'E'}</span>
                          </div>
                        )}
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{eoProfile.name}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{eoProfile.email}</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => setEditMode(true)}
                        className="btn-hover-lift"
                        size="mobile"
                      >
                        <div className="flex items-center space-x-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span className="text-xs">Edit</span>
                        </div>
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">About Organization</p>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">{eoProfile.aboutInfo || 'No description provided'}</p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <Card className="p-6">
                    <form onSubmit={handleProfileUpdate} className="space-y-6">
                      <StaggerContainer>
                        <StaggerItem>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Organization Name *
                            </label>
                            <Input
                              type="text"
                              value={profileFormData.name}
                              onChange={(e) => setProfileFormData({ ...profileFormData, name: e.target.value })}
                              placeholder="Enter organization name"
                              required
                            />
                          </div>
                        </StaggerItem>

                        <StaggerItem>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Profile Picture
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleProfilePicChange}
                              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                            />
                            {newProfilePic && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="mt-2 text-sm text-green-600 dark:text-green-400"
                              >
                                ✓ Selected: {newProfilePic.name}
                              </motion.div>
                            )}
                          </div>
                        </StaggerItem>

                        <StaggerItem>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              About Organization *
                            </label>
                            <textarea
                              value={profileFormData.aboutInfo}
                              onChange={(e) => setProfileFormData({ ...profileFormData, aboutInfo: e.target.value })}
                              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                              rows={5}
                              placeholder="Tell us about your organization..."
                              required
                            />
                          </div>
                        </StaggerItem>

                        <StaggerItem>
                          <div className="flex gap-4">
                            <Button
                              type="button"
                              onClick={() => {
                                setEditMode(false)
                                setNewProfilePic(null)
                                setProfileFormData({
                                  name: eoProfile.name || '',
                                  aboutInfo: eoProfile.aboutInfo || '',
                                })
                              }}
                              variant="outline"
                              className="flex-1"
                              size="mobile"
                            >
                              <span className="text-xs">Cancel</span>
                            </Button>
                            <LoadingOverlay isLoading={updatingProfile} text="Updating profile...">
                              <Button
                                type="submit"
                                disabled={updatingProfile}
                                className="flex-1 btn-hover-lift"
                                size="mobile"
                              >
                                {updatingProfile ? (
                                  <div className="flex items-center space-x-1">
                                    <LoadingSpinner size="sm" color="white" />
                                    <span className="text-xs">Updating...</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center space-x-1">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span className="text-xs">Save</span>
                                  </div>
                                )}
                              </Button>
                            </LoadingOverlay>
                          </div>
                        </StaggerItem>
                      </StaggerContainer>
                    </form>
                  </Card>
                </motion.div>
              )}
            </div>
          </FadeIn>
        )
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20 overflow-x-hidden">
      {/* Enhanced Header - Sticky */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed top-0 left-0 right-0 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-800 shadow-lg z-40"
      >
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center space-x-3"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">N</span>
            </div>
            <h1 className="text-xl font-bold gradient-text">Noblex - EO</h1>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex gap-2"
          >
            <ThemeToggle />
            <motion.button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="p-2 rounded-lg bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white transition-all duration-200 shadow-lg"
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

      {/* Tab Content */}
      <div className="pt-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="px-4 py-8"
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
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
              onClick={() => setActiveTab('create')}
              className={`relative flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 ${
                activeTab === 'create'
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <motion.div
                className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                whileTap={{ opacity: 0.3 }}
                transition={{ duration: 0.1 }}
              />
              
              <motion.div
                className="relative z-10 flex flex-col items-center"
                animate={{ 
                  scale: activeTab === 'create' ? 1.02 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <svg className={`w-5 h-5 mb-1 ${activeTab === 'create' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-xs font-medium">Create</span>
              </motion.div>
            </motion.button>
            
            <motion.button 
              onClick={() => setActiveTab('analytics')}
              className={`relative flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 ${
                activeTab === 'analytics'
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <motion.div
                className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                whileTap={{ opacity: 0.3 }}
                transition={{ duration: 0.1 }}
              />
              
              <motion.div
                className="relative z-10 flex flex-col items-center"
                animate={{ 
                  scale: activeTab === 'analytics' ? 1.02 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <svg className={`w-5 h-5 mb-1 ${activeTab === 'analytics' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span className="text-xs font-medium">Analytics</span>
              </motion.div>
            </motion.button>
            
            <motion.button 
              onClick={() => setActiveTab('more')}
              className={`relative flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 ${
                activeTab === 'more'
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <motion.div
                className="absolute inset-0 bg-blue-200 dark:bg-blue-800 rounded-lg opacity-0"
                whileTap={{ opacity: 0.3 }}
                transition={{ duration: 0.1 }}
              />
              
              <motion.div
                className="relative z-10 flex flex-col items-center"
                animate={{ 
                  scale: activeTab === 'more' ? 1.02 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                <svg className={`w-5 h-5 mb-1 ${activeTab === 'more' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                <span className="text-xs font-medium">More</span>
              </motion.div>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Analytics Detail Sheet */}
      {selectedEvent && (
        <AnalyticsDetailSheet
          event={selectedEvent}
          isOpen={isAnalyticsSheetOpen}
          onClose={() => {
            setIsAnalyticsSheetOpen(false)
            setTimeout(() => setSelectedEvent(null), 300)
          }}
        />
      )}

      {/* Image Croppers */}
      {showBannerCropper && (
        <ImageCropper
          image={bannerImageToCrop}
          aspect={4/3} // 4:3 aspect ratio for event banners
          onCropComplete={handleBannerCropComplete}
          onCancel={() => {
            setShowBannerCropper(false)
            setBannerImageToCrop('')
          }}
        />
      )}

      {showProfileCropper && (
        <ImageCropper
          image={profileImageToCrop}
          aspect={1} // 1:1 aspect ratio for profile pictures
          onCropComplete={handleProfileCropComplete}
          onCancel={() => {
            setShowProfileCropper(false)
            setProfileImageToCrop('')
          }}
        />
      )}
    </div>
  )
}
