"use client";

import React, { useState, useEffect } from "react";
import { emergencyManager } from "@/lib/engine/emergency-store";
import { EmergencyRequest, EmergencyStats } from "@/lib/engine/types";
import { HospitalHeader } from "@/components/hospital/HospitalHeader";
import { IncomingQueue } from "@/components/hospital/IncomingQueue";
import { RecentCases } from "@/components/hospital/RecentCases";

export default function HospitalInboxPage() {
  const [activeEmergencies, setActiveEmergencies] = useState<EmergencyRequest[]>(() =>
    emergencyManager.getActive()
  );
  const [closedEmergencies, setClosedEmergencies] = useState<EmergencyRequest[]>(() =>
    emergencyManager.getClosed()
  );
  const [stats, setStats] = useState<EmergencyStats>(() =>
    emergencyManager.getStats()
  );

  useEffect(() => {
    const syncState = () => {
      setActiveEmergencies(emergencyManager.getActive());
      setClosedEmergencies(emergencyManager.getClosed());
      setStats(emergencyManager.getStats());
    };

    syncState();
    const unsubscribe = emergencyManager.subscribe(syncState);
    return () => unsubscribe();
  }, []);

  const handleMarkArrived = (id: string) => {
    emergencyManager.markArrived(id, "Triage Nurse");
  };

  const handleAcceptCase = (id: string) => {
    emergencyManager.acceptCase(id, "Dr. Arvind Rao");
  };

  return (
    <div className="min-h-screen flex flex-col bg-softDawn text-slate-900 font-sans">
      <HospitalHeader stats={stats} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Section A: Incoming Emergencies Queue */}
        <section>
          <IncomingQueue
            emergencies={activeEmergencies}
            onAcceptCase={handleAcceptCase}
            onMarkArrived={handleMarkArrived}
          />
        </section>

        {/* Section C: Recently Closed Emergencies */}
        <section className="pt-8 border-t border-slate-200">
          <RecentCases cases={closedEmergencies} />
        </section>
      </main>
    </div>
  );
}
