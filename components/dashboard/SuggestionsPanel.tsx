"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApi } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lightbulb, Users, UserPlus, ArrowRight } from "lucide-react";

interface GroupSuggestion {
  group: { _id: string; name: string; subject: string; members: unknown[] };
  reason: string;
}

interface UserSuggestion {
  user: { _id: string; name: string; college: string; skillLevel: string };
  reason: string;
}

export default function SuggestionsPanel() {
  const api = useApi();
  const [groupSuggestions, setGroupSuggestions] = useState<GroupSuggestion[]>([]);
  const [userSuggestions, setUserSuggestions] = useState<UserSuggestion[]>([]);
  const [insight, setInsight] = useState("");

  useEffect(() => {
    api.get("/suggestions").then((r) => {
      setGroupSuggestions(r.data.data.groupSuggestions);
      setUserSuggestions(r.data.data.userSuggestions);
      setInsight(r.data.data.insight);
    }).catch(() => {});
  }, []); // eslint-disable-line

  if (!groupSuggestions.length && !userSuggestions.length && !insight) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-yellow-400" />
          Smart Suggestions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {insight && (
          <p className="text-sm text-muted-foreground bg-secondary/50 rounded-lg px-3 py-2">
            {insight}
          </p>
        )}

        {groupSuggestions.slice(0, 2).map((s) => (
          <div key={s.group._id} className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{s.group.name}</p>
              <p className="text-xs text-muted-foreground">{s.reason}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <Badge variant="secondary" className="text-xs">{s.group.subject}</Badge>
                <span className="text-xs text-muted-foreground">
                  {(s.group.members as unknown[]).length} members
                </span>
              </div>
            </div>
            <Link href={`/groups`}>
              <Button variant="ghost" size="icon" className="shrink-0">
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        ))}

        {userSuggestions.slice(0, 2).map((s) => (
          <div key={s.user._id} className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4 text-violet-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{s.user.name}</p>
              <p className="text-xs text-muted-foreground">{s.reason}</p>
              <Badge variant="secondary" className="text-xs mt-1">{s.user.skillLevel}</Badge>
            </div>
            <Link href="/matches">
              <Button variant="ghost" size="icon" className="shrink-0">
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
