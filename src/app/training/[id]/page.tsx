"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { TrainingWithRegistrations } from "@/lib/types";

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TrainingDetail() {
  const { id } = useParams();
  const [training, setTraining] = useState<TrainingWithRegistrations | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchTraining = useCallback(() => {
    fetch(`/api/trainings/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setTraining(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchTraining();
  }, [fetchTraining]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ training_id: Number(id), name, department, email: email || undefined }),
      });

      const data = await res.json();

      if (res.ok) {
        const successText = email
          ? data.emailStatus === "sent"
            ? "Je bent succesvol aangemeld! Een bevestigingsmail is verstuurd."
            : "Je bent succesvol aangemeld! (Bevestigingsmail kon niet worden verstuurd.)"
          : "Je bent succesvol aangemeld!";
        setMessage({ type: "success", text: successText });
        setName("");
        setDepartment("");
        setEmail("");
        fetchTraining();
      } else {
        setMessage({ type: "error", text: data.error || "Er is iets misgegaan" });
      }
    } catch {
      setMessage({ type: "error", text: "Er is iets misgegaan" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnregister = async (registrationId: number) => {
    if (!confirm("Weet je zeker dat je je wilt afmelden?")) return;

    try {
      const res = await fetch(`/api/registrations/${registrationId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setMessage({ type: "success", text: "Je bent succesvol afgemeld." });
        fetchTraining();
      }
    } catch {
      setMessage({ type: "error", text: "Afmelden mislukt" });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!training) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Training niet gevonden</h1>
        <Link href="/" className="text-blue-600 hover:text-blue-800 mt-4 inline-block">
          Terug naar overzicht
        </Link>
      </div>
    );
  }

  const spotsLeft = training.max_participants - training.registration_count;
  const isFull = spotsLeft <= 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Terug naar overzicht
      </Link>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{training.title}</h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-gray-500">
              <span>{formatDate(training.date)}</span>
              <span>{training.time} uur</span>
              <span>Duur: {training.duration}</span>
            </div>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap
              ${isFull ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}
          >
            {isFull ? "Vol" : `${spotsLeft} ${spotsLeft === 1 ? "plek" : "plekken"} vrij`}
          </span>
        </div>

        {training.description && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Omschrijving</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{training.description}</p>
          </div>
        )}

        {training.requirements && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Benodigdheden</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{training.requirements}</p>
          </div>
        )}

        <div className="border-t border-gray-200 pt-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">
            Deelnemers ({training.registration_count}/{training.max_participants})
          </h2>
          {training.registrations && training.registrations.length > 0 ? (
            <div className="space-y-2">
              {training.registrations.map((reg) => (
                <div
                  key={reg.id}
                  className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2"
                >
                  <div>
                    <span className="font-medium text-gray-700">{reg.name}</span>
                    <span className="text-gray-400 mx-2">|</span>
                    <span className="text-sm text-gray-500">{reg.department}</span>
                  </div>
                  <button
                    onClick={() => handleUnregister(reg.id)}
                    className="text-sm text-red-500 hover:text-red-700 transition-colors"
                  >
                    Afmelden
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Nog niemand aangemeld.</p>
          )}
        </div>

        {!isFull && (
          <div className="border-t border-gray-200 pt-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Aanmelden</h2>

            {message && (
              <div
                className={`mb-4 p-3 rounded-lg text-sm ${
                  message.type === "success"
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {message.text}
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Naam
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="Jouw naam"
                />
              </div>
              <div>
                <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                  Afdeling
                </label>
                <input
                  type="text"
                  id="department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="Jouw afdeling"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  E-mailadres <span className="text-gray-400 font-normal">(optioneel, voor bevestiging)</span>
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="naam@bedrijf.nl"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Aanmelden..." : "Aanmelden voor deze training"}
              </button>
            </form>
          </div>
        )}

        {isFull && (
          <div className="border-t border-gray-200 pt-6">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
              <p className="text-red-700 font-medium">Deze training is vol.</p>
              <p className="text-red-500 text-sm mt-1">
                Neem contact op met de beheerder als je op de wachtlijst wilt.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
