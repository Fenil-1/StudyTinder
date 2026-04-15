import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ScoreBar from "./ScoreBar";
import { Zap } from "lucide-react";

interface MatchCardProps {
  rank: number;
  user: {
    _id: string;
    name: string;
    college: string;
    branch: string;
    year: number;
    skillLevel: string;
    subjects: string[];
    reputation: number;
  };
  score: number;
  explanation: string[];
  breakdown: {
    subjectScore: number;
    availabilityScore: number;
    skillScore: number;
    goalScore: number;
  };
  status: "pending" | "accepted" | "rejected";
  onAccept: () => void;
  onReject: () => void;
}

const skillColor: Record<string, string> = {
  Beginner: "text-green-400",
  Intermediate: "text-yellow-400",
  Advanced: "text-violet-400",
};

export default function MatchCard({
  rank, user, score, explanation, breakdown, status, onAccept, onReject,
}: MatchCardProps) {
  return (
    <Card className="hover:border-primary/30 transition-colors">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          {/* Rank badge */}
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
            <span className="text-xs font-bold text-primary">#{rank}</span>
          </div>

          {/* Avatar */}
          <Avatar className="w-12 h-12 shrink-0">
            <AvatarFallback className="text-lg font-semibold">
              {user.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-semibold text-lg">{user.name}</h3>
              <Badge
                variant="secondary"
                className={`text-xs ${skillColor[user.skillLevel] ?? ""}`}
              >
                {user.skillLevel}
              </Badge>
              {status === "accepted" && <Badge variant="success">Connected</Badge>}
              {status === "rejected" && <Badge variant="destructive">Passed</Badge>}
            </div>

            <p className="text-sm text-muted-foreground mb-2">
              {user.college} · {user.branch} · Year {user.year}
            </p>

            {/* Subjects */}
            <div className="flex flex-wrap gap-1 mb-3">
              {user.subjects.slice(0, 5).map((s) => (
                <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
              ))}
            </div>

            {/* Why you matched */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 mb-3">
              <div className="flex items-center gap-1 mb-1.5">
                <Zap className="w-3 h-3 text-primary" />
                <span className="text-xs font-medium text-primary">Why you matched</span>
              </div>
              <ul className="space-y-0.5">
                {explanation.map((e, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-primary mt-0.5 shrink-0">•</span>
                    {e}
                  </li>
                ))}
              </ul>
            </div>

            {/* Score breakdown */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <ScoreBar label="Subjects" value={breakdown.subjectScore} max={40} />
              <ScoreBar label="Availability" value={breakdown.availabilityScore} max={30} />
              <ScoreBar label="Skill" value={breakdown.skillScore} max={20} />
              <ScoreBar label="Goals" value={breakdown.goalScore} max={10} />
            </div>
          </div>

          {/* Score + actions */}
          <div className="text-right shrink-0 flex flex-col items-end gap-2">
            <div>
              <div className="text-3xl font-bold text-primary tabular-nums">{score}</div>
              <div className="text-xs text-muted-foreground">/ 100</div>
            </div>
            {status === "pending" && (
              <>
                <Button size="sm" onClick={onAccept}>Connect</Button>
                <Button size="sm" variant="ghost" onClick={onReject}>Pass</Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
