"use client";

import { useState, useEffect, useMemo } from "react";
import Calendar from "@/components/Calendar";
import TrainingList from "@/components/TrainingList";
import { Training } from "@/lib/types";

type Tab = "upcoming" | "past";

export default function Home() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("upcoming");

  useEffect(() => {
    fetch("/api/trainings")
      .then((res) => res.json())
      .then((data) => {
        setTrainings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().split("T")[0];

  const upcomingTrainings = useMemo(
    () => trainings.filter((t) => t.date >= today),
    [trainings, today]
  );
  const pastTrainings = useMemo(
    () => trainings.filter((t) => t.date < today).reverse(),
    [trainings, today]
  );

  const visibleTrainings = tab === "upcoming" ? upcomingTrainings : pastTrainings;

  const handleDateClick = (date: string) => {
    setSelectedDate(selectedDate === date ? null : date);
    // If clicking a past date, switch to past tab
    if (date < today && tab === "upcoming") {
      setTab("past");
    } else if (date >= today && tab === "past") {
      setTab("upcoming");
    }
  };

  const handleTabChange = (newTab: Tab) => {
    setTab(newTab);
    setSelectedDate(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Beschikbare Trainingen</h1>
        <p className="text-gray-500 mt-1">
          Bekijk het aanbod en meld je aan voor een training.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Calendar
              trainings={trainings}
              onDateClick={handleDateClick}
              selectedDate={selectedDate}
            />
          </div>
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4 border-b border-gray-200">
              <button
                onClick={() => handleTabChange("upcoming")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                  tab === "upcoming"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Komende ({upcomingTrainings.length})
              </button>
              <button
                onClick={() => handleTabChange("past")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                  tab === "past"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Afgelopen ({pastTrainings.length})
              </button>
            </div>

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                {selectedDate
                  ? `Trainingen op ${new Date(selectedDate + "T00:00:00").toLocaleDateString("nl-NL", { day: "numeric", month: "long" })}`
                  : tab === "upcoming"
                    ? "Alle komende trainingen"
                    : "Afgelopen trainingen"}
              </h2>
              {selectedDate && (
                <button
                  onClick={() => setSelectedDate(null)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Toon alles
                </button>
              )}
            </div>
            <TrainingList
              trainings={visibleTrainings}
              selectedDate={selectedDate}
              isPast={tab === "past"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
