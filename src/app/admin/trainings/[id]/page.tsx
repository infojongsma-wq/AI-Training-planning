"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { TrainingWithRegistrations } from "@/lib/types";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AdminTrainingDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [training, setTraining] = useState<TrainingWithRegistrations | null>(null);
  const [loading, setLoading] = useState(true);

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
    fetch("/api/auth/setup")
      .then((res) => {
        if (!res.ok) {
          router.push("/admin/login");
          return;
        }
        fetchTraining();
      })
      .catch(() => router.push("/admin/login"));
  }, [router, fetchTraining]);

  const handleRemoveRegistration = async (regId: number) => {
    if (!confirm("Weet je zeker dat je deze aanmelding wilt verwijderen?")) return;
    const res = await fetch(`/api/registrations/${regId}`, { method: "DELETE" });
    if (res.ok) fetchTraining();
  };

  const handleDownloadPDF = () => {
    if (!training) return;

    const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.text(training.title, 14, 22);

    // Training info
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Datum: ${formatDate(training.date)}`, 14, 32);
    doc.text(`Tijdstip: ${training.time} uur`, 14, 38);
    doc.text(`Duur: ${training.duration}`, 14, 44);
    doc.text(
      `Deelnemers: ${training.registration_count}/${training.max_participants}`,
      14,
      50
    );

    const spotsLeft = training.max_participants - training.registration_count;
    doc.text(
      `Status: ${spotsLeft <= 0 ? "Vol" : `${spotsLeft} plekken beschikbaar`}`,
      14,
      56
    );

    if (training.description) {
      doc.text(`Omschrijving: ${training.description}`, 14, 66);
    }

    // Participants table
    const startY = training.description ? 76 : 66;

    if (training.registrations && training.registrations.length > 0) {
      autoTable(doc, {
        startY,
        head: [["#", "Naam", "Afdeling", "E-mail", "Aangemeld op"]],
        body: training.registrations.map((reg, index) => [
          index + 1,
          reg.name,
          reg.department,
          reg.email || "—",
          new Date(reg.created_at).toLocaleDateString("nl-NL"),
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [37, 99, 235] },
      });
    } else {
      doc.text("Geen aanmeldingen.", 14, startY);
    }

    // Footer
    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Gegenereerd op ${new Date().toLocaleDateString("nl-NL")} om ${new Date().toLocaleTimeString("nl-NL")}`,
      14,
      pageHeight - 10
    );

    doc.save(`training-${training.title.toLowerCase().replace(/\s+/g, "-")}.pdf`);
  };

  const handleDownloadAllPDF = async () => {
    try {
      const res = await fetch("/api/trainings");
      const allTrainings = await res.json();

      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.text("Overzicht Alle Trainingen", 14, 22);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(
        `Gegenereerd op ${new Date().toLocaleDateString("nl-NL")}`,
        14,
        30
      );

      const tableData = allTrainings.map((t: TrainingWithRegistrations) => {
        const spots = t.max_participants - t.registration_count;
        return [
          t.title,
          formatDate(t.date),
          t.time,
          t.duration,
          `${t.registration_count}/${t.max_participants}`,
          spots <= 0 ? "Vol" : `${spots} vrij`,
        ];
      });

      autoTable(doc, {
        startY: 36,
        head: [["Training", "Datum", "Tijd", "Duur", "Deelnemers", "Status"]],
        body: tableData,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [37, 99, 235] },
        columnStyles: {
          0: { cellWidth: 45 },
        },
      });

      doc.save("trainingen-overzicht.pdf");
    } catch {
      alert("Kon PDF niet genereren");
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
        <Link href="/admin" className="text-blue-600 hover:text-blue-800 mt-4 inline-block">
          Terug naar dashboard
        </Link>
      </div>
    );
  }

  const spotsLeft = training.max_participants - training.registration_count;
  const isFull = spotsLeft <= 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Terug naar dashboard
      </Link>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{training.title}</h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-gray-500">
              <span>{formatDate(training.date)}</span>
              <span>{training.time} uur</span>
              <span>Duur: {training.duration}</span>
              <span>Max: {training.max_participants} deelnemers</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/admin/trainings/${id}/edit`}
              className="inline-flex items-center gap-1.5 bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Bewerken
            </Link>
            <button
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              PDF Training
            </button>
            <button
              onClick={handleDownloadAllPDF}
              className="inline-flex items-center gap-1.5 bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              PDF Alle Trainingen
            </button>
          </div>
        </div>

        {training.description && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Omschrijving</h2>
            <p className="text-gray-700 mt-1 whitespace-pre-wrap">{training.description}</p>
          </div>
        )}

        {training.requirements && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Benodigdheden</h2>
            <p className="text-gray-700 mt-1 whitespace-pre-wrap">{training.requirements}</p>
          </div>
        )}

        <div className="border-t border-gray-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Aanmeldingen ({training.registration_count}/{training.max_participants})
            </h2>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium
                ${isFull ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}
            >
              {isFull ? "Vol" : `${spotsLeft} ${spotsLeft === 1 ? "plek" : "plekken"} vrij`}
            </span>
          </div>

          {training.registrations && training.registrations.length > 0 ? (
            <>
              {training.registrations.some((r) => r.email) && (
                <div className="mb-4 flex flex-wrap gap-2">
                  <a
                    href={`mailto:?bcc=${training.registrations
                      .filter((r) => r.email)
                      .map((r) => r.email)
                      .join(",")}&subject=${encodeURIComponent(training.title)}`}
                    className="inline-flex items-center gap-1.5 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Email iedereen ({training.registrations.filter((r) => r.email).length})
                  </a>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="pb-3 text-sm font-medium text-gray-500">#</th>
                      <th className="pb-3 text-sm font-medium text-gray-500">Naam</th>
                      <th className="pb-3 text-sm font-medium text-gray-500">Afdeling</th>
                      <th className="pb-3 text-sm font-medium text-gray-500">E-mail</th>
                      <th className="pb-3 text-sm font-medium text-gray-500">Aangemeld op</th>
                      <th className="pb-3 text-sm font-medium text-gray-500"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {training.registrations.map((reg, index) => (
                      <tr key={reg.id}>
                        <td className="py-3 text-sm text-gray-500">{index + 1}</td>
                        <td className="py-3 text-sm font-medium text-gray-700">{reg.name}</td>
                        <td className="py-3 text-sm text-gray-500">{reg.department}</td>
                        <td className="py-3 text-sm text-gray-500">
                          {reg.email ? (
                            <a href={`mailto:${reg.email}`} className="text-blue-600 hover:text-blue-800">
                              {reg.email}
                            </a>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-3 text-sm text-gray-500">
                          {new Date(reg.created_at).toLocaleDateString("nl-NL")}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleRemoveRegistration(reg.id)}
                            className="text-sm text-red-500 hover:text-red-700"
                          >
                            Verwijderen
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-gray-500 text-sm py-4">Nog geen aanmeldingen voor deze training.</p>
          )}
        </div>
      </div>
    </div>
  );
}
