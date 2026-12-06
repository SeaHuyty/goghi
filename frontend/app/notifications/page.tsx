import { Suspense } from "react";
import { connection } from "next/server";
import { Header } from "@/components/layout/Header";
import { NotificationList } from "@/components/notifications/NotificationList";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Window } from "@/components/ui/Window";
import { getNotifications } from "@/lib/api/notifications";

async function NotificationsLoader() {
  await connection();
  const notifications = await getNotifications();
  if (notifications.length === 0) {
    return (
      <EmptyState doodle="levitate" title="Nothing new" compact>
        Likes, comments, replies and new followers show up here.
      </EmptyState>
    );
  }
  return <NotificationList notifications={notifications} />;
}

function NotificationsSkeleton() {
  return (
    <ul className="space-y-4" aria-busy="true" aria-label="Loading notifications">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center gap-3">
          <div className="nb-skeleton size-9 shrink-0 rounded-full" aria-hidden />
          <div className="nb-skeleton h-3.5 flex-1" />
        </li>
      ))}
    </ul>
  );
}

export default function NotificationsPage() {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto w-full max-w-xl px-4 pb-28 pt-6 sm:pb-16">
        <PageHeading index="03" title="Alerts" caption="Likes, comments and follows" />
        <Window title="notifications">
          <Suspense fallback={<NotificationsSkeleton />}>
            <NotificationsLoader />
          </Suspense>
        </Window>
      </main>
    </>
  );
}
