"use client";

import { useState, useEffect } from "react";
import Calendar from "@/components/Calendar";
import TrainingList from "@/components/TrainingList";
import { Training } from "@/lib/types";

export default function Home() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/trainings")
      .then((res) => res.json())
      .then((data) => {
        setTrainings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleDateClick = (date: string) => {
    setSelectedDate(selectedDate === date ? null : date);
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                {selectedDate
                  ? `Trainingen op ${new Date(selectedDate + "T00:00:00").toLocaleDateString("nl-NL", { day: "numeric", month: "long" })}`
                  : "Alle komende trainingen"}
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
            <TrainingList trainings={trainings} selectedDate={selectedDate} />
          </div>
        </div>
      )}
    </div>
  );
}
