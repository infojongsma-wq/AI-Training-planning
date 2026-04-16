"use client";

import Link from "next/link";
import { Training } from "@/lib/types";

interface TrainingListProps {
  trainings: Training[];
  selectedDate?: string | null;
  isPast?: boolean;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("nl-NL", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TrainingList({ trainings, selectedDate, isPast }: TrainingListProps) {
  const filtered = selectedDate
    ? trainings.filter((t) => t.date === selectedDate)
    : trainings;

  if (filtered.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        {selectedDate
          ? "Geen trainingen op deze datum."
          : isPast
            ? "Er zijn nog geen afgelopen trainingen."
            : "Er zijn nog geen trainingen gepland."}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {filtered.map((training) => {
        const spotsLeft = training.max_participants - training.registration_count;
        const isFull = spotsLeft <= 0;

        return (
          <Link
            key={training.id}
            href={`/training/${training.id}`}
            className={`block bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 hover:shadow-md hover:border-gray-300 transition-all ${
              isPast ? "opacity-70" : ""
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-800">
                  {training.title}
                </h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                  <span>{formatDate(training.date)}</span>
                  <span>{training.time} uur</span>
                  <span>{training.duration}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isPast ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-600">
                    {training.registration_count}{" "}
                    {training.registration_count === 1 ? "deelnemer" : "deelnemers"}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium
                      ${isFull
                        ? "bg-red-100 text-red-700"
                        : spotsLeft <= 3
                          ? "bg-orange-100 text-orange-700"
                          : "bg-green-100 text-green-700"
                      }`}
                  >
                    {isFull
                      ? "Vol"
                      : `${spotsLeft} ${spotsLeft === 1 ? "plek" : "plekken"} beschikbaar`}
                  </span>
                )}
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
