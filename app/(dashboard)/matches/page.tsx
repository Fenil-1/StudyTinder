"use client";
import { useEffect, useState } from "react";
import { useApi } from "@/hooks/useApi";
import MatchCard from "@/components/matching/MatchCard";
import { Button } from "@/components/ui/button";
import { Zap, RefreshCw, BookOpen, Clock, TrendingUp, Target } from "lucide-react";

interface MatchData {
  match: {
    _id: string;
    status: "pending" | "accepted" | "rejected";
    scoreBreakdown: {
      subjectScore: number;
      availabilityScore: number;
      skillScore: number;
      goalScore: number;
    };
  };
  user: {
    _id: string;
    name: string;
    college: string;
    branch: string;
    year: number;
    skillLevel: string;
    subjects: string[];
    goals: string[];
    reputation: number;
  };
  score: number;
  explanation: string[];
}

export default function MatchesPage() {
  const api = useApi();
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMatches = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/matches");
      setMatches(res.data.data.matches);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "response" in err
          ? (err as { response: { data: { error: string } } }).response?.data?.error
          : "Failed to load matches";
      setError(msg ?? "Failed to load matches");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []); // eslint-disable-line

  const handleAction = async (matchId: string, status: "accepted" | "rejected") => {
    try {
      await api.patch(`/matches/${matchId}`, { status });
      setMatches((prev) =>
        prev.map((m) =>
          m.match._id === matchId ? { ...m, match: { ...m.match, status } } : m
        )
      );
    } catch { /* silent */ }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Your Matches</h1>
          <p className="text-muted-foreground mt-1">
            Ranked by compatibility score out of 100
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchMatches} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Scoring legend */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: "Subject Match", max: "40 pts", icon: BookOpen, color: "text-violet-400 bg-violet-400/10" },
          { label: "Availability", max: "30 pts", icon: Clock, color: "text-blue-400 bg-blue-400/10" },
          { label: "Skill Level", max: "20 pts", icon: TrendingUp, color: "text-green-400 bg-green-400/10" },
          { label: "Goals", max: "10 pts", icon: Target, color: "text-yellow-400 bg-yellow-400/10" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border bg-card p-3 flex items-center gap-3"
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
              <item.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="text-sm font-bold">{item.max}</p>
            </div>
          </div>
        ))}
      </div>

      {/* States */}
      {loading && (
        <p className="text-muted-foreground text-center py-16">
          Finding your best matches…
        </p>
      )}

      {!loading && error && (
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button variant="outline" onClick={fetchMatches}>Try again</Button>
        </div>
      )}

      {/* Match cards */}
      {!loading && !error && (
        <div className="space-y-4">
          {matches.map((m, i) => (
            <MatchCard
              key={m.match._id}
              rank={i + 1}
              user={m.user}
              score={m.score}
              explanation={m.explanation}
              breakdown={m.match.scoreBreakdown}
              status={m.match.status}
              onAccept={() => handleAction(m.match._id, "accepted")}
              onReject={() => handleAction(m.match._id, "rejected")}
            />
          ))}
        </div>
      )}

      {!loading && !error && matches.length === 0 && (
        <div className="text-center py-16">
          <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No matches found yet</h3>
          <p className="text-muted-foreground text-sm">
            Make sure your profile is complete — add subjects, availability, and goals.
          </p>
        </div>
      )}
    </div>
  );
}
