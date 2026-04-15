"use client";
import { useEffect, useState } from "react";
import { useApi } from "@/hooks/useApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Zap, Users, Calendar, Star, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Notification {
  _id: string;
  type: "match" | "group_invite" | "session_reminder" | "rating_request";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const typeIcon: Record<string, React.ElementType> = {
  match: Zap,
  group_invite: Users,
  session_reminder: Calendar,
  rating_request: Star,
};

const typeColor: Record<string, string> = {
  match: "text-violet-400 bg-violet-400/10",
  group_invite: "text-blue-400 bg-blue-400/10",
  session_reminder: "text-green-400 bg-green-400/10",
  rating_request: "text-yellow-400 bg-yellow-400/10",
};

export default function NotificationsPage() {
  const api = useApi();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/notifications").then((r) => {
      setNotifications(r.data.data.notifications);
      setUnreadCount(r.data.data.unreadCount);
    }).finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const markAllRead = async () => {
    await api.patch("/notifications");
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          {unreadCount > 0 && <p className="text-muted-foreground mt-1">{unreadCount} unread</p>}
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4 mr-2" /> Mark all read
          </Button>
        )}
      </div>

      {loading && <p className="text-muted-foreground text-center py-12">Loading...</p>}

      <div className="space-y-3">
        {notifications.map((n) => {
          const Icon = typeIcon[n.type] ?? Bell;
          const colors = typeColor[n.type] ?? "text-muted-foreground bg-muted";
          return (
            <Card key={n._id} className={`transition-colors ${!n.read ? "border-primary/30 bg-primary/5" : ""}`}>
              <CardContent className="p-4 flex items-start gap-4">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colors}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-medium text-sm">{n.title}</p>
                    {!n.read && <Badge variant="default" className="text-xs px-1.5 py-0">New</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!loading && notifications.length === 0 && (
        <div className="text-center py-16">
          <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">All caught up</h3>
          <p className="text-muted-foreground text-sm">No notifications yet.</p>
        </div>
      )}
    </div>
  );
}
