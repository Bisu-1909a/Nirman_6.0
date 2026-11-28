"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Activity } from "lucide-react";

export default function HospitalInboxRedirect() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 text-center">
      <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Activity className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Hospital Internal Console</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Hospital staff operations, task claiming, and accepting are managed separately by other members of the healthcare team.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Patient Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
