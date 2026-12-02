import { NavLink, useNavigate, useParams } from 'react-router';
import { MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/ui/states';
import { useUser } from '@/features/auth/api';
import { cn, formatDay, formatTime, initials } from '@/lib/utils';
import { ConversationView } from './ConversationView';
import { useConversations, useStartConversation } from './api';

export function MessagesPage() {
  const user = useUser();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const conversations = useConversations();
  const start = useStartConversation();
  const active = conversations.data?.find((c) => c.id === conversationId);

  const startButton =
    user.role === 'PATIENT' ? (
      <Button
        loading={start.isPending}
        onClick={() =>
          start.mutate(undefined, { onSuccess: (c) => navigate(`/app/messages/${c.id}`) })
        }
      >
        <MessageSquare /> Message {user.patient.hospital.name}
      </Button>
    ) : undefined;

  return (
    <>
      <PageHeader
        title="Messages"
        description={
          user.role === 'PATIENT'
            ? 'Chat with your care team in real time.'
            : 'Chat with your patients in real time.'
        }
      />
      <Card className="flex h-[calc(100vh-14rem)] min-h-[28rem] overflow-hidden">
        <aside
          className={cn(
            'w-full shrink-0 overflow-y-auto border-r border-slate-100 md:block md:w-80',
            conversationId && 'hidden',
          )}
        >
          {conversations.isPending ? (
            <LoadingState />
          ) : conversations.isError ? (
            <ErrorState
              message={conversations.error.message}
              onRetry={() => conversations.refetch()}
            />
          ) : conversations.data.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No conversations yet"
              description={
                user.role === 'HOSPITAL' ? 'Start one from a patient’s profile.' : undefined
              }
              action={startButton}
            />
          ) : (
            <ul>
              {conversations.data.map((c) => {
                const title = user.role === 'PATIENT' ? c.hospital.name : c.patient.name;
                return (
                  <li key={c.id}>
                    <NavLink
                      data-testid="conversation-link"
                      to={`/app/messages/${c.id}`}
                      className={({ isActive }) =>
                        cn(
                          'flex gap-3 border-b border-slate-50 px-4 py-3 hover:bg-slate-50',
                          isActive && 'bg-brand-50/60',
                        )
                      }
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                        {initials(title)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-medium">{title}</p>
                          {c.lastMessage && (
                            <span className="shrink-0 text-xs text-slate-400">
                              {formatDay(c.lastMessage.createdAt) === 'Today'
                                ? formatTime(c.lastMessage.createdAt)
                                : formatDay(c.lastMessage.createdAt)}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-sm text-slate-500">
                          {c.lastMessage?.body ?? 'No messages yet'}
                        </p>
                      </div>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
        <section className={cn('min-w-0 flex-1', !conversationId && 'hidden md:block')}>
          {active ? (
            <ConversationView key={active.id} conversation={active} viewer={user.role} />
          ) : conversationId && conversations.isSuccess ? (
            <ErrorState message="Conversation not found." />
          ) : (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={MessageSquare}
                title="Select a conversation"
                action={conversations.data?.length ? undefined : startButton}
              />
            </div>
          )}
        </section>
      </Card>
    </>
  );
}
