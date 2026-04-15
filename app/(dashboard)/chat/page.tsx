"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApi } from "@/hooks/useApi";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageSquare } from "lucide-react";

interface Group {
  _id: string;
  name: string;
  subject: string;
  members: { _id: string; name: string }[];
}

export default function ChatListPage() {
  const api = useApi();
  const [groups, setGroups] = useState<Group[]>([]);

  useEffect(() => {
    api.get("/groups").then((r) => setGroups(r.data.data.groups));
  }, []); // eslint-disable-line

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Messages</h1>
      <p className="text-muted-foreground mb-8">Your group chats</p>

      {groups.length === 0 ? (
        <div className="text-center py-16">
          <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No chats yet. Join or create a group first.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => (
            <Link key={g._id} href={`/chat/${g._id}`}>
              <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{g.name}</p>
                    <p className="text-sm text-muted-foreground">{g.members.length} members</p>
                  </div>
                  <Badge variant="secondary">{g.subject}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
