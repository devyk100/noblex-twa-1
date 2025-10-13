"use client";

import { useEffect } from "react";

interface EventAnalytics {
  id: string;
  name: string;
  _count: {
    enrollments: number;
    disinterests: number;
    attendances: number;
  };
  avgRating: number | null;
  enrollmentDemographics: {
    byGender: Record<string, number>;
    byDegree: Record<string, number>;
    byBranch: Record<string, number>;
    bySection: Record<string, number>;
    byYear: Record<string, number>;
  };
  attendanceDemographics: {
    byGender: Record<string, number>;
    byDegree: Record<string, number>;
    byBranch: Record<string, number>;
    bySection: Record<string, number>;
    byYear: Record<string, number>;
  };
}

interface AnalyticsDetailSheetProps {
  event: EventAnalytics;
  isOpen: boolean;
  onClose: () => void;
}

// Simple bar chart component
function BarChart({ data, title }: { data: Record<string, number>; title: string }) {
  const entries = Object.entries(data);
  const maxValue = Math.max(...entries.map(([_, v]) => v), 1);
  
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</h4>
      {entries.map(([key, value]) => (
        <div key={key} className="flex items-center gap-2">
          <span className="text-xs text-gray-600 dark:text-gray-400 w-20 truncate">{key}</span>
          <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-6 relative">
            <div
              className="bg-indigo-600 h-6 rounded-full flex items-center justify-end pr-2"
              style={{ width: `${(value / maxValue) * 100}%` }}
            >
              <span className="text-xs text-white font-medium">{value}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsDetailSheet({
  event,
  isOpen,
  onClose,
}: AnalyticsDetailSheetProps) {
  // Prevent body scroll when sheet is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEscape);
    }
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  const attendanceRate = event._count.enrollments > 0
    ? ((event._count.attendances / event._count.enrollments) * 100).toFixed(1)
    : '0';

  return (
    <div className={`${!isOpen && "pointer-events-none"}`}>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[600px] bg-white dark:bg-gray-800 shadow-2xl z-50 transform transition-all duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between z-10">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Event Analytics
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <svg
              className="w-6 h-6 text-gray-600 dark:text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto h-[calc(100%-60px)] p-6 space-y-6">
          {/* Event Name */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {event.name}
            </h1>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <p className="text-sm text-blue-600 dark:text-blue-400">Enrollments</p>
              <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">
                {event._count.enrollments}
              </p>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <p className="text-sm text-green-600 dark:text-green-400">Attendance</p>
              <p className="text-3xl font-bold text-green-700 dark:text-green-300">
                {event._count.attendances}
              </p>
              <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                {attendanceRate}% of enrolled
              </p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">Not Interested</p>
              <p className="text-3xl font-bold text-red-700 dark:text-red-300">
                {event._count.disinterests}
              </p>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
              <p className="text-sm text-yellow-600 dark:text-yellow-400">Avg Rating</p>
              <p className="text-3xl font-bold text-yellow-700 dark:text-yellow-300">
                {event.avgRating ? event.avgRating.toFixed(1) : 'N/A'}
              </p>
              {event.avgRating && (
                <div className="flex mt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(event.avgRating!)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                      fill={star <= Math.round(event.avgRating!) ? 'currentColor' : 'none'}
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
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Enrollment Demographics */}
          {event._count.enrollments > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2">
                Enrollment Demographics
              </h3>
              
              <BarChart data={event.enrollmentDemographics.byGender} title="By Gender" />
              <BarChart data={event.enrollmentDemographics.byDegree} title="By Degree" />
              <BarChart data={event.enrollmentDemographics.byBranch} title="By Branch" />
              <BarChart data={event.enrollmentDemographics.bySection} title="By Section" />
              <BarChart data={event.enrollmentDemographics.byYear} title="By Graduation Year" />
            </div>
          )}

          {/* Attendance Demographics */}
          {event._count.attendances > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2">
                Attendance Demographics
              </h3>
              
              <BarChart data={event.attendanceDemographics.byGender} title="By Gender" />
              <BarChart data={event.attendanceDemographics.byDegree} title="By Degree" />
              <BarChart data={event.attendanceDemographics.byBranch} title="By Branch" />
              <BarChart data={event.attendanceDemographics.bySection} title="By Section" />
              <BarChart data={event.attendanceDemographics.byYear} title="By Graduation Year" />
            </div>
          )}

          {event._count.enrollments === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No enrollment data available yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
