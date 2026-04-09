"use client";

import { useState } from "react";
import { Training } from "@/lib/types";

interface CalendarProps {
  trainings: Training[];
  onDateClick?: (date: string) => void;
  selectedDate?: string | null;
}

const DAYS = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];
const MONTHS = [
  "Januari", "Februari", "Maart", "April", "Mei", "Juni",
  "Juli", "Augustus", "September", "Oktober", "November", "December",
];

export default function Calendar({ trainings, onDateClick, selectedDate }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  // Get first day of month (adjusted for Monday start)
  const firstDay = new Date(year, month, 1);
  let startDay = firstDay.getDay() - 1;
  if (startDay < 0) startDay = 6;

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const trainingDates = new Map<string, Training[]>();
  trainings.forEach((t) => {
    const key = t.date;
    if (!trainingDates.has(key)) trainingDates.set(key, []);
    trainingDates.get(key)!.push(t);
  });

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const cells = [];
  for (let i = 0; i < startDay; i++) {
    cells.push(<div key={`empty-${i}`} className="h-12 sm:h-16" />);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayTrainings = trainingDates.get(dateStr) || [];
    const isToday =
      new Date().toISOString().split("T")[0] === dateStr;
    const isSelected = selectedDate === dateStr;
    const hasTrainings = dayTrainings.length > 0;
    const allFull = hasTrainings && dayTrainings.every(t => t.registration_count >= t.max_participants);

    cells.push(
      <div
        key={day}
        onClick={() => onDateClick?.(dateStr)}
        className={`h-12 sm:h-16 p-1 border border-gray-100 rounded-lg cursor-pointer transition-all text-sm
          ${isToday ? "ring-2 ring-blue-400" : ""}
          ${isSelected ? "bg-blue-50 border-blue-300" : ""}
          ${hasTrainings ? "font-semibold" : ""}
          hover:bg-gray-50
        `}
      >
        <div className="flex flex-col items-center">
          <span className={isToday ? "text-blue-600" : "text-gray-700"}>{day}</span>
          {hasTrainings && (
            <div className={`w-2 h-2 rounded-full mt-0.5 ${allFull ? "bg-red-400" : "bg-green-400"}`} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={prevMonth}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h3 className="text-lg font-semibold text-gray-800">
          {MONTHS[month]} {year}
        </h3>
        <button
          onClick={nextMonth}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAYS.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-gray-500 py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">{cells}</div>
      <div className="mt-3 flex gap-4 text-xs text-gray-500">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-400" /> Beschikbaar
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-red-400" /> Vol
        </div>
      </div>
    </div>
  );
}
