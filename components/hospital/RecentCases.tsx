import React from "react";
import Link from "next/link";
import { EmergencyRequest } from "@/lib/engine/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDateTime, formatTimestamp } from "@/lib/utils/format-time";
import { CheckCircle2, XCircle, ArrowUpRight, History, User } from "lucide-react";

interface RecentCasesProps {
  cases: EmergencyRequest[];
}

export const RecentCases: React.FC<RecentCasesProps> = ({ cases }) => {
  return (
    <div className="space-y-5 font-sans text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <History className="w-6 h-6 text-[#004856]" />
          <h2 className="text-2xl sm:text-3xl font-black text-[#003846]">
            Recently Handled &amp; Closed Emergency Cases ({cases.length})
          </h2>
        </div>
        <span className="text-xs sm:text-sm text-[#004856] font-black bg-[#E5F5FA] px-3.5 py-1 rounded-full border border-[#C2E5F0]">
          ● Permanent Hospital Audit Record
        </span>
      </div>

      <div className="overflow-x-auto rounded-3xl border-2 border-[#D8EBF2] bg-white shadow-sm">
        <table className="w-full text-left text-base">
          <thead className="bg-[#E5F5FA] text-xs sm:text-sm font-black text-[#004856] uppercase tracking-wider border-b-2 border-[#D8EBF2]">
            <tr>
              <th className="px-6 py-4">Request ID</th>
              <th className="px-6 py-4">Patient Details</th>
              <th className="px-6 py-4">Emergency Category</th>
              <th className="px-6 py-4">Alert Received</th>
              <th className="px-6 py-4">Arrival Time</th>
              <th className="px-6 py-4">Outcome</th>
              <th className="px-6 py-4 text-right">Audit Action</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-slate-100">
            {cases.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-600 font-bold text-base">
                  No completed emergency cases recorded yet today.
                </td>
              </tr>
            ) : (
              cases.map((c) => {
                const isRejected = c.status === "REJECTED";
                return (
                  <tr
                    key={c.id}
                    className="hover:bg-[#F4FAFD] transition-colors"
                  >
                    <td className="px-6 py-5 font-mono font-black text-[#004856] text-base">
                      #{c.requestId}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <User className="w-5 h-5 text-[#F7A81B] shrink-0" />
                        <div>
                          <strong className="text-[#003846] font-black text-base block">
                            {c.patient?.name || "Emergency Patient"}
                          </strong>
                          <span className="text-sm text-slate-600 font-bold">
                            {c.patient?.age} Yrs &bull; {c.patient?.gender}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-black text-[#003846] text-base">
                      {c.category}
                    </td>
                    <td className="px-6 py-5 text-sm text-slate-700 font-semibold">
                      {formatDateTime(c.createdAt)}
                    </td>
                    <td className="px-6 py-5 text-sm text-slate-700 font-semibold">
                      {c.arrivedAt ? formatTimestamp(c.arrivedAt) : "—"}
                    </td>
                    <td className="px-6 py-5">
                      {isRejected ? (
                        <div className="space-y-1.5 min-w-[220px]">
                          <span className="inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full bg-rose-50 text-rose-950 border border-rose-200 shadow-xs">
                            <XCircle className="w-3.5 h-3.5 text-rose-700 stroke-[2.5]" />
                            Case Rejected
                          </span>
                          {c.rejectReason ? (
                            <div className="text-xs font-bold text-rose-950 bg-rose-50/60 p-2.5 rounded-xl border border-rose-200 leading-snug break-words">
                              <span className="text-[10px] uppercase font-black text-rose-800 block">
                                Reason Listed:
                              </span>
                              {c.rejectReason}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500 italic block">
                              Reason: Hospital Diversion
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 shadow-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 stroke-[2.5]" />
                          Admitted &amp; Closed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <Link href={`/hospital/record/${c.requestId}`}>
                        <button
                          className="font-black text-xs text-[#004856] bg-white hover:bg-[#E5F5FA] border-2 border-[#C2E5F0] rounded-full px-4 py-2 transition-all shadow-xs inline-flex items-center gap-1.5"
                        >
                          <span>View Record</span>
                          <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
