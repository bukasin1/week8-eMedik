import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Send } from 'lucide-react';
import { toast } from 'sonner';
import type { Conversation, Role } from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { cn, formatDay, formatTime } from '@/lib/utils';
import { useConversationRealtime, useMessages, useSendMessage } from './api';

export function ConversationView({
  conversation,
  viewer,
}: {
  conversation: Conversation;
  viewer: Role;
}) {
  const messages = useMessages(conversation.id);
  const send = useSendMessage(conversation.id);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  useConversationRealtime(conversation.id);

  const items =
    messages.data?.pages
      .slice()
      .reverse()
      .flatMap((p) => p.items) ?? [];
  const lastId = items.at(-1)?.id;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  useEffect(() => setDraft(''), [conversation.id]);

  const counterpart = viewer === 'PATIENT' ? conversation.hospital.name : conversation.patient.name;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    send.mutate(body, {
      onSuccess: () => setDraft(''),
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
        <Link to="/app/messages" className="md:hidden" aria-label="Back to conversations">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h2 className="font-semibold">{counterpart}</h2>
          {viewer === 'HOSPITAL' && (
            <p className="text-xs text-slate-500">{conversation.patient.referenceId}</p>
          )}
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-5 py-4"
        aria-live="polite"
      >
        {messages.hasNextPage && (
          <div className="text-center">
            <Button
              variant="ghost"
              size="sm"
              loading={messages.isFetchingNextPage}
              onClick={() => messages.fetchNextPage()}
            >
              Load earlier messages
            </Button>
          </div>
        )}
        {messages.isPending ? (
          <LoadingState />
        ) : messages.isError ? (
          <ErrorState message={messages.error.message} onRetry={() => messages.refetch()} />
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No messages yet. Say hello to {counterpart}.
          </p>
        ) : (
          items.map((m, i) => {
            const mine = m.senderRole === viewer;
            const showDay =
              i === 0 || formatDay(items[i - 1]!.createdAt) !== formatDay(m.createdAt);
            return (
              <div key={m.id}>
                {showDay && (
                  <p className="my-4 text-center text-xs font-medium text-slate-400">
                    {formatDay(m.createdAt)}
                  </p>
                )}
                <div
                  className={cn('flex', mine ? 'justify-end' : 'justify-start')}
                  data-testid="chat-message"
                >
                  <div
                    className={cn(
                      'max-w-[75%] rounded-2xl px-4 py-2 text-sm shadow-sm',
                      mine
                        ? 'rounded-br-sm bg-brand-600 text-white'
                        : 'rounded-bl-sm bg-slate-100 text-slate-900',
                    )}
                  >
                    <p className="break-words whitespace-pre-wrap">{m.body}</p>
                    <p
                      className={cn('mt-1 text-[11px]', mine ? 'text-brand-100' : 'text-slate-500')}
                    >
                      {formatTime(m.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-slate-100 px-4 py-3">
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <input
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${counterpart}`}
          maxLength={2000}
          autoComplete="off"
          className="h-10 flex-1 rounded-full border border-slate-300 px-4 text-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
        />
        <Button
          type="submit"
          size="icon"
          className="rounded-full"
          loading={send.isPending}
          aria-label="Send message"
          disabled={!draft.trim()}
        >
          {!send.isPending && <Send />}
        </Button>
      </form>
    </div>
  );
}
