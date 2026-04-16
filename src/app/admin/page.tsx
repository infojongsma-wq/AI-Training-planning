"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Training } from "@/lib/types";

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("nl-NL", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AdminDashboard() {
  const router = useRouter();
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    fetch("/api/auth/setup")
      .then((res) => {
        if (!res.ok) {
          router.push("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data?.authenticated) {
          setAuthenticated(true);
          return fetch("/api/trainings");
        }
        return null;
      })
      .then((res) => res?.json())
      .then((data) => {
        if (data) setTrainings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        router.push("/admin/login");
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`Weet je zeker dat je "${title}" wilt verwijderen?`)) return;

    const res = await fetch(`/api/trainings/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTrainings(trainings.filter((t) => t.id !== id));
    }
  };

  if (loading || !authenticated) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Beheerdersdashboard</h1>
          <p className="text-gray-500 mt-1">Beheer trainingen en bekijk aanmeldingen</p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/admin/trainings/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            + Nieuwe training
          </Link>
          <button
            onClick={handleLogout}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            Uitloggen
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500">Totaal trainingen</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{trainings.length}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500">Totaal aanmeldingen</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {trainings.reduce((sum, t) => sum + t.registration_count, 0)}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500">Volle trainingen</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {trainings.filter((t) => t.registration_count >= t.max_participants).length}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-5 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Alle Trainingen</h2>
        </div>
        {trainings.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            Nog geen trainingen aangemaakt.
            <br />
            <Link href="/admin/trainings/new" className="text-blue-600 hover:text-blue-800">
              Maak je eerste training aan
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {trainings.map((training) => {
              const spotsLeft = training.max_participants - training.registration_count;
              const isFull = spotsLeft <= 0;

              return (
                <div
                  key={training.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex-1">
                    <Link
                      href={`/admin/trainings/${training.id}`}
                      className="text-lg font-semibold text-gray-800 hover:text-blue-600 transition-colors"
                    >
                      {training.title}
                    </Link>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                      <span>{formatDate(training.date)}</span>
                      <span>{training.time} uur</span>
                      <span>
                        {training.registration_count}/{training.max_participants} deelnemers
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                        ${isFull ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}
                    >
                      {isFull ? "Vol" : `${spotsLeft} vrij`}
                    </span>
                    <Link
                      href={`/admin/trainings/${training.id}`}
                      className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Details
                    </Link>
                    <Link
                      href={`/admin/trainings/${training.id}/edit`}
                      className="text-sm text-amber-600 hover:text-amber-800 font-medium"
                    >
                      Bewerken
                    </Link>
                    <button
                      onClick={() => handleDelete(training.id, training.title)}
                      className="text-sm text-red-500 hover:text-red-700 font-medium"
                    >
                      Verwijderen
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
